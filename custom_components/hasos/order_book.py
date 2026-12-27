"""Order book ("Bestellungen"): the orders the user placed and the parcels they came in.

No Home Assistant imports. An order is booked from a shop's order confirmation (see
``mail.order_mail``) or from a shop order the parcel parsers track already (Amazon, eBay,
AliExpress, Eventim). Parcels are linked to it automatically (a shop order's own entries;
a mail that names the order number; the shop's own shipping mail) or by hand. Once every
linked parcel is delivered (or cancelled), the order is done.

The parcels themselves are never changed here: the book only looks at them.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

from .const import CARRIER_NAMES, SHOP_CARRIERS
from .mail.order_mail import OrderLine, OrderMail, _is_code, normalize_number
from .models import CLOSED_STATUSES, Parcel, ParcelStatus

# A done order stays this long (the card shows it under "Abgeschlossen"), an order that
# never got a parcel this long; then both are dropped. An order removed by hand is not
# booked again from the same shop order or mail for as long.
DONE_KEEP = timedelta(days=30)
UNLINKED_KEEP = timedelta(days=60)
DISMISSED_KEEP = timedelta(days=90)
MAX_LINES = 20

# States of an order, as the card shows them.
ORDERED = "ordered"  # booked, no parcel yet
SHIPPED = "shipped"  # parcels on the way
PARTLY = "partly"  # some parcels delivered, others still on the way
DONE = "done"  # every parcel delivered (or cancelled), or marked done by hand
CANCELLED = "cancelled"  # the shop cancelled it, or every parcel was cancelled

_PREFIX = re.compile(r"^(AMZ|EBAY|ALI|EVT)")
_FURTHER_ENTRY = re.compile(r"P\d+$")


def order_key(shop: str, number: str) -> str:
    return f"{shop}:{normalize_number(number)}"


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() if value else None


def _dt(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    return parsed if parsed.tzinfo else None


@dataclass
class LinkedParcel:
    """A parcel of an order, with what was last seen of it (it may be gone by now)."""

    number: str
    manual: bool = False
    status: str | None = None
    carrier: str | None = None
    gone: bool = False  # no longer tracked (cleaned up, folded into an order, removed)

    def to_dict(self) -> dict[str, Any]:
        return {
            "number": self.number,
            "manual": self.manual,
            "status": self.status,
            "carrier": self.carrier,
            "gone": self.gone,
        }

    @classmethod
    def from_dict(cls, data: Any) -> LinkedParcel | None:
        if not isinstance(data, dict) or not isinstance(data.get("number"), str):
            return None
        status = data.get("status")
        carrier = data.get("carrier")
        return cls(
            number=data["number"],
            manual=data.get("manual") is True,
            status=status if isinstance(status, str) else None,
            carrier=carrier if isinstance(carrier, str) else None,
            gone=data.get("gone") is True,
        )

    @property
    def closed(self) -> bool:
        return self.gone or self.status in {s.value for s in CLOSED_STATUSES}

    @property
    def delivered(self) -> bool:
        return self.status == ParcelStatus.DELIVERED.value or (
            self.gone and self.status != ParcelStatus.CANCELLED.value
        )


@dataclass
class BookedOrder:
    """One order of the book."""

    key: str
    shop: str  # "amazon" or the shop's domain
    number: str  # as the shop writes it
    ordered_at: datetime
    lines: list[OrderLine] = field(default_factory=list)
    total: float | None = None
    currency: str | None = None
    parcels: list[LinkedParcel] = field(default_factory=list)
    # Numbers the user took out of this order: never linked again automatically.
    unlinked: list[str] = field(default_factory=list)
    cancelled: bool = False
    done_manual: bool = False
    closed_at: datetime | None = None
    # Other numbers the shop calls the order by ("Auftragsnummer"): a mail naming one of
    # them belongs to this order.
    aliases: list[str] = field(default_factory=list)
    # The lines were taken from the parcels' names (no mail listed the items): a mail that
    # lists them replaces them.
    lines_from_parcel: bool = False

    @property
    def shop_name(self) -> str:
        return CARRIER_NAMES.get(self.shop, self.shop) if self.shop in SHOP_CARRIERS else self.shop

    def linked(self, number: str) -> LinkedParcel | None:
        return next((p for p in self.parcels if p.number == number), None)

    @property
    def state(self) -> str:
        if self.cancelled:
            return CANCELLED
        if self.done_manual:
            return DONE
        if not self.parcels:
            return ORDERED
        if all(p.closed for p in self.parcels):
            if all(p.status == ParcelStatus.CANCELLED.value and not p.gone for p in self.parcels):
                return CANCELLED
            return DONE
        if any(p.delivered for p in self.parcels):
            return PARTLY
        return SHIPPED

    @property
    def is_open(self) -> bool:
        return self.state not in (DONE, CANCELLED)

    def to_dict(self) -> dict[str, Any]:
        return {
            "key": self.key,
            "shop": self.shop,
            "number": self.number,
            "ordered_at": _iso(self.ordered_at),
            "lines": [
                {"title": li.title, "quantity": li.quantity, "price": li.price}
                for li in self.lines
            ],
            "total": self.total,
            "currency": self.currency,
            "parcels": [p.to_dict() for p in self.parcels],
            "unlinked": list(self.unlinked),
            "cancelled": self.cancelled,
            "done_manual": self.done_manual,
            "closed_at": _iso(self.closed_at),
            "aliases": list(self.aliases),
            "lines_from_parcel": self.lines_from_parcel,
        }

    @classmethod
    def from_dict(cls, data: Any) -> BookedOrder | None:
        """A stored order; None for anything unreadable (it is dropped)."""
        if not isinstance(data, dict):
            return None
        key, shop, number = data.get("key"), data.get("shop"), data.get("number")
        ordered_at = _dt(data.get("ordered_at"))
        if not all(isinstance(v, str) and v for v in (key, shop, number)) or ordered_at is None:
            return None
        lines = []
        for line in data.get("lines") or []:
            if not isinstance(line, dict) or not isinstance(line.get("title"), str):
                continue
            qty = line.get("quantity")
            price = line.get("price")
            lines.append(
                OrderLine(
                    line["title"],
                    qty if type(qty) is int and qty > 0 else 1,
                    float(price) if type(price) in (int, float) and price >= 0 else None,
                )
            )
        total = data.get("total")
        currency = data.get("currency")
        parcels = [p for p in map(LinkedParcel.from_dict, data.get("parcels") or []) if p]
        unlinked = data.get("unlinked")
        aliases = data.get("aliases")
        return cls(
            key=key,
            shop=shop,
            number=number,
            ordered_at=ordered_at,
            lines=lines[:MAX_LINES],
            total=float(total) if type(total) in (int, float) and total >= 0 else None,
            currency=currency if isinstance(currency, str) else None,
            parcels=parcels,
            unlinked=[n for n in unlinked if isinstance(n, str)]
            if isinstance(unlinked, list)
            else [],
            cancelled=data.get("cancelled") is True,
            done_manual=data.get("done_manual") is True,
            closed_at=_dt(data.get("closed_at")),
            aliases=[a for a in aliases if isinstance(a, str)] if isinstance(aliases, list) else [],
            lines_from_parcel=data.get("lines_from_parcel") is True,
        )


# ----- booking -----


def _find_booked(orders: dict[str, BookedOrder], mail: OrderMail) -> BookedOrder | None:
    """The order a mail belongs to: booked under its number, or under another name of it."""
    names = [normalize_number(n) for n in (mail.number, *mail.extra_numbers)]
    for name in names:
        if (order := orders.get(order_key(mail.shop, name))) is not None:
            return order
    for order in orders.values():
        if order.shop != mail.shop:
            continue
        known = {normalize_number(order.number), *map(normalize_number, order.aliases)}
        if known & set(names):
            return order
    return None


def book_mail(
    orders: dict[str, BookedOrder],
    mail: OrderMail,
    dismissed: dict[str, datetime],
    revive: bool = False,
) -> BookedOrder | None:
    """Book the order a confirmation names, or add what it tells to the order booked
    already (a second confirmation, the "Auftragsbestätigung" after the receipt). A
    cancellation only cancels an order that is booked. Returns the order, None if nothing
    was booked.

    An order the user removed is not booked again by a mail read once more (a rescan of
    the mailbox), but by a mail that arrives anew (``revive``): the user put it back into
    the inbox on purpose.
    """
    order = _find_booked(orders, mail)
    if mail.cancelled:
        if order is not None and order.is_open and not order.parcels:
            order.cancelled = True
        return order
    keys = [order_key(mail.shop, n) for n in (mail.number, *mail.extra_numbers)]
    if order is None and any(k in dismissed for k in keys):
        if not revive:
            return None
        for k in keys:
            dismissed.pop(k, None)
    if order is None:
        key = order_key(mail.shop, mail.number)
        order = orders[key] = BookedOrder(
            key=key, shop=mail.shop, number=mail.number, ordered_at=mail.sent_at
        )
    for name in (mail.number, *mail.extra_numbers):
        if normalize_number(name) != normalize_number(order.number) and not any(
            normalize_number(a) == normalize_number(name) for a in order.aliases
        ):
            order.aliases.append(name)
    placed = mail.sent_at
    if mail.ordered_on is not None and mail.ordered_on < placed.date():
        # The mail names the day of the order (a later "Auftragsbestätigung" comes days
        # after): that day, at the mail's time of day.
        placed = placed.replace(
            year=mail.ordered_on.year, month=mail.ordered_on.month, day=mail.ordered_on.day
        )
    order.ordered_at = min(order.ordered_at, placed)
    if mail.lines and (
        not order.lines
        or order.lines_from_parcel
        or all(_is_code(li.title) for li in order.lines)
        # the same items read again: the newer reading of the prices counts
        or (
            [li.title for li in order.lines] == [li.title for li in mail.lines]
            and all(li.price is not None for li in mail.lines)
        )
    ):
        # (lines from a parcel's name, or only article numbers an older version read)
        order.lines = list(mail.lines[:MAX_LINES])
        order.lines_from_parcel = False
    if mail.total is not None and order.total is None:
        order.total, order.currency = mail.total, mail.currency
    return order


def shop_order_number(parcel: Parcel) -> str | None:
    """The shop's order number a shop order entry stands for ("AMZ306…P2" -> "306…"),
    None for every other parcel."""
    if parcel.carrier not in SHOP_CARRIERS or parcel.outgoing:
        return None
    base = _FURTHER_ENTRY.sub("", parcel.number)
    digits = _PREFIX.sub("", base)
    return digits or None


def _shown_number(shop: str, digits: str) -> str:
    if shop == "amazon" and len(digits) == 17 and digits.isdigit():
        return f"{digits[:3]}-{digits[3:10]}-{digits[10:]}"
    return digits


def link(order: BookedOrder, number: str, manual: bool = False) -> bool:
    """Link a parcel to an order; True if that changed anything."""
    current = order.linked(number)
    if current is not None:
        if manual and not current.manual:
            current.manual = True
            return True
        return False
    if not manual and number in order.unlinked:
        return False
    if manual and number in order.unlinked:
        order.unlinked.remove(number)
    order.parcels.append(LinkedParcel(number, manual=manual))
    return True


def unlink(orders: dict[str, BookedOrder], number: str, keep: BookedOrder | None = None) -> None:
    """Take a parcel out of every order but ``keep`` (a parcel belongs to one order)."""
    for other in orders.values():
        if other is keep:
            continue
        if (found := other.linked(number)) is not None:
            other.parcels.remove(found)
            if number not in other.unlinked:
                other.unlinked.append(number)


def owner_of(orders: dict[str, BookedOrder], number: str) -> BookedOrder | None:
    return next((o for o in orders.values() if o.linked(number)), None)


def link_from_mail(
    orders: dict[str, BookedOrder],
    numbers: list[str],
    refs: frozenset[str],
    shop: str | None,
    parcels: dict[str, Parcel],
) -> bool:
    """Link the parcels a mail told about to the order it names.

    The order is found by its number in the mail's text (``refs``). Without one, a
    shipping mail of the shop itself goes to that shop's one open order that has no
    parcel yet. A parcel linked already (by hand or before) stays where it is, and a shop
    order entry belongs to its own order (``sync``).
    """
    changed = False
    numbers = [
        n for n in numbers
        if n in parcels and shop_order_number(parcels[n]) is None and owner_of(orders, n) is None
    ]
    if not numbers:
        return False
    named = [
        o for o in orders.values()
        if o.is_open
        and any(
            len(name) >= 5 and name in refs
            for name in (normalize_number(n) for n in (o.number, *o.aliases))
        )
    ]
    if not named and shop:
        waiting = [o for o in orders.values() if o.shop == shop and o.is_open and not o.parcels]
        if len(waiting) == 1:
            named = waiting
    if len(named) != 1:
        return False
    for number in numbers:
        changed = link(named[0], number) or changed
    return changed


# ----- keeping it up to date -----


def _lines_from_parcels(order: BookedOrder, parcels: dict[str, Parcel]) -> bool:
    """An order no mail listed the items of takes them from its parcels: the items a
    shipping mail named, else the parcel's name from the mail. True if it took any."""
    lines: list[OrderLine] = []
    from_items = False
    for linked in order.parcels:
        parcel = parcels.get(linked.number)
        if parcel is None:
            continue
        items = [OrderLine(i.title, i.quantity) for i in parcel.items if i.title]
        if items:
            lines.extend(items)
            from_items = True
            continue
        title = parcel.mail_title or (parcel.name if not parcel.name_manual else None)
        if title and title != parcel.number:
            lines.append(OrderLine(title))
    lines = lines[:MAX_LINES]
    if not lines or (lines == order.lines and order.lines_from_parcel == (not from_items)):
        return False
    order.lines = lines
    order.lines_from_parcel = not from_items
    return True


def sync(
    orders: dict[str, BookedOrder],
    parcels: dict[str, Parcel],
    now: datetime,
    dismissed: dict[str, datetime],
) -> bool:
    """Book the shop orders the parcel parsers track, link their entries, take over what
    each linked parcel shows now, close what is done and drop what is long over. True if
    anything changed."""
    changed = False
    for parcel in parcels.values():
        digits = shop_order_number(parcel)
        if digits is None:
            continue
        key = order_key(parcel.carrier, digits)
        if key in dismissed:
            continue
        order = orders.get(key)
        if order is None:
            order = orders[key] = BookedOrder(
                key=key,
                shop=parcel.carrier,
                number=_shown_number(parcel.carrier, digits),
                ordered_at=parcel.added_at,
            )
            changed = True
        if (not order.lines or order.lines_from_parcel) and parcel.items:
            lines = [
                OrderLine(item.title, item.quantity)
                for item in parcel.items
                if item.title
            ][:MAX_LINES]
            if lines:
                order.lines, order.lines_from_parcel = lines, False
                changed = True
        if owner_of(orders, parcel.number) is None:
            changed = link(order, parcel.number) or changed
    for order in orders.values():
        if not order.lines or order.lines_from_parcel:
            changed = _lines_from_parcels(order, parcels) or changed
        for linked in order.parcels:
            parcel = parcels.get(linked.number)
            if parcel is None:
                if not linked.gone:
                    linked.gone = True
                    changed = True
                continue
            status = parcel.status.value if parcel.status else None
            seen = (status, parcel.carrier, False)
            if (linked.status, linked.carrier, linked.gone) != seen:
                linked.status, linked.carrier, linked.gone = seen
                changed = True
        if order.is_open:
            if order.closed_at is not None:
                order.closed_at = None
                changed = True
        elif order.closed_at is None:
            order.closed_at = now
            changed = True
    for key, order in list(orders.items()):
        if (order.closed_at and now - order.closed_at > DONE_KEEP) or (
            order.is_open and not order.parcels and now - order.ordered_at > UNLINKED_KEEP
        ):
            del orders[key]
            changed = True
    for key, at in list(dismissed.items()):
        if now - at > DISMISSED_KEEP:
            del dismissed[key]
            changed = True
    return changed
