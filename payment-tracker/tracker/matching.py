"""Cross-reference bank transactions with invoices.

`propose()` is pure (easy to test). `run_matching()` applies it to the DB.
Confidence >= AUTO_THRESHOLD is confirmed automatically; anything lower lands
in the review queue and does NOT count as paid until you confirm it.
"""
import os
import re
from dataclasses import dataclass, field

from . import ledger

AUTO_THRESHOLD = float(os.environ.get("MATCH_AUTO_THRESHOLD", "0.8"))
TOLERANCE_CENTS = int(os.environ.get("MATCH_TOLERANCE_CENTS", "0"))
NAME_MATCH_MIN = 0.5

_NOISE = {
    "ZELLE", "PAYMENT", "PMT", "FROM", "TO", "ACH", "CREDIT", "DEBIT", "DEPOSIT", "ONLINE",
    "TRANSFER", "WIRE", "CHECK", "PPD", "WEB", "CCD", "ID", "CO", "REF", "INC", "LLC", "LTD",
    "CORP", "COMPANY", "THE", "AND", "ORIG", "INDN", "SEC", "TRN", "DES", "NAME", "BILL", "PAY",
    "PAYMENTS", "INVOICE", "INV", "REMOTE", "MOBILE", "QUICKPAY", "WITH", "FOR", "XFER",
}


def _tokens(s: str, drop_noise=True):
    toks = re.sub(r"[^A-Z0-9 ]", " ", s.upper()).split()
    return [t for t in toks if not (drop_noise and (t in _NOISE or t.isdigit()))]


def name_score(description: str, names) -> float:
    """0..1: how strongly the bank description points to any of `names`."""
    desc = _tokens(description)
    desc_joined = "".join(desc)
    best = 0.0
    for name in names:
        nt = _tokens(name)
        if not nt:
            continue
        if "".join(nt) in desc_joined:
            return 1.0
        overlap = sum(1 for t in nt if t in desc) / len(nt)
        best = max(best, overlap)
    return best


@dataclass
class Candidate:
    id: int
    party: str
    remaining: int
    due_date: str
    names: list = field(default_factory=list)


def propose(amount: int, description: str, candidates, tolerance=TOLERANCE_CENTS):
    """Return [(invoice_id, cents, confidence)] for a deposit/withdrawal of `amount` cents."""
    if amount <= 0 or not candidates:
        return []
    scored = [(name_score(description, c.names), c) for c in candidates]

    # 1. An invoice whose outstanding balance equals the amount.
    exact = [(s, c) for s, c in scored if abs(c.remaining - amount) <= tolerance]
    if exact:
        exact.sort(key=lambda x: (-x[0], x[1].due_date))
        s, c = exact[0]
        if s >= NAME_MATCH_MIN:
            conf = 0.5 + 0.5 * s
        else:
            conf = 0.5 if len(exact) == 1 else 0.4  # amount only: a human should confirm
        return [(c.id, min(amount, c.remaining), round(conf, 2))]

    # 2. Name matches: pay that party's oldest invoices first.
    named = [(s, c) for s, c in scored if s >= NAME_MATCH_MIN]
    if not named:
        return []
    top_party = max(named, key=lambda x: x[0])[1].party.lower()
    invs = sorted((c for s, c in named if c.party.lower() == top_party), key=lambda c: (c.due_date, c.id))
    if len(invs) > 1 and abs(sum(c.remaining for c in invs) - amount) <= tolerance:
        return [(c.id, c.remaining, 0.9) for c in invs]
    left, out = amount, []
    for c in invs:
        if left <= tolerance:
            break
        pay = min(left, c.remaining)
        out.append((c.id, pay, None))
        left -= pay
    clean = left <= tolerance and out and out[-1][1] == next(c.remaining for c in invs if c.id == out[-1][0])
    conf = 0.85 if clean else 0.7   # partial or over-payment -> review
    return [(i, a, conf) for i, a, _ in out]


def _candidates(conn, direction, today, blocked_invoice_ids):
    cands = []
    for inv in ledger.invoices_with_status(conn, today, direction=direction):
        remaining = inv["amount_cents"] - inv["paid_cents"] - inv["pending_cents"]
        if remaining > 0 and inv["id"] not in blocked_invoice_ids:
            cands.append(Candidate(inv["id"], inv["party"], remaining, inv["due_date"],
                                   ledger.party_names(conn, inv["party"])))
    return cands


def run_matching(conn, today, auto_threshold=AUTO_THRESHOLD, tolerance=TOLERANCE_CENTS):
    """Match every un-matched transaction. Returns (auto_confirmed, needs_review)."""
    confirmed = pending = 0
    txs = conn.execute("SELECT * FROM transactions WHERE ignored=0 ORDER BY tx_date, id").fetchall()
    for tx in txs:
        remaining = ledger.tx_remaining(conn, tx["id"])
        if remaining <= 0:
            continue
        direction = "receivable" if tx["amount_cents"] > 0 else "payable"
        blocked = {r["invoice_id"] for r in conn.execute(
            "SELECT invoice_id FROM payments WHERE transaction_id=? AND status='rejected'", (tx["id"],))}
        cands = _candidates(conn, direction, today, blocked)
        for inv_id, cents, conf in propose(remaining, tx["description"], cands, tolerance):
            status = "confirmed" if conf >= auto_threshold else "pending"
            conn.execute(
                "INSERT OR IGNORE INTO payments(invoice_id,transaction_id,amount_cents,paid_date,confidence,status)"
                " VALUES(?,?,?,?,?,?)", (inv_id, tx["id"], cents, tx["tx_date"], conf, status))
            confirmed += status == "confirmed"
            pending += status == "pending"
    conn.commit()
    return confirmed, pending
