"""Order confirmations of any shop ("Vielen Dank für Ihre Bestellung") for the order book.

Read next to the parcel parsers, never instead of them: a mail that confirms an order
books the order (see ``order_book``), whatever the parcel parsers make of it. Nothing here
creates a parcel.

Only what the order book shows is taken: the shop (by the sender's domain), the order
number, the items with quantity and price, the total and the day of the mail. Never a
name, an address or anything else the mail names about the buyer.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, datetime
from email.message import EmailMessage

from .base import (
    body_text,
    domain_of,
    html_body_text,
    sender,
    sent_at,
    subject,
)

# Words a shop confirms an order with. Looked for in the subject and the text.
_CONFIRM = re.compile(
    r"vielen\s+dank\s+f(?:ü|ue)r\s+(?:ihre|deine|eure|die)\s+bestellung"
    r"|danke\s+f(?:ü|ue)r\s+(?:ihre|deine|eure)\s+bestellung"
    r"|bestell(?:ungs)?best(?:ä|ae)tigung"
    r"|auftragsbest(?:ä|ae)tigung"
    r"|(?:ihre|deine)\s+bestellung\s+(?:ist\s+)?(?:bei\s+uns\s+)?eingegangen"
    r"|wir\s+haben\s+(?:ihre|deine)\s+bestellung\s+erhalten"
    r"|bestellung\s+(?:bei\s+[\w.-]+\s+)?ist\s+(?:bei\s+uns\s+)?eingegangen"
    r"|bestellung\s+(?:bei\s+[\w.-]+\s+)?wird\s+gepr(?:ü|ue)ft"
    r"|thank\s+you\s+for\s+your\s+order"
    r"|order\s+confirmation",
    re.IGNORECASE,
)
# A cancellation of the order as a whole (only for an order booked already).
_CANCEL = re.compile(r"\bstorniert\b|\bstornierung\b|\bcancell?ed\b", re.IGNORECASE)
# The order number behind its label: "Bestellnummer: 123", "Bestellnr. 306-…",
# "Ihre Bestellung 12345678 vom …", "Auftragsnummer 1234", "Order #1234".
_NUMBER = re.compile(
    r"(?:bestell(?:ungs)?(?:nummer|nr\.?|-nr\.?|\s+nr\.?)"
    r"|auftrags(?:nummer|nr\.?|-nr\.?)"
    r"|order\s*(?:number|no\.?|nr\.?|id|#)"
    r"|(?:ihre|deine|eure)\s+bestellung(?:\s+(?:nr\.?|nummer))?"
    r"|bestellung\s+(?:nr\.?|nummer|#))"
    r"[\s:#.]*\n?[\s:#]*([A-Z0-9][A-Z0-9-]{3,30}[A-Z0-9])\b",
    re.IGNORECASE,
)
# "Auftragsbestätigung B8722054 (NBB-23603169)": the shop's own number first, the order
# number of the customer in brackets (a short prefix of the shop in front of it).
_SUBJECT_PAIR = re.compile(
    r"best(?:ä|ae)tigung\s+([A-Z0-9][A-Z0-9-]{3,30}[A-Z0-9])\s*"
    r"\(\s*(?:[A-Z]{2,5}-)?([A-Z0-9][A-Z0-9-]{3,30}[A-Z0-9])\s*\)",
    re.IGNORECASE,
)
_MONTHS = {
    "januar": 1, "februar": 2, "märz": 3, "maerz": 3, "april": 4, "mai": 5, "juni": 6,
    "juli": 7, "august": 8, "september": 9, "oktober": 10, "november": 11, "dezember": 12,
}
# "Ihre Bestellung 23603169 vom 19. Dezember", "Bestellung 123456 vom 19.12.2026"
_ORDER_DAY = re.compile(
    r"bestellung\s+(?:nr\.?\s*)?[A-Z0-9][A-Z0-9-]{3,30}[A-Z0-9]\s+vom\s+(\d{1,2})\.\s*"
    r"(?:(\d{1,2})\.(\d{2,4})|([A-Za-zäÄ]+)(?:\s+(\d{4}))?)",
    re.IGNORECASE,
)
# An amount: "254,99", "1.234,56", "21.62", "1,234.56".
_AMOUNT = r"(\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{2})|\d+(?:[.,]\d{2})?)"
_CURRENCY = r"(€|EUR|CHF|USD|\$|£|GBP)"
_TOTAL_LABEL = re.compile(
    r"(?<![A-Za-zäöüÄÖÜ])(gesamtsumme|gesamtbetrag|gesamtpreis|endbetrag|endsumme|bestellsumme"
    r"|bestellwert|rechnungsbetrag|bruttopreis|gesamt|summe|total)(?![A-Za-zäöüÄÖÜ])",
    re.IGNORECASE,
)
_PRICE_AFTER = re.compile(
    rf"^[^\n\d€$£]{{0,40}}?\n?[^\n\d€$£]{{0,40}}?(?:{_CURRENCY}\s*)?{_AMOUNT}\s*{_CURRENCY}?"
)
# "1 × 249,00 EUR", "2 x 9,99 €"
_QTY_PRICE = re.compile(rf"^(\d{{1,3}})\s*[×xX]\s*{_AMOUNT}\s*{_CURRENCY}?\s*$")
# "Menge: 4" (Amazon), "Anzahl: 2", "Stück: 1"
_QTY_LINE = re.compile(
    r"^(?:menge|anzahl|stück|stk\.?|qty|quantity)\s*:?\s*(\d{1,3})\s*$", re.IGNORECASE
)
_PRICE_LINE = re.compile(rf"^{_CURRENCY}?\s*{_AMOUNT}\s*{_CURRENCY}?$")
# Lines that are no item title (what stands between a title and its quantity).
_NO_TITLE = re.compile(
    r"^(?:verkauf\s+durch|verkauft\s+von|versand\s+durch|zustand|größe|farbe|variante|"
    r"artikel(?:nummer|nr\.?)?|art\.-?nr|sku|ean|lieferzeit|lieferung|menge|anzahl|preis|"
    r"einzelpreis|summe|zwischensumme|bestellung\s+\d+\s+von|artikel\b)",
    re.IGNORECASE,
)
MAX_ITEMS = 20
TITLE_MAX = 120
_SECOND_LEVEL = ("co.uk", "com.au", "co.at", "or.at", "com.br", "co.jp")
# Shops whose own parcels the parcel parsers know: their order numbers are booked with the
# same key as those parcels' (see ``order_book.shop_order_key``).
SHOP_DOMAINS = {
    "amazon": "amazon",
    "ebay": "ebay",
    "aliexpress": "aliexpress",
    "eventim": "eventim",
}


@dataclass(frozen=True)
class OrderLine:
    """One item of an order: its title, how many and the price of one (if named)."""

    title: str
    quantity: int = 1
    price: float | None = None


@dataclass
class OrderMail:
    """What a shop's order confirmation tells."""

    shop: str  # key: a known shop ("amazon") or the shop's domain ("notebooksbilliger.de")
    number: str  # as the mail writes it ("306-1234567-1234567", "12345678")
    sent_at: datetime
    lines: list[OrderLine] = field(default_factory=list)
    total: float | None = None
    currency: str | None = None
    cancelled: bool = False
    # Further numbers the same order is known by ("B8722054" for "23603169").
    extra_numbers: list[str] = field(default_factory=list)
    # The day the mail says the order was placed ("vom 19. Dezember"), if it says one.
    ordered_on: date | None = None


def find_order_day(text: str, sent: datetime) -> date | None:
    """The day named behind "Bestellung <Nr> vom …", never one after the mail's own day
    (a missing year is the mail's year, or the one before for a day that lies ahead)."""
    for found in _ORDER_DAY.finditer(text):
        try:
            day = int(found.group(1))
            if found.group(2):
                month, year = int(found.group(2)), int(found.group(3))
                year += 2000 if year < 100 else 0
            else:
                month = _MONTHS.get(found.group(4).lower())
                if month is None:
                    continue
                year = int(found.group(5)) if found.group(5) else sent.year
            result = date(year, month, day)
            if not found.group(5) and not found.group(2) and result > sent.date():
                result = date(year - 1, month, day)
        except ValueError:
            continue
        if result <= sent.date() and (sent.date() - result).days <= 31:
            return result
    return None


def shop_domain(address: str) -> str:
    """The shop's own domain of a sender address ("service@mail.shop.de" -> "shop.de")."""
    domain = domain_of(address).lower().strip(".")
    parts = domain.split(".")
    keep = 3 if ".".join(parts[-2:]) in _SECOND_LEVEL else 2
    return ".".join(parts[-keep:]) if len(parts) >= keep else domain


def shop_key(address: str) -> str:
    """"amazon" for amazon.de (a shop the parcel parsers know), else the shop's domain."""
    domain = shop_domain(address)
    name = domain.split(".")[0]
    return SHOP_DOMAINS.get(name, domain)


def normalize_number(number: str) -> str:
    """An order number as compared: letters and digits only, upper case."""
    return re.sub(r"[^A-Z0-9]", "", number.upper())


def _is_number(candidate: str) -> bool:
    digits = sum(c.isdigit() for c in candidate)
    return digits >= 4 and digits * 2 >= len(normalize_number(candidate))


def find_order_number(text: str) -> str | None:
    """The first order number behind its label, else None."""
    for found in _NUMBER.finditer(text):
        candidate = found.group(1).strip("-")
        if _is_number(candidate):
            return candidate
    return None


# A token that may be an order number in any mail: letters, digits and hyphens, with at
# least five digits. What the coordinator compares with the numbers of booked orders.
_REF = re.compile(r"(?<![A-Za-z0-9])[A-Za-z0-9][A-Za-z0-9-]{4,34}(?![A-Za-z0-9])")


def mail_refs(text: str) -> frozenset[str]:
    """Every token of a mail's text that could be an order number (normalised)."""
    refs = set()
    for found in _REF.finditer(text):
        value = normalize_number(found.group())
        if sum(c.isdigit() for c in value) >= 5:
            refs.add(value)
    return frozenset(refs)


def find_number_pair(subj: str) -> tuple[str, str] | None:
    """(order number, further number) of a subject like "Auftragsbestätigung B8722054
    (NBB-23603169)": the number in brackets is the order's, the first one its other name."""
    found = _SUBJECT_PAIR.search(subj)
    if found is None:
        return None
    other, main = found.group(1).strip("-"), found.group(2).strip("-")
    if not (_is_number(main) and _is_number(other)):
        return None
    if normalize_number(main) == normalize_number(other):
        return None
    return main, other


def parse_amount(value: str) -> float | None:
    """"1.234,56" / "1,234.56" / "21.62" / "254,99" / "5" -> float (None if unreadable)."""
    value = value.replace(" ", "").replace("\u202f", "")
    if "," in value and "." in value:
        if value.rfind(",") > value.rfind("."):
            value = value.replace(".", "").replace(",", ".")
        else:
            value = value.replace(",", "")
    elif "," in value:
        head, _, tail = value.rpartition(",")
        value = f"{head.replace(',', '')}.{tail}" if len(tail) == 2 else value.replace(",", "")
    elif value.count(".") == 1 and len(value.rpartition(".")[2]) == 3:
        value = value.replace(".", "")
    try:
        amount = round(float(value), 2)
    except ValueError:
        return None
    return amount if amount >= 0 else None


def _currency(symbol: str | None) -> str | None:
    if not symbol:
        return None
    return {"€": "EUR", "$": "USD", "£": "GBP"}.get(symbol, symbol.upper())


def find_total(text: str) -> tuple[float | None, str | None]:
    """The order's total ("Gesamtsumme", "Bruttopreis inkl. MwSt.", "Summe"), never a
    "Zwischensumme": the last labelled amount of the most telling label."""
    best: tuple[int, float, str | None] | None = None
    ranks = {"gesamtsumme": 0, "gesamtbetrag": 0, "endbetrag": 0, "endsumme": 0,
             "rechnungsbetrag": 0, "bruttopreis": 1, "bestellsumme": 1, "gesamtpreis": 1,
             "bestellwert": 2, "gesamt": 2, "summe": 3, "total": 3}
    for found in _TOTAL_LABEL.finditer(text):
        before = text[max(0, found.start() - 8): found.start()].lower()
        if before.endswith(("zwischen", "teil", "sub")):
            continue
        rest = text[found.end(): found.end() + 90]
        amount = _PRICE_AFTER.match(rest)
        if amount is None:
            continue
        value = parse_amount(amount.group(2))
        if value is None or value == 0:
            continue
        rank = ranks[found.group(1).lower()]
        currency = _currency(amount.group(1) or amount.group(3))
        if best is None or rank <= best[0]:
            best = (rank, value, currency)
    return (best[1], best[2]) if best else (None, None)


# A line that is only a code ("A1123326", "SKU-12345"): an article number, never a title.
_CODE = re.compile(r"^[A-Z0-9][A-Z0-9./-]{3,24}$", re.IGNORECASE)
# A label whose value stands on the next line ("Artikelnummer:" / "A1123326").
_LABEL_ONLY = re.compile(r"^[^\d:]{2,30}:\s*$")


def _is_code(line: str) -> bool:
    return bool(_CODE.match(line)) and any(c.isdigit() for c in line)


def _title(lines: list[str], index: int) -> str | None:
    """The item's title: the nearest line above ``index`` that is one, never an article
    number ("A1123326") or its label ("Artikelnummer:")."""
    parts: list[str] = []
    for back in range(index - 1, max(index - 9, -1), -1):
        line = lines[back].strip()
        skip = (
            not line
            or _NO_TITLE.match(line)
            or _PRICE_LINE.match(line)
            or _LABEL_ONLY.match(line)
            or _is_code(line)
            or len(line) < 4
        )
        if skip:
            if parts:
                break
            continue
        if _QTY_PRICE.match(line) or _QTY_LINE.match(line):
            break
        parts.insert(0, line)
        if len(parts) == 1:
            break
    if not parts:
        return None
    return " ".join(parts)[:TITLE_MAX].rstrip()


def find_lines(text: str) -> list[OrderLine]:
    """The items an order confirmation lists, in the two common layouts.

    "<Titel>" then "1 × 249,00 EUR" (notebooksbilliger.de and many shops), or
    "<Titel>" … "Menge: 4" … "5,69 €" (Amazon).
    """
    lines = text.splitlines()
    found: list[OrderLine] = []
    for index, line in enumerate(lines):
        line = line.strip()
        if qp := _QTY_PRICE.match(line):
            title = _title(lines, index)
            if title:
                found.append(OrderLine(title, int(qp.group(1)), parse_amount(qp.group(2))))
        elif q := _QTY_LINE.match(line):
            title = _title(lines, index)
            if not title:
                continue
            price = None
            for ahead in lines[index + 1: index + 3]:
                if p := _PRICE_LINE.match(ahead.strip()):
                    price = parse_amount(p.group(2))
                    break
            found.append(OrderLine(title, int(q.group(1)), price))
        if len(found) >= MAX_ITEMS:
            break
    return found


def parse_order_mail(
    msg: EmailMessage, carrier_domains: frozenset[str] = frozenset()
) -> OrderMail | None:
    """The order a shop's mail confirms (or cancels), else None.

    ``carrier_domains``: domains of carriers, whose mails are never an order of a shop.
    """
    address, _ = sender(msg)
    if not address or shop_domain(address) in carrier_domains:
        return None
    subj = subject(msg)
    plain = body_text(msg)
    html = html_body_text(msg)
    text = f"{subj}\n{plain}"
    if html and html not in plain:
        text = f"{text}\n{html}"
    cancelled = bool(_CANCEL.search(subj))
    if not cancelled and not _CONFIRM.search(text):
        return None
    number = find_order_number(f"{subj}\n{plain}") or find_order_number(text)
    extra: list[str] = []
    if pair := find_number_pair(subj):
        number, extra = pair[0], [pair[1]]
    if number is None:
        return None
    try:
        sent = sent_at(msg)
    except (TypeError, ValueError):
        return None
    if cancelled:
        return OrderMail(shop_key(address), number, sent, cancelled=True, extra_numbers=extra)
    body = html or plain
    total, currency = find_total(body)
    return OrderMail(
        shop=shop_key(address),
        number=number,
        sent_at=sent,
        lines=find_lines(body),
        total=total,
        currency=currency or ("EUR" if total is not None else None),
        extra_numbers=extra,
        ordered_on=find_order_day(body, sent) or find_order_day(text, sent),
    )
