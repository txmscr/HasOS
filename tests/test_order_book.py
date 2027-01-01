"""Order book ("Bestellungen"): order confirmations of any shop, parcels linked to them."""

from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from email.utils import format_datetime
from unittest.mock import patch

import pytest
from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.hasos.carriers.base import NotFound
from custom_components.hasos.const import CONF_POSTCODE, DOMAIN
from custom_components.hasos.mail.order_mail import (
    find_total,
    mail_refs,
    parse_amount,
    parse_order_mail,
    shop_key,
)
from custom_components.hasos.models import (
    OrderItem,
    Parcel,
    ParcelStatus,
    TrackingResult,
)
from custom_components.hasos.order_book import (
    CANCELLED,
    DONE,
    DONE_KEEP,
    ORDERED,
    PARTLY,
    SHIPPED,
    UNLINKED_KEEP,
    BookedOrder,
    LinkedParcel,
    book_mail,
    link_from_mail,
    sync,
)
from custom_components.hasos.store import ParcelStore

FETCH = "custom_components.hasos.carriers.dhl.DhlCarrier.fetch"
NOW = datetime(2026, 12, 19, 11, 0, tzinfo=UTC)
DHL = "00340999999999999911"
DHL2 = "00340999999999999912"

SHOP_HTML = """<html><body>
<h2>Guten Tag Max Mustermann,<br>vielen Dank für Ihre Bestellung bei beispielshop.de,
deren Eingang wir hiermit bestätigen.</h2>
<div>IHRE BESTELLUNG 12345678 vom 19. Dezember</div>
<table><tr><td>Artikel</td><td>Bestellung 1 von 1</td></tr>
<tr><td><img src="x"></td><td>Beispiel Tablet T10 10,1" Full HD, 4GB RAM, 64GB<br><br>
<b>Artikelnummer: A1000001</b></td><td>1 × 249,00 EUR</td></tr></table>
<table><tr><td>Zwischensumme:</td><td>249,00 EUR</td></tr>
<tr><td>Standard Versand (PayPal):</td><td>5,99 EUR</td></tr>
<tr><td><b>Bruttopreis inkl. MwSt.:</b></td><td><b>254,99 EUR</b></td></tr></table>
<div>Lieferadresse: Max Mustermann, Musterstraße 1, 12345 Musterstadt</div>
</body></html>"""

AMAZON_HTML = """<html><body><div>Vielen Dank für deine Bestellung!</div>
<div>Bestellt</div><div>Ankunft morgen</div><div>Bestellnr. 306-0000000-0000001</div>
<table><tr><td><img></td><td><div>Beispiel Kakao 800g Vorratsdose</div>
<div>Verkauf durch Amazon.de</div><div>Zustand: Neu</div><div>Menge: 4</div>
<div>5,69 €</div></td></tr></table>
<table><tr><td>Summe</td><td>21.62€</td></tr></table></body></html>"""


def _mail(frm, subj, html=None, plain=None, date=None, message_id=None) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = frm
    msg["To"] = "kunde@example.org"
    msg["Subject"] = subj
    msg["Date"] = date or "Sat, 19 Dec 2026 11:14:00 +0000"
    if message_id:
        msg["Message-ID"] = message_id
    if plain:
        msg.set_content(plain)
    if html:
        if plain:
            msg.add_alternative(html, subtype="html")
        else:
            msg.set_content(html, subtype="html")
    return msg


def _confirmation(**kw) -> EmailMessage:
    return _mail(
        "Beispielshop <service@beispielshop.de>",
        "Ihre Bestellung bei beispielshop.de",
        html=SHOP_HTML,
        **kw,
    )


def _parcel(number: str, status: ParcelStatus | None, carrier: str = "dhl", **kw) -> Parcel:
    result = None
    if status is not None:
        result = TrackingResult(status, None, None, None, None, None, None, None, None, [])
    return Parcel(
        number=number,
        carrier=carrier,
        carrier_mode="mail",
        name=None,
        added_at=NOW - timedelta(days=1),
        last_change_at=NOW,
        result=result,
        **kw,
    )


# ----- parser -----


def test_shop_confirmation_is_read():
    order = parse_order_mail(_confirmation())
    assert order is not None
    assert (order.shop, order.number) == ("beispielshop.de", "12345678")
    assert [(li.title, li.quantity, li.price) for li in order.lines] == [
        ('Beispiel Tablet T10 10,1" Full HD, 4GB RAM, 64GB', 1, 249.0)
    ]
    assert (order.total, order.currency) == (254.99, "EUR")


def test_amazon_confirmation_is_read():
    order = parse_order_mail(
        _mail("Amazon.de <bestellbestaetigung@amazon.de>", "Bestellt: „Beispiel Kakao…“",
              html=AMAZON_HTML)
    )
    assert (order.shop, order.number) == ("amazon", "306-0000000-0000001")
    assert [(li.title, li.quantity, li.price) for li in order.lines] == [
        ("Beispiel Kakao 800g Vorratsdose", 4, 5.69)
    ]
    assert order.total == 21.62


def test_plain_confirmation_with_order_number_label():
    order = parse_order_mail(
        _mail("Shop <shop@mail.example-shop.com>", "Bestellbestätigung",
              plain="Hallo,\nBestellnummer: AB-123456\nGesamtsumme: 1.234,56 €\n")
    )
    assert (order.shop, order.number, order.total) == ("example-shop.com", "AB-123456", 1234.56)


@pytest.mark.parametrize(
    ("frm", "subj", "plain"),
    [
        # no confirmation
        ("Shop <shop@example.org>", "Newsletter", "Bestellnummer: 12345678"),
        # no number
        ("Shop <shop@example.org>", "Danke", "Vielen Dank für Ihre Bestellung!"),
        # a carrier's mail
        ("DHL <noreply@dhl.de>", "Ihre Sendung", "Vielen Dank für Ihre Bestellung 12345678"),
    ],
)
def test_no_order(frm, subj, plain):
    carriers = frozenset({"dhl.de"})
    assert parse_order_mail(_mail(frm, subj, plain=plain), carriers) is None


def test_cancellation_is_read():
    order = parse_order_mail(
        _mail("Shop <shop@example.org>", "Bestellung storniert", plain="Bestellnummer: 12345678")
    )
    assert order.cancelled and order.number == "12345678"


@pytest.mark.parametrize(
    ("text", "value"),
    [("254,99", 254.99), ("1.234,56", 1234.56), ("21.62", 21.62), ("1,234.56", 1234.56),
     ("1.234", 1234.0), ("5", 5.0)],
)
def test_amount(text, value):
    assert parse_amount(text) == value


def test_total_never_takes_the_subtotal():
    assert find_total("Zwischensumme: 10,00 €\nVersand 4,99 €") == (None, None)
    assert find_total("Zwischensumme 10,00 €\nGesamtbetrag 14,99 €") == (14.99, "EUR")


def test_refs_and_shop_key():
    assert mail_refs("Bestellung 12345678 mit 00340999999999999911, Kd 1234") == {
        "12345678", DHL
    }
    assert shop_key("versand@news.beispielshop.de") == "beispielshop.de"
    assert shop_key("x@amazon.de") == "amazon"
    assert shop_key("x@shop.co.uk") == "shop.co.uk"


# ----- book -----


def _booked() -> dict[str, BookedOrder]:
    orders: dict[str, BookedOrder] = {}
    book_mail(orders, parse_order_mail(_confirmation()), {})
    return orders


def test_book_once_and_merge():
    orders = _booked()
    book_mail(orders, parse_order_mail(_confirmation()), {})
    assert list(orders) == ["beispielshop.de:12345678"]
    assert orders["beispielshop.de:12345678"].state == ORDERED


def test_dismissed_order_is_not_booked_again():
    orders: dict[str, BookedOrder] = {}
    book_mail(orders, parse_order_mail(_confirmation()), {"beispielshop.de:12345678": NOW})
    assert orders == {}


def test_parcel_named_in_a_mail_is_linked_and_order_closes():
    orders = _booked()
    order = orders["beispielshop.de:12345678"]
    parcels = {DHL: _parcel(DHL, ParcelStatus.IN_TRANSIT)}
    assert link_from_mail(orders, [DHL], mail_refs("Bestellung 12345678 versandt"), None, parcels)
    sync(orders, parcels, NOW, {})
    assert order.state == SHIPPED and order.closed_at is None
    parcels[DHL2] = _parcel(DHL2, ParcelStatus.IN_TRANSIT)
    link_from_mail(orders, [DHL2], frozenset(), "beispielshop.de", parcels)
    assert order.linked(DHL2) is None  # the order has a parcel: no guess by the shop
    link_from_mail(orders, [DHL2], mail_refs("12345678"), None, parcels)
    parcels[DHL] = _parcel(DHL, ParcelStatus.DELIVERED)
    sync(orders, parcels, NOW, {})
    assert order.state == PARTLY
    parcels[DHL2] = _parcel(DHL2, ParcelStatus.DELIVERED)
    sync(orders, parcels, NOW, {})
    assert order.state == DONE and order.closed_at == NOW
    # kept a while, then dropped
    sync(orders, parcels, NOW + DONE_KEEP + timedelta(minutes=1), {})
    assert orders == {}


def test_shop_mail_without_number_goes_to_the_one_waiting_order():
    orders = _booked()
    parcels = {DHL: _parcel(DHL, ParcelStatus.IN_TRANSIT)}
    assert link_from_mail(orders, [DHL], frozenset(), "beispielshop.de", parcels)
    assert orders["beispielshop.de:12345678"].linked(DHL) is not None


def test_amazon_order_entries_are_booked_and_linked():
    items = [OrderItem("B000", 2, "Beispiel Becher")]
    parcels = {
        "AMZ30600000000000001": _parcel(
            "AMZ30600000000000001", ParcelStatus.DELIVERED, "amazon", items=items
        ),
        "AMZ30600000000000001P2": _parcel(
            "AMZ30600000000000001P2", ParcelStatus.IN_TRANSIT, "amazon"
        ),
    }
    orders: dict[str, BookedOrder] = {}
    assert sync(orders, parcels, NOW, {})
    order = orders["amazon:30600000000000001"]
    assert order.number == "306-0000000-0000001" and order.shop_name == "Amazon"
    assert [(li.title, li.quantity) for li in order.lines] == [("Beispiel Becher", 2)]
    assert len(order.parcels) == 2 and order.state == PARTLY
    # the confirmation mail of the same order books no second one
    book_mail(orders, parse_order_mail(
        _mail("Amazon.de <bestellbestaetigung@amazon.de>", "Bestellt", html=AMAZON_HTML)
    ), {})
    assert list(orders) == ["amazon:30600000000000001"]
    # a parcel gone (cleaned up, folded) counts as delivered
    del parcels["AMZ30600000000000001P2"]
    sync(orders, parcels, NOW, {})
    assert order.state == DONE


def test_cancelled_parcels_and_cancellation_mail():
    parcels = {"AMZ30600000000000002": _parcel(
        "AMZ30600000000000002", ParcelStatus.CANCELLED, "amazon")}
    orders: dict[str, BookedOrder] = {}
    sync(orders, parcels, NOW, {})
    assert orders["amazon:30600000000000002"].state == CANCELLED
    orders = _booked()
    cancel = parse_order_mail(
        _mail("Shop <shop@beispielshop.de>", "Bestellung storniert", plain="Bestellnummer 12345678")
    )
    book_mail(orders, cancel, {})
    assert orders["beispielshop.de:12345678"].state == CANCELLED


def test_order_without_parcel_is_dropped_after_a_while():
    orders = _booked()
    sync(orders, {}, NOW + UNLINKED_KEEP + timedelta(days=1), {})
    assert orders == {}


async def test_store_keeps_the_book(hass, hass_storage):
    store = ParcelStore(hass)
    store.orders = _booked()
    store.orders["beispielshop.de:12345678"].parcels.append(LinkedParcel(DHL, manual=True))
    store.dismissed_orders = {"x:1": NOW}
    await store.async_save()
    again = ParcelStore(hass)
    await again.async_load()
    order = again.orders["beispielshop.de:12345678"]
    assert order.to_dict() == store.orders["beispielshop.de:12345678"].to_dict()
    assert again.dismissed_orders == {"x:1": NOW}


def test_unreadable_stored_order_is_dropped():
    assert BookedOrder.from_dict({"key": "x"}) is None
    assert BookedOrder.from_dict("nonsense") is None


# ----- in Home Assistant -----


@pytest.fixture
async def entry(hass):
    e = MockConfigEntry(domain=DOMAIN, data={CONF_POSTCODE: "10115"})
    e.add_to_hass(hass)
    with patch(FETCH):
        assert await hass.config_entries.async_setup(e.entry_id)
        await hass.async_block_till_done()
    return e


def _now_date(hours: int = 1) -> str:
    return format_datetime(dt_util.utcnow() - timedelta(hours=hours))


async def test_confirmation_books_order_and_shipping_mail_links_parcel(hass, entry):
    coordinator = entry.runtime_data
    raw = _confirmation(date=_now_date(2), message_id="<c1@example.org>").as_bytes()
    result = await coordinator.async_import_raw_mail(raw)
    assert result["result"] == "recognized"
    key = "beispielshop.de:12345678"
    assert key in coordinator.store.orders
    shipping = _mail(
        "Beispielshop <versand@beispielshop.de>",
        "Ihre Bestellung 12345678 wurde versandt",
        plain=f"Ihre Bestellung 12345678 ist unterwegs.\nDHL Sendungsnummer: {DHL}\n",
        date=_now_date(1),
        message_id="<s1@example.org>",
    ).as_bytes()
    with patch(FETCH, side_effect=NotFound(DHL)):
        await coordinator.async_import_raw_mail(shipping)
    order = coordinator.store.orders[key]
    assert [p.number for p in order.parcels] == [DHL]
    coordinator.async_set_updated_data(dict(coordinator.store.parcels))
    await hass.async_block_till_done()
    state = hass.states.get("sensor.bestellungen")
    assert state.state == "1"
    [shown] = state.attributes["orders"]
    assert shown["id"] == key and shown["state"] in (SHIPPED, ORDERED)
    assert shown["total"] == 254.99 and shown["items"][0]["quantity"] == 1
    assert shown["parcels"][0]["entity_id"] == f"sensor.paket_{DHL}"
    # nothing of the buyer
    assert "Mustermann" not in str(state.attributes) and "Musterstraße" not in str(
        state.attributes
    )

    await hass.services.async_call(DOMAIN, "mark_delivered", {"number": DHL}, blocking=True)
    assert coordinator.store.orders[key].state == DONE
    assert hass.states.get("sensor.bestellungen").state == "0"


async def test_services(hass, entry):
    coordinator = entry.runtime_data
    await coordinator.async_import_raw_mail(
        _confirmation(date=_now_date(2), message_id="<c2@example.org>").as_bytes()
    )
    key = "beispielshop.de:12345678"
    with patch(FETCH, side_effect=NotFound(DHL)):
        await hass.services.async_call(DOMAIN, "add_parcel", {"number": DHL}, blocking=True)
    await hass.services.async_call(
        DOMAIN, "order_link_parcel", {"order_id": key, "number": DHL}, blocking=True
    )
    order = coordinator.store.orders[key]
    assert order.linked(DHL).manual
    await hass.services.async_call(
        DOMAIN, "order_unlink_parcel", {"order_id": key, "number": DHL}, blocking=True
    )
    assert order.parcels == [] and order.unlinked == [DHL]
    await hass.services.async_call(DOMAIN, "order_set_done", {"order_id": key}, blocking=True)
    assert order.state == DONE
    await hass.services.async_call(
        DOMAIN, "order_set_done", {"order_id": key, "done": False}, blocking=True
    )
    assert order.state == ORDERED
    await hass.services.async_call(DOMAIN, "order_remove", {"order_id": key}, blocking=True)
    assert key not in coordinator.store.orders and key in coordinator.store.dismissed_orders
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "order_remove", {"order_id": key}, blocking=True)


# ----- Bestellbestätigung wie notebooksbilliger.de sie schickt, über den Mail-Import -----

NBB_HTML = SHOP_HTML.replace(
    "vielen Dank für Ihre Bestellung bei beispielshop.de,\nderen Eingang wir hiermit bestätigen.",
    "vielen Dank für Ihre Bestellung bei beispielshop.de, deren Eingang wir hiermit bestätigen.",
)


def _nbb_mail(**kw) -> EmailMessage:
    return _mail(
        "service@beispielshop.de",
        "Ihre Bestellung bei BS ist eingegangen und wird geprüft",
        html=NBB_HTML,
        plain="Guten Tag,\nIhre Bestellung 12345678 vom 19. Dezember\n1 × 249,00 EUR\n",
        **kw,
    )


def test_subject_only_wording_is_enough():
    msg = _mail(
        "service@beispielshop.de",
        "Ihre Bestellung bei BS ist eingegangen und wird geprüft",
        plain="Ihre Bestellung 12345678 vom 19. Dezember\nBruttopreis inkl. MwSt.: 254,99 EUR\n",
    )
    order = parse_order_mail(msg)
    assert order is not None and order.number == "12345678" and order.total == 254.99


class KeepUnseenBox:
    """A mailbox for "Mails ungelesen lassen": the cursor says what was read before."""

    def __init__(self, mails):
        self.mails = mails
        self.cursors = []

    def fetch_new(self, cursor, today):
        self.cursors.append(cursor)
        return (list(self.mails) if cursor is None else []), (7, len(self.mails))

    def finish(self, dispositions, move):
        raise AssertionError("nothing is marked or moved")


async def test_first_import_after_the_update_reads_the_recent_mails_again(hass):
    from custom_components.hasos.coordinator import ParcelCoordinator

    raw = _nbb_mail(date=_now_date(1), message_id="<n@example.org>").as_bytes()
    box = KeepUnseenBox([("1", raw)])
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_POSTCODE: "10115"}, options={"keep_unseen": True}
    )
    entry.add_to_hass(hass)
    store = ParcelStore(hass)
    await store.async_load()
    store.mail_cursor = (7, 99)  # read to the end before the update
    coordinator = ParcelCoordinator(hass, entry, store, {}, box)
    await coordinator.async_import_mail()
    assert box.cursors == [None]
    assert "beispielshop.de:12345678" in store.orders and store.orders_scanned
    # only once: the next import goes on from the cursor
    coordinator._mail_next = None
    await coordinator.async_import_mail()
    assert box.cursors == [None, (7, 1)]


class RescanBox(KeepUnseenBox):
    def __init__(self, mails):
        super().__init__(mails)
        self.days = []

    def fetch_new(self, cursor, today, days=7):
        self.days.append(days)
        return super().fetch_new(cursor, today)


async def test_rescan_reads_again_and_brings_a_removed_order_back(hass):
    from custom_components.hasos.coordinator import ParcelCoordinator

    raw = _nbb_mail(date=_now_date(1), message_id="<n@example.org>").as_bytes()
    box = RescanBox([("1", raw)])
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_POSTCODE: "10115"}, options={"keep_unseen": True}
    )
    entry.add_to_hass(hass)
    store = ParcelStore(hass)
    await store.async_load()
    store.orders_scanned = True
    store.mail_cursor = (7, 1)  # the mail is behind the cursor: never read again
    coordinator = ParcelCoordinator(hass, entry, store, {}, box)
    await coordinator.async_import_mail()
    assert not store.orders
    await coordinator.async_rescan_mail(14)
    assert box.days == [7, 14]  # (the first import reads with the default)
    assert "beispielshop.de:12345678" in store.orders
    key = "beispielshop.de:12345678"
    await coordinator.async_order_remove(key)
    assert key not in store.orders
    await coordinator.async_rescan_mail(14)
    assert key in store.orders
    assert [li.title for li in store.orders[key].lines]


def test_superscript_cents_and_reread_fixes_price():
    html = (
        "<p>Vielen Dank für deine Bestellung!</p><p>Bestellnr. 306-5353640-4529142</p>"
        "<p>Schleifhülsen Satz</p><p>Menge: 1</p><p><span>14</span><sup>99€</sup></p>"
        "<p>Summe 13.49€</p>"
    )
    mail = parse_order_mail(
        _mail("Amazon.de <bestellbestaetigung@amazon.de>", "Bestellt", html=html)
    )
    assert mail.lines[0].price == 14.99 and mail.total == 13.49
    orders: dict[str, BookedOrder] = {}
    order = book_mail(orders, mail, {})
    order.lines = [type(mail.lines[0])("Schleifhülsen Satz", 1, 1499.0)]  # the old reading
    assert book_mail(orders, mail, {}).lines[0].price == 14.99
