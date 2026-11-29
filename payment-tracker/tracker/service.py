"""sync -> match -> (every 14 days) report -> email. Used by run_check.py and the web 'Run check' button."""
import os
import smtplib
from datetime import date
from email.message import EmailMessage
from pathlib import Path

from . import db, matching, report
from .importers import import_transactions
from .money import add_days

REPORT_EVERY_DAYS = int(os.environ.get("REPORT_EVERY_DAYS", "14"))


def sync(conn, provider):
    key = f"state:{provider.name}"
    res = provider.fetch(db.get_meta(conn, key))
    added, skipped = import_transactions(conn, res.txs, provider.name)
    for ext in res.removed_ids:
        conn.execute("DELETE FROM transactions WHERE external_id=?", (ext,))
    if res.next_state:
        db.set_meta(conn, key, res.next_state)
    conn.commit()
    if res.on_success:
        res.on_success()
    return added, skipped


def make_report(conn, today: date):
    last_end = db.get_meta(conn, "last_report_end")
    start = add_days(last_end, 1) if last_end else add_days(today.isoformat(), -REPORT_EVERY_DAYS + 1)
    end = today.isoformat()
    data = report.build_report(conn, start, end, today)
    text, html = report.render_text(data), report.render_html(data)
    cur = conn.execute("INSERT INTO reports(period_start,period_end,text_body,html_body) VALUES(?,?,?,?)",
                       (start, end, text, html))
    db.set_meta(conn, "last_report_end", end)
    db.set_meta(conn, "last_report_at", today.isoformat())
    conn.commit()
    out = Path(os.environ.get("TRACKER_REPORT_DIR") or db.BASE_DIR / "reports")
    out.mkdir(parents=True, exist_ok=True)
    (out / f"report-{end}.txt").write_text(text)
    (out / f"report-{end}.html").write_text(html)
    return cur.lastrowid, text, html


def send_email(subject, text, html):
    to, host = os.environ.get("REPORT_TO"), os.environ.get("SMTP_HOST")
    if not (to and host):
        return False
    msg = EmailMessage()
    msg["Subject"], msg["To"] = subject, to
    msg["From"] = os.environ.get("SMTP_FROM") or os.environ.get("SMTP_USER") or to
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    with smtplib.SMTP(host, int(os.environ.get("SMTP_PORT", "587")), timeout=30) as s:
        s.starttls()
        if os.environ.get("SMTP_USER"):
            s.login(os.environ["SMTP_USER"], os.environ.get("SMTP_PASS", ""))
        s.send_message(msg)
    return True


def run_check(conn, today: date, provider=None, force=False):
    """Returns a dict describing what happened."""
    out = {"synced": None, "matched": None, "report_id": None, "emailed": False}
    if provider:
        out["synced"] = sync(conn, provider)
    out["matched"] = matching.run_matching(conn, today)
    last = db.get_meta(conn, "last_report_at")
    due = force or not last or (today - date.fromisoformat(last)).days >= REPORT_EVERY_DAYS
    if due:
        rid, text, html = make_report(conn, today)
        out["report_id"] = rid
        out["emailed"] = send_email(f"Payment update {today.isoformat()}", text, html)
    return out
