"""Removed orders come back with a mail that arrives anew; "Auftragsbestätigung" joins the order."""

from datetime import UTC, datetime
from email.message import EmailMessage

from custom_components.hasos.mail.order_mail import parse_order_mail
from custom_components.hasos.order_book import BookedOrder, book_mail

NOW = datetime(2026, 12, 19, 14, 0, tzinfo=UTC)


def _mail(subject: str, body: str) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = "service@shop.example"
    msg["Subject"] = subject
    msg["Date"] = "Sat, 19 Dec 2026 13:37:00 +0100"
    msg.set_content(body)
    return msg


RECEIPT = _mail(
    "Ihre Bestellung ist eingegangen und wird geprüft",
    "Vielen Dank für Ihre Bestellung\nIHRE BESTELLUNG 12345678 vom 19. Dezember\n"
    "Testartikel\n1 × 10,00 EUR\nBruttopreis inkl. MwSt.: 15,99 EUR",
)
CONFIRMATION = _mail(
    "Auftragsbestätigung B1234567 (SHP-12345678)",
    "Guten Tag, im Anhang finden Sie Ihre Auftragsbestätigung.",
)


def test_confirmation_subject_gives_order_and_further_number():
    mail = parse_order_mail(CONFIRMATION)
    assert mail is not None
    assert mail.number == "12345678"
    assert mail.extra_numbers == ["B1234567"]


def test_confirmation_joins_the_order_of_the_receipt_in_any_order():
    for first, second in ((RECEIPT, CONFIRMATION), (CONFIRMATION, RECEIPT)):
        orders: dict[str, BookedOrder] = {}
        for msg in (first, second):
            book_mail(orders, parse_order_mail(msg), {})
        assert len(orders) == 1
        order = next(iter(orders.values()))
        assert order.number == "12345678"
        assert order.aliases == ["B1234567"]
        assert order.total == 15.99


def test_removed_order_only_comes_back_with_a_fresh_mail():
    orders: dict[str, BookedOrder] = {}
    book_mail(orders, parse_order_mail(RECEIPT), {})
    key = next(iter(orders))
    del orders[key]
    dismissed = {key: NOW}
    assert book_mail(orders, parse_order_mail(RECEIPT), dismissed) is None
    assert book_mail(orders, parse_order_mail(CONFIRMATION), dismissed) is None
    assert not orders
    assert book_mail(orders, parse_order_mail(RECEIPT), dismissed, revive=True) is not None
    assert key in orders and not dismissed


def test_aliases_survive_storing():
    orders: dict[str, BookedOrder] = {}
    book_mail(orders, parse_order_mail(CONFIRMATION), {})
    order = next(iter(orders.values()))
    assert BookedOrder.from_dict(order.to_dict()).aliases == ["B1234567"]


def test_items_come_from_the_receipt_whatever_the_order_of_the_mails():
    for first, second in ((RECEIPT, CONFIRMATION), (CONFIRMATION, RECEIPT)):
        orders: dict[str, BookedOrder] = {}
        for msg in (first, second):
            book_mail(orders, parse_order_mail(msg), {})
        order = next(iter(orders.values()))
        assert [(li.title, li.quantity, li.price) for li in order.lines] == [
            ("Testartikel", 1, 10.0)
        ]
        assert order.total == 15.99


def test_day_of_the_order_is_taken_from_the_text():
    from custom_components.hasos.mail.order_mail import find_order_day

    sent = datetime(2026, 12, 21, 9, 0, tzinfo=UTC)
    assert find_order_day("Ihre Bestellung 12345678 vom 19. Dezember", sent).day == 19
    assert find_order_day("Bestellung 12345678 vom 19.12.2026", sent).day == 19
    # a day that lies ahead of the mail is a year ago, a day after the mail is ignored
    january = datetime(2027, 1, 2, 9, 0, tzinfo=UTC)
    assert find_order_day("Bestellung 12345678 vom 30. Dezember", january).year == 2026
    assert find_order_day("Bestellung 12345678 vom 19. Dezember 2027", sent) is None
