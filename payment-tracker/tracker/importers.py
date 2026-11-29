"""Bank CSV parsing and invoice text/PDF extraction."""
import csv
import hashlib
import io
import re
from dataclasses import dataclass
from pathlib import Path

from .money import add_days, parse_date, parse_money


@dataclass
class RawTx:
    date: str
    description: str
    amount_cents: int  # positive = money in
    external_id: str


def _find(headers, *candidates):
    low = {h.strip().lower(): h for h in headers if h}
    for c in candidates:
        if c in low:
            return low[c]
    return None


def parse_bank_csv(text: str):
    """Parse a Chase-style CSV (also generic date/description/amount or debit/credit files)."""
    text = text.lstrip("﻿")
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise ValueError("The CSV file is empty.")
    h = reader.fieldnames
    c_date = _find(h, "posting date", "post date", "date", "transaction date")
    c_desc = _find(h, "description", "memo", "details", "name")
    c_amt = _find(h, "amount")
    c_debit, c_credit = _find(h, "debit"), _find(h, "credit")
    if "details" in {x.strip().lower() for x in h} and _find(h, "description"):
        c_desc = _find(h, "description")  # Chase: 'Details' is DEBIT/CREDIT, not the memo
    if not (c_date and c_desc and (c_amt or c_debit or c_credit)):
        raise ValueError("Couldn't find date / description / amount columns. Found: " + ", ".join(h))
    out, seen = [], {}
    for row in reader:
        d = parse_date(row.get(c_date))
        if not d:
            continue
        desc = " ".join((row.get(c_desc) or "").split())
        try:
            if c_amt and (row.get(c_amt) or "").strip():
                amt = parse_money(row[c_amt])
            else:
                cr = parse_money(row[c_credit]) if c_credit and (row.get(c_credit) or "").strip() else 0
                db = parse_money(row[c_debit]) if c_debit and (row.get(c_debit) or "").strip() else 0
                amt = abs(cr) - abs(db)
        except ValueError:
            continue
        if amt == 0:
            continue
        key = f"{d}|{desc}|{amt}"
        seen[key] = seen.get(key, 0) + 1  # identical rows in one file are distinct; re-import dedupes
        ext = hashlib.sha1(f"{key}|{seen[key]}".encode()).hexdigest()
        out.append(RawTx(d, desc, amt, "csv:" + ext))
    return out


def import_transactions(conn, txs, source="csv"):
    added = skipped = 0
    for t in txs:
        cur = conn.execute(
            "INSERT OR IGNORE INTO transactions(external_id,tx_date,description,amount_cents,source)"
            " VALUES(?,?,?,?,?)", (t.external_id, t.date, t.description, t.amount_cents, source))
        added += cur.rowcount
        skipped += 1 - cur.rowcount
    conn.commit()
    return added, skipped


# ---------------------------------------------------------------- invoices

def extract_text(path) -> str:
    p = Path(path)
    ext = p.suffix.lower()
    if ext == ".pdf":
        from pypdf import PdfReader
        try:
            return "\n".join((pg.extract_text() or "") for pg in PdfReader(str(p)).pages)
        except Exception:
            return ""
    if ext in (".txt", ".csv"):
        return p.read_text(errors="ignore")
    return ""  # images: stored, but not read (no OCR)


_AMT = r"\$?\s*([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{2})?|[0-9]+(?:\.[0-9]{2})?)"
_DATE = (r"([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}[/-][0-9]{1,2}[/-][0-9]{2,4}"
         r"|[A-Za-z]{3,9}\.? [0-9]{1,2}(?:st|nd|rd|th)?,? [0-9]{4}|[0-9]{1,2} [A-Za-z]{3,9} [0-9]{4})")


def _value_after(lines, label_re):
    for i, line in enumerate(lines):
        m = re.search(label_re + r"\s*[:\-]?\s*(.*)$", line, re.I)
        if m:
            val = m.group(m.lastindex).strip()
            if val:
                return val
            for nxt in lines[i + 1:i + 3]:
                if nxt.strip():
                    return nxt.strip()
    return ""


def parse_invoice_text(text: str, direction: str = "receivable") -> dict:
    """Best-effort guess of party / number / amount / dates. The user reviews before saving."""
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    res = {"party": "", "invoice_number": "", "amount": "", "issue_date": "", "due_date": ""}

    m = re.search(r"invoice\s*(?:#|no\.?|number)\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9-]*)", text, re.I)
    if m:
        res["invoice_number"] = m.group(1)

    amt = None
    for m in re.finditer(r"(amount due|balance due|total due|grand total|total)\b[^0-9$\n]{0,25}" + _AMT, text, re.I):
        amt = m.group(2)  # last labelled total wins (usually the bottom line)
    if amt is None:
        found = re.findall(r"\$\s*" + _AMT[len(r"\$?\s*"):], text)
        amt = max(found, key=lambda a: float(a.replace(",", ""))) if found else None
    if amt:
        res["amount"] = amt.replace(",", "")

    m = re.search(r"due(?:\s*date)?\s*[:\-]?\s*" + _DATE, text, re.I)
    if m:
        res["due_date"] = parse_date(m.group(1)) or ""
    m = re.search(r"(?:invoice\s*date|date\s*issued|issued|date)\s*[:\-]?\s*" + _DATE, text, re.I)
    if m:
        res["issue_date"] = parse_date(m.group(1)) or ""
    if not res["due_date"] and res["issue_date"]:
        m = re.search(r"net\s*(\d{1,3})", text, re.I)
        if m:
            res["due_date"] = add_days(res["issue_date"], int(m.group(1)))

    label = r"(bill(?:ed)?\s*to|client|customer)" if direction == "receivable" else r"(from|vendor|supplier|remit\s*to)"
    res["party"] = _value_after(lines, r"^\W*" + label)[:80]
    return res
