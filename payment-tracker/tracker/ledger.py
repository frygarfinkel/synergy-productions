"""Read-side helpers: invoice status, balances, parties."""
from datetime import date


def invoices_with_status(conn, today: date, direction=None, party=None):
    sql = """
      SELECT i.*,
        COALESCE(SUM(CASE WHEN p.status='confirmed' THEN p.amount_cents END),0) AS paid_cents,
        COALESCE(SUM(CASE WHEN p.status='pending'   THEN p.amount_cents END),0) AS pending_cents,
        MAX(CASE WHEN p.status='confirmed' THEN p.paid_date END) AS last_paid
      FROM invoices i LEFT JOIN payments p ON p.invoice_id = i.id
      WHERE 1=1"""
    args = []
    if direction:
        sql += " AND i.direction=?"
        args.append(direction)
    if party:
        sql += " AND i.party=? COLLATE NOCASE"
        args.append(party)
    sql += " GROUP BY i.id ORDER BY i.due_date, i.id"
    out = []
    for r in conn.execute(sql, args):
        d = dict(r)
        d["remaining_cents"] = max(d["amount_cents"] - d["paid_cents"], 0)
        due = date.fromisoformat(d["due_date"])
        d["days_overdue"] = (today - due).days if d["remaining_cents"] > 0 and today > due else 0
        d["days_until_due"] = (due - today).days
        if d["remaining_cents"] == 0:
            d["status"] = "paid"
        elif d["days_overdue"] > 0:
            d["status"] = "overdue"
        else:
            d["status"] = "unpaid"
        d["partial"] = 0 < d["paid_cents"] < d["amount_cents"]
        d["label"] = {"paid": "Paid", "overdue": "Overdue", "unpaid": "Unpaid"}[d["status"]]
        if d["partial"]:
            d["label"] += " (partial)"
        out.append(d)
    return out


def party_names(conn, party: str):
    """The party's own name plus any saved bank-statement aliases."""
    names = [party]
    row = conn.execute("SELECT aliases FROM parties WHERE name=? COLLATE NOCASE", (party,)).fetchone()
    if row and row["aliases"]:
        names += [a.strip() for a in row["aliases"].split(",") if a.strip()]
    return names


def ensure_party(conn, name: str):
    conn.execute("INSERT OR IGNORE INTO parties(name) VALUES(?)", (name.strip(),))


def tx_remaining(conn, tx_id: int) -> int:
    row = conn.execute("""
      SELECT ABS(t.amount_cents) - COALESCE((SELECT SUM(amount_cents) FROM payments
        WHERE transaction_id=t.id AND status IN ('confirmed','pending')),0) AS rem
      FROM transactions t WHERE t.id=?""", (tx_id,)).fetchone()
    return max(row["rem"], 0) if row else 0
