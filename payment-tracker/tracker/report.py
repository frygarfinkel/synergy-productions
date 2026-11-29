"""Bi-weekly update: who paid in, what went out, who is late, what you owe."""
from datetime import date, timedelta
from html import escape

from . import ledger
from .money import fmt_money


def build_report(conn, start: str, end: str, today: date) -> dict:
    def payments(direction):
        return [dict(r) for r in conn.execute("""
          SELECT p.amount_cents, p.paid_date, i.party, i.invoice_number, i.id AS invoice_id
          FROM payments p JOIN invoices i ON i.id=p.invoice_id
          WHERE p.status='confirmed' AND i.direction=? AND p.paid_date BETWEEN ? AND ?
          ORDER BY p.paid_date""", (direction, start, end))]

    recv = ledger.invoices_with_status(conn, today, "receivable")
    pay = ledger.invoices_with_status(conn, today, "payable")
    soon = today + timedelta(days=14)
    unmatched = [dict(r) for r in conn.execute("""
      SELECT t.* FROM transactions t WHERE t.ignored=0 AND t.tx_date BETWEEN ? AND ?
        AND ABS(t.amount_cents) > COALESCE((SELECT SUM(amount_cents) FROM payments
              WHERE transaction_id=t.id AND status IN ('confirmed','pending')),0)
      ORDER BY t.tx_date""", (start, end))]
    money_in, money_out = payments("receivable"), payments("payable")
    open_r = [i for i in recv if i["remaining_cents"] > 0]
    open_p = [i for i in pay if i["remaining_cents"] > 0]
    return {
        "start": start, "end": end, "generated": today.isoformat(),
        "money_in": money_in, "total_in": sum(p["amount_cents"] for p in money_in),
        "money_out": money_out, "total_out": sum(p["amount_cents"] for p in money_out),
        "paid_in_full": [i for i in recv if i["status"] == "paid" and i["last_paid"] and start <= i["last_paid"] <= end],
        "recv_overdue": [i for i in open_r if i["status"] == "overdue"],
        "recv_upcoming": [i for i in open_r if i["status"] == "unpaid"],
        "recv_outstanding": sum(i["remaining_cents"] for i in open_r),
        "pay_overdue": [i for i in open_p if i["status"] == "overdue"],
        "pay_soon": [i for i in open_p if i["status"] == "unpaid" and i["due_date"] <= soon.isoformat()],
        "pay_outstanding": sum(i["remaining_cents"] for i in open_p),
        "needs_review": conn.execute("SELECT COUNT(*) FROM payments WHERE status='pending'").fetchone()[0],
        "unmatched": unmatched,
    }


def render_text(r: dict) -> str:
    L = [f"PAYMENT UPDATE  {r['start']} to {r['end']}", ""]
    L += [f"Money IN : {fmt_money(r['total_in'])}   ({len(r['money_in'])} payments)",
          f"Money OUT: {fmt_money(r['total_out'])}   ({len(r['money_out'])} payments)",
          f"Still owed to you: {fmt_money(r['recv_outstanding'])}",
          f"You still owe    : {fmt_money(r['pay_outstanding'])}", ""]

    def section(title, rows, fmt):
        L.append(title)
        L.extend("  " + fmt(x) for x in rows) if rows else L.append("  (none)")
        L.append("")

    pf = lambda p: f"{p['paid_date']}  {p['party']:<28} {fmt_money(p['amount_cents']):>12}  {p['invoice_number']}"
    section("PAID TO YOU THIS PERIOD", r["money_in"], pf)
    section("YOU PAID THIS PERIOD", r["money_out"], pf)
    inv = lambda i: (f"{i['party']:<28} {fmt_money(i['remaining_cents']):>12} left of {fmt_money(i['amount_cents'])}"
                     f"  due {i['due_date']}" + (f"  ({i['days_overdue']}d late)" if i["days_overdue"] else ""))
    section("OVERDUE - CLIENTS OWE YOU", r["recv_overdue"], inv)
    section("NOT YET DUE - CLIENTS", r["recv_upcoming"], inv)
    section("OVERDUE - YOU OWE", r["pay_overdue"], inv)
    section("YOU OWE - DUE WITHIN 14 DAYS", r["pay_soon"], inv)
    L.append(f"Matches waiting for your review: {r['needs_review']}")
    section("UNMATCHED BANK ACTIVITY THIS PERIOD", r["unmatched"],
            lambda t: f"{t['tx_date']}  {fmt_money(t['amount_cents']):>12}  {t['description'][:50]}")
    return "\n".join(L)


def render_html(r: dict) -> str:
    """Standalone HTML (used for email + saved reports)."""
    e, m = escape, fmt_money

    def table(title, rows, cols):
        if not rows:
            return f"<h3>{e(title)}</h3><p style='color:#666'>None</p>"
        head = "".join(f"<th style='text-align:left;padding:4px 10px'>{e(c)}</th>" for c, _ in cols)
        body = "".join("<tr>" + "".join(f"<td style='padding:4px 10px'>{e(str(f(x)))}</td>" for _, f in cols)
                       + "</tr>" for x in rows)
        return f"<h3>{e(title)}</h3><table style='border-collapse:collapse'><tr>{head}</tr>{body}</table>"

    pc = [("Date", lambda p: p["paid_date"]), ("Who", lambda p: p["party"]),
          ("Amount", lambda p: m(p["amount_cents"])), ("Invoice", lambda p: p["invoice_number"])]
    ic = [("Who", lambda i: i["party"]), ("Left", lambda i: m(i["remaining_cents"])),
          ("Total", lambda i: m(i["amount_cents"])), ("Due", lambda i: i["due_date"]),
          ("Late", lambda i: f"{i['days_overdue']}d" if i["days_overdue"] else "")]
    return (
        f"<h2>Payment update: {e(r['start'])} to {e(r['end'])}</h2>"
        f"<p><b>In:</b> {m(r['total_in'])} &nbsp; <b>Out:</b> {m(r['total_out'])} &nbsp; "
        f"<b>Owed to you:</b> {m(r['recv_outstanding'])} &nbsp; <b>You owe:</b> {m(r['pay_outstanding'])}</p>"
        + table("Paid to you this period", r["money_in"], pc)
        + table("You paid this period", r["money_out"], pc)
        + table("Overdue: clients owe you", r["recv_overdue"], ic)
        + table("Not yet due: clients", r["recv_upcoming"], ic)
        + table("Overdue: you owe", r["pay_overdue"], ic)
        + table("You owe: due within 14 days", r["pay_soon"], ic)
        + f"<p>Matches waiting for review: <b>{r['needs_review']}</b></p>"
        + table("Unmatched bank activity", r["unmatched"],
                [("Date", lambda t: t["tx_date"]), ("Amount", lambda t: m(t["amount_cents"])),
                 ("Description", lambda t: t["description"][:60])]))
