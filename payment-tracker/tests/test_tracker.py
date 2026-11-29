import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import pytest

from tracker import db, importers, ledger, matching, report, service
from tracker.app import create_app
from tracker.matching import Candidate, name_score, propose
from tracker.money import fmt_money, parse_date, parse_money
from tracker.providers import PlaidProvider

SAMPLE = Path(__file__).resolve().parent.parent / "sample_data"
TODAY = date(2026, 11, 27)


@pytest.fixture
def conn(tmp_path):
    return db.connect(tmp_path / "t.db")


def add_inv(conn, direction, party, cents, due, number="", aliases=""):
    ledger.ensure_party(conn, party)
    if aliases:
        conn.execute("UPDATE parties SET aliases=? WHERE name=?", (aliases, party))
    cur = conn.execute("INSERT INTO invoices(direction,party,invoice_number,amount_cents,issue_date,due_date)"
                       " VALUES(?,?,?,?,?,?)", (direction, party, number, cents, "2026-11-01", due))
    conn.commit()
    return cur.lastrowid


def add_tx(conn, d, desc, cents, ext=None):
    conn.execute("INSERT INTO transactions(external_id,tx_date,description,amount_cents) VALUES(?,?,?,?)",
                 (ext or f"{d}{desc}{cents}", d, desc, cents))
    conn.commit()


# ---- helpers
def test_money_and_dates():
    assert parse_money("$1,234.50") == 123450 and parse_money("(12.00)") == -1200
    assert fmt_money(-5) == "-$0.05"
    assert parse_date("November 3, 2026") == "2026-11-03" and parse_date("11/03/2026") == "2026-11-03"
    with pytest.raises(ValueError):
        parse_money("abc")


# ---- matching (pure)
def C(i, party, rem, due="2026-11-30", names=None):
    return Candidate(i, party, rem, due, names or [party])


def test_exact_amount_and_name_is_confident():
    r = propose(150000, "Zelle payment from ACME PMT", [C(1, "Acme", 150000, names=["Acme", "ACME PMT"])])
    assert r == [(1, 150000, 1.0)]


def test_exact_amount_no_name_needs_review():
    (inv, cents, conf), = propose(25000, "Deposit", [C(1, "Zed Co", 25000)])
    assert conf < matching.AUTO_THRESHOLD


def test_ambiguous_equal_amounts_low_confidence():
    r = propose(25000, "Deposit", [C(1, "A", 25000), C(2, "B", 25000)])
    assert r[0][2] < matching.AUTO_THRESHOLD


def test_partial_payment_goes_to_review():
    (inv, cents, conf), = propose(40000, "ACH BRIGHTLINE STUDIOS", [C(1, "Brightline Studios", 100000)])
    assert (inv, cents) == (1, 40000) and conf < matching.AUTO_THRESHOLD


def test_one_deposit_covers_two_invoices():
    r = propose(150000, "BRIGHTLINE STUDIOS", [C(1, "Brightline Studios", 100000, "2026-11-01"),
                                                C(2, "Brightline Studios", 50000, "2026-11-15")])
    assert [(i, c) for i, c, _ in r] == [(1, 100000), (2, 50000)] and r[0][2] >= matching.AUTO_THRESHOLD


def test_overpayment_leaves_remainder_unmatched():
    r = propose(130000, "BRIGHTLINE STUDIOS", [C(1, "Brightline Studios", 100000)])
    assert r[0][1] == 100000 and r[0][2] < matching.AUTO_THRESHOLD


def test_unrelated_deposit_no_match():
    assert propose(77700, "Random refund", [C(1, "Acme", 150000)]) == []


def test_name_score_ignores_noise_and_suffixes():
    assert name_score("ACH CREDIT ACME CONSULTING PAYMENT", ["Acme Consulting LLC"]) == 1.0
    assert name_score("COFFEE SHOP", ["Acme Consulting LLC"]) == 0


# ---- DB flow
def test_end_to_end_matching_and_status(conn):
    acme = add_inv(conn, "receivable", "Acme Consulting LLC", 150000, "2026-11-15", aliases="ACME PMT")
    bright = add_inv(conn, "receivable", "Brightline Studios", 100000, "2026-11-10")
    rent = add_inv(conn, "payable", "Office Landlord Inc", 220000, "2026-12-01")
    late = add_inv(conn, "receivable", "Slowpay Corp", 90000, "2026-11-01")
    txs = importers.parse_bank_csv((SAMPLE / "chase_sample.csv").read_text())
    assert len(txs) == 5
    importers.import_transactions(conn, txs)
    assert importers.import_transactions(conn, txs) == (0, 5)  # re-import is a no-op
    confirmed, pending = matching.run_matching(conn, TODAY)
    assert (confirmed, pending) == (2, 1)  # acme + rent auto; brightline partial -> review; $250 stays unmatched

    st = {i["id"]: i for i in ledger.invoices_with_status(conn, TODAY)}
    assert st[acme]["status"] == "paid"
    assert st[rent]["status"] == "paid"
    assert st[bright]["status"] == "overdue" and st[bright]["pending_cents"] == 40000  # not counted until confirmed
    assert st[late]["status"] == "overdue" and st[late]["days_overdue"] == 26


def test_rejected_match_is_not_reproposed(conn):
    add_inv(conn, "receivable", "Zed Co", 25000, "2026-12-01")
    add_tx(conn, "2026-11-21", "Deposit", 25000)
    matching.run_matching(conn, TODAY)
    conn.execute("UPDATE payments SET status='rejected'")
    conn.commit()
    assert matching.run_matching(conn, TODAY) == (0, 0)


def test_report_contents(conn):
    add_inv(conn, "receivable", "Acme Consulting LLC", 150000, "2026-11-15", aliases="ACME PMT")
    add_inv(conn, "receivable", "Slowpay Corp", 90000, "2026-11-01")
    add_inv(conn, "payable", "Office Landlord Inc", 220000, "2026-12-01")
    importers.import_transactions(conn, importers.parse_bank_csv((SAMPLE / "chase_sample.csv").read_text()))
    matching.run_matching(conn, TODAY)
    r = report.build_report(conn, "2026-11-14", "2026-11-27", TODAY)
    assert r["total_in"] == 150000 and r["total_out"] == 220000
    assert [i["party"] for i in r["recv_overdue"]] == ["Slowpay Corp"]
    assert len(r["unmatched"]) >= 1  # the $250 "Deposit" and the coffee charge
    txt = report.render_text(r)
    assert "Slowpay Corp" in txt and "$1,500.00" in txt
    assert "<script" not in report.render_html(r)


def test_html_report_escapes_names(conn):
    add_inv(conn, "receivable", "<script>alert(1)</script>", 100, "2026-11-01")
    html = report.render_html(report.build_report(conn, "2026-11-01", "2026-11-27", TODAY))
    assert "<script>" not in html


def test_report_runs_every_14_days(conn):
    add_inv(conn, "receivable", "Acme", 100, "2026-12-01")
    assert service.run_check(conn, TODAY)["report_id"]
    assert service.run_check(conn, date(2026, 12, 3))["report_id"] is None
    assert service.run_check(conn, date(2026, 12, 11))["report_id"]


# ---- importers
def test_csv_variants():
    t = importers.parse_bank_csv("Date,Description,Debit,Credit\n2026-11-01,PAY,,100.00\n2026-11-02,BILL,40.00,\n")
    assert [x.amount_cents for x in t] == [10000, -4000]
    twins = importers.parse_bank_csv("Date,Description,Amount\n11/01/2026,X,5\n11/01/2026,X,5\n")
    assert len({x.external_id for x in twins}) == 2
    with pytest.raises(ValueError):
        importers.parse_bank_csv("foo,bar\n1,2\n")


def test_invoice_text_extraction():
    g = importers.parse_invoice_text((SAMPLE / "sample_invoice.txt").read_text(), "receivable")
    assert g["invoice_number"] == "INV-1042" and g["amount"] == "1500.00"
    assert g["party"] == "Acme Consulting LLC"
    assert g["issue_date"] == "2026-11-03" and g["due_date"] == "2026-11-18"


# ---- Plaid (mocked)
def test_plaid_sync_sign_and_paging(monkeypatch):
    for k in ("PLAID_CLIENT_ID", "PLAID_SECRET", "PLAID_ACCESS_TOKEN"):
        monkeypatch.setenv(k, "x")
    pages = [{"added": [{"transaction_id": "a", "date": "2026-11-01", "name": "ACME", "amount": -150.0}],
              "modified": [], "removed": [], "has_more": True, "next_cursor": "c1"},
             {"added": [{"transaction_id": "b", "date": "2026-11-02", "name": "RENT", "amount": 99.5},
                        {"transaction_id": "p", "date": "2026-11-02", "name": "PEND", "amount": 1, "pending": True}],
              "modified": [], "removed": [{"transaction_id": "z"}], "has_more": False, "next_cursor": "c2"}]
    calls = []
    p = PlaidProvider(post=lambda path, body: (calls.append(body), pages.pop(0))[1])
    res = p.fetch()
    assert [t.amount_cents for t in res.txs] == [15000, -9950]  # inflow positive, pending skipped
    assert res.next_state == "c2" and res.removed_ids == ["plaid:z"] and calls[1]["cursor"] == "c1"


# ---- web app smoke tests
@pytest.fixture
def client(tmp_path):
    app = create_app(tmp_path / "w.db", tmp_path / "up")
    app.config["TESTING"] = True
    return app.test_client()


def test_web_flow(client):
    assert client.get("/").status_code == 200
    r = client.post("/invoices/new", data={"direction": "receivable", "party": "Acme", "amount": "1500",
                                           "due_date": "2026-12-15", "action": "save"}, follow_redirects=True)
    assert b"Invoice saved" in r.data
    r = client.post("/invoices/new", data={"direction": "receivable", "action": "extract",
                                           "paste": (SAMPLE / "sample_invoice.txt").read_text()})
    assert b"Acme Consulting LLC" in r.data and b"INV-1042" in r.data
    csv = (SAMPLE / "chase_sample.csv").read_bytes()
    from io import BytesIO
    r = client.post("/transactions", data={"csv": (BytesIO(csv), "x.csv")}, follow_redirects=True)
    assert b"Imported 5" in r.data
    for path in ("/invoices", "/transactions", "/review", "/reports", "/parties"):
        assert client.get(path).status_code == 200
    r = client.post("/run-check", follow_redirects=True)
    assert b"Payment update" in r.data


def test_bad_upload_and_validation(client):
    from io import BytesIO
    r = client.post("/invoices/new", data={"direction": "receivable", "action": "save",
                                           "file": (BytesIO(b"x"), "evil.exe")})
    assert b"Upload a PDF" in r.data
    r = client.post("/invoices/new", data={"direction": "receivable", "party": "A", "amount": "abc",
                                           "due_date": "2026-12-01", "action": "save"})
    assert b"Not a valid amount" in r.data


def test_password_protection(tmp_path, monkeypatch):
    monkeypatch.setenv("APP_PASSWORD", "s3cret")
    c = create_app(tmp_path / "p.db", tmp_path / "up").test_client()
    assert c.get("/").status_code == 401
    import base64
    ok = {"Authorization": "Basic " + base64.b64encode(b"me:s3cret").decode()}
    assert c.get("/", headers=ok).status_code == 200
    assert c.post("/run-check", headers={**ok, "Origin": "http://evil.example"}).status_code == 403
