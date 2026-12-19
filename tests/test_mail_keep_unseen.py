"""„Mails ungelesen lassen“: fetch_new reads by UID and never marks a mail."""

from datetime import date

from custom_components.hasos.mail.imap import MailboxClient

from .test_mail_imap import RAW, FakeImap


class UidImap(FakeImap):
    """FakeImap with UIDVALIDITY and UID ranges."""

    validity = 7

    def response(self, code):
        return code, [str(self.validity).encode()]

    def uid(self, command, *args):
        self.calls.append(("uid", command, *args))
        if command == "SEARCH":
            crit = " ".join(str(a) for a in args[1:])
            uids = sorted(int(u) for u in self.mails)
            if crit.startswith("UID "):
                lo = int(crit.split()[1].split(":")[0])
                hit = [u for u in uids if u >= lo] or uids[-1:]  # "n:*" quirk
            elif crit.startswith("SINCE"):
                hit = [u for u in uids if u >= 3]  # pretend 3.. are recent
            else:
                hit = uids
            return "OK", [" ".join(map(str, hit)).encode()]
        if command == "FETCH":
            uid = args[0]
            return "OK", [(f"{uid} (UID {uid} BODY[] {{1}}".encode(), self.mails[uid]), b")"]
        return "OK", [None]


def _client(mails):
    FakeImap.instances = []
    return MailboxClient(
        "imap.mailbox.org",
        "u",
        "p",
        factory=lambda host, port, ssl_context=None, timeout=None: UidImap(
            host, port, mails=mails
        ),
    )


MAILS = {str(u): RAW for u in range(1, 6)}


def _stores(fake):
    return [c for c in fake.calls if c[:2] == ("uid", "STORE")]


def test_first_run_reads_recent_mails_and_sets_the_cursor():
    client = _client(MAILS)
    mails, cursor = client.fetch_new(None, date(2026, 12, 17))
    assert [u for u, _ in mails] == ["3", "4", "5"]
    assert cursor == (7, 5)
    assert not _stores(FakeImap.instances[-1])


def test_next_run_reads_only_newer_mails():
    client = _client({**MAILS, "6": RAW})
    mails, cursor = client.fetch_new((7, 5), date(2026, 12, 17))
    assert [u for u, _ in mails] == ["6"]
    assert cursor == (7, 6)


def test_nothing_new_keeps_the_cursor_despite_the_star_quirk():
    client = _client(MAILS)
    mails, cursor = client.fetch_new((7, 5), date(2026, 12, 17))
    assert mails == []
    assert cursor == (7, 5)


def test_other_uidvalidity_starts_over():
    client = _client(MAILS)
    mails, cursor = client.fetch_new((3, 99), date(2026, 12, 17))
    assert [u for u, _ in mails] == ["3", "4", "5"]
    assert cursor == (7, 5)


def test_days_set_how_far_back_a_rescan_reads():
    client = _client(MAILS)
    client.fetch_new(None, date(2026, 12, 17), 14)
    searches = [c for c in FakeImap.instances[-1].calls if c[:3] == ("uid", "SEARCH", None)]
    assert any("03-Dec-2026" in c for c in searches)
