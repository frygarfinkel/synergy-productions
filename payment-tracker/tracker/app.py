import hmac
import os
import uuid
from urllib.parse import urlparse

from flask import (Flask, abort, flash, g, redirect, render_template, request,
                   send_from_directory, url_for, Response)

from . import db, importers, ledger, matching, service
from .money import fmt_money, parse_date, parse_money, today

ALLOWED = {".pdf", ".png", ".jpg", ".jpeg", ".txt"}


def create_app(db_path=None, upload_dir=None):
    app = Flask(__name__)
    app.secret_key = os.environ.get("SECRET_KEY") or os.urandom(24)
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
    app.config["DB_PATH"] = db_path
    uploads = upload_dir or db.BASE_DIR / "uploads"
    uploads.mkdir(parents=True, exist_ok=True)
    app.jinja_env.filters["money"] = fmt_money

    @app.before_request
    def guard():
        pw = os.environ.get("APP_PASSWORD")
        if pw:
            a = request.authorization
            if not (a and hmac.compare_digest(a.password or "", pw)):
                return Response("Login required", 401, {"WWW-Authenticate": 'Basic realm="Payment tracker"'})
        if request.method == "POST":  # basic CSRF guard: same-origin only
            origin = request.headers.get("Origin") or request.headers.get("Referer")
            if origin and urlparse(origin).netloc != request.host:
                abort(403)
        g.conn = db.connect(app.config["DB_PATH"])

    @app.teardown_request
    def close(_):
        c = g.pop("conn", None)
        if c:
            c.close()

    def pending_count():
        return g.conn.execute("SELECT COUNT(*) FROM payments WHERE status='pending'").fetchone()[0]

    @app.context_processor
    def inject():
        return {"pending_count": pending_count() if "conn" in g else 0}

    def save_upload(f):
        ext = os.path.splitext(f.filename or "")[1].lower()
        if ext not in ALLOWED:
            raise ValueError("Upload a PDF, PNG, JPG or TXT file.")
        name = uuid.uuid4().hex + ext
        f.save(uploads / name)
        return name

    # ---------------------------------------------------------------- dashboard
    @app.route("/")
    def dashboard():
        t = today()
        recv = [i for i in ledger.invoices_with_status(g.conn, t, "receivable") if i["remaining_cents"] > 0]
        pay = [i for i in ledger.invoices_with_status(g.conn, t, "payable") if i["remaining_cents"] > 0]
        return render_template(
            "dashboard.html", recv=recv, pay=pay,
            owed_to_me=sum(i["remaining_cents"] for i in recv),
            i_owe=sum(i["remaining_cents"] for i in pay),
            recv_overdue=[i for i in recv if i["status"] == "overdue"],
            pay_soon=[i for i in pay if i["status"] == "overdue" or i["days_until_due"] <= 14],
            last_report=db.get_meta(g.conn, "last_report_at"))

    @app.post("/run-check")
    def run_check():
        r = service.run_check(g.conn, today(), force=True)
        c, p = r["matched"]
        flash(f"Check complete: {c} payment(s) matched automatically, {p} need your review. Report created.")
        return redirect(url_for("report_view", rid=r["report_id"]))

    # ---------------------------------------------------------------- invoices
    @app.route("/invoices")
    def invoices():
        direction = request.args.get("direction") or None
        rows = ledger.invoices_with_status(g.conn, today(), direction)
        status = request.args.get("status")
        if status == "open":
            rows = [r for r in rows if r["status"] != "paid"]
        elif status:
            rows = [r for r in rows if r["status"] == status]
        return render_template("invoices.html", rows=rows, direction=direction, status=status)

    @app.route("/invoices/new", methods=["GET", "POST"])
    def invoice_new():
        form = {k: request.values.get(k, "") for k in
                ("direction", "party", "invoice_number", "amount", "issue_date", "due_date", "notes", "file_name", "paste")}
        form["direction"] = form["direction"] or "receivable"
        if request.method == "POST":
            f = request.files.get("file")
            try:
                if f and f.filename:
                    form["file_name"] = save_upload(f)
            except ValueError as e:
                flash(str(e))
                return render_template("invoice_form.html", f=form)
            if request.form.get("action") == "extract":
                text = form["paste"]
                if not text and form["file_name"]:
                    text = importers.extract_text(uploads / form["file_name"])
                if not text.strip():
                    flash("Couldn't read any text from that (scanned images aren't read). Fill the fields in by hand.")
                else:
                    guess = importers.parse_invoice_text(text, form["direction"])
                    for k, v in guess.items():
                        if v and not form[k]:
                            form[k] = v
                    flash("Filled in what I could find. Please check every field before saving.")
                return render_template("invoice_form.html", f=form)
            try:
                if form["direction"] not in ("receivable", "payable"):
                    raise ValueError("Pick receivable or payable.")
                if not form["party"].strip():
                    raise ValueError("Name is required.")
                cents = parse_money(form["amount"])
                if cents <= 0:
                    raise ValueError("Amount must be positive.")
                due = parse_date(form["due_date"])
                issue = parse_date(form["issue_date"]) or today().isoformat()
                if not due:
                    raise ValueError("Enter a valid due date (e.g. 2026-12-15).")
            except ValueError as e:
                flash(str(e))
                return render_template("invoice_form.html", f=form)
            ledger.ensure_party(g.conn, form["party"])
            cur = g.conn.execute(
                "INSERT INTO invoices(direction,party,invoice_number,amount_cents,issue_date,due_date,notes,file_name)"
                " VALUES(?,?,?,?,?,?,?,?)",
                (form["direction"], form["party"].strip(), form["invoice_number"].strip(), cents, issue, due,
                 form["notes"], form["file_name"] or None))
            g.conn.commit()
            c, p = matching.run_matching(g.conn, today())
            flash("Invoice saved." + (f" Matched {c} existing bank payment(s) automatically." if c else ""))
            return redirect(url_for("invoice_view", iid=cur.lastrowid))
        return render_template("invoice_form.html", f=form)

    @app.route("/invoices/<int:iid>")
    def invoice_view(iid):
        inv = next((i for i in ledger.invoices_with_status(g.conn, today()) if i["id"] == iid), None)
        if not inv:
            abort(404)
        pays = g.conn.execute("""SELECT p.*, t.description FROM payments p
              LEFT JOIN transactions t ON t.id=p.transaction_id WHERE p.invoice_id=? ORDER BY p.paid_date""",
                              (iid,)).fetchall()
        return render_template("invoice.html", inv=inv, pays=pays)

    @app.post("/invoices/<int:iid>/payment")
    def manual_payment(iid):
        try:
            cents = parse_money(request.form["amount"])
            d = parse_date(request.form["date"]) or today().isoformat()
            if cents <= 0:
                raise ValueError("Amount must be positive.")
            g.conn.execute("INSERT INTO payments(invoice_id,transaction_id,amount_cents,paid_date,confidence,status)"
                           " VALUES(?,NULL,?,?,1.0,'confirmed')", (iid, cents, d))
            g.conn.commit()
            flash("Payment recorded.")
        except ValueError as e:
            flash(str(e))
        return redirect(url_for("invoice_view", iid=iid))

    @app.post("/invoices/<int:iid>/delete")
    def invoice_delete(iid):
        g.conn.execute("DELETE FROM invoices WHERE id=?", (iid,))
        g.conn.commit()
        flash("Invoice deleted.")
        return redirect(url_for("invoices"))

    @app.route("/files/<name>")
    def invoice_file(name):
        return send_from_directory(uploads, name)

    # ---------------------------------------------------------------- transactions
    @app.route("/transactions", methods=["GET", "POST"])
    def transactions():
        if request.method == "POST":
            f = request.files.get("csv")
            if not f or not f.filename:
                flash("Choose a CSV file first.")
            else:
                try:
                    txs = importers.parse_bank_csv(f.read().decode("utf-8-sig", errors="ignore"))
                    added, skipped = importers.import_transactions(g.conn, txs)
                    c, p = matching.run_matching(g.conn, today())
                    flash(f"Imported {added} new transaction(s) ({skipped} already known). "
                          f"{c} matched automatically, {p} need review.")
                except ValueError as e:
                    flash(str(e))
            return redirect(url_for("transactions"))
        rows = g.conn.execute("""
          SELECT t.*, ABS(t.amount_cents) - COALESCE((SELECT SUM(amount_cents) FROM payments
             WHERE transaction_id=t.id AND status IN ('confirmed','pending')),0) AS unallocated
          FROM transactions t ORDER BY tx_date DESC, id DESC LIMIT 300""").fetchall()
        open_inv = [i for i in ledger.invoices_with_status(g.conn, today()) if i["remaining_cents"] > 0]
        return render_template("transactions.html", rows=rows, open_inv=open_inv)

    @app.post("/transactions/<int:tid>/assign")
    def tx_assign(tid):
        iid = request.form.get("invoice_id", type=int)
        inv = next((i for i in ledger.invoices_with_status(g.conn, today()) if i["id"] == iid), None)
        tx = g.conn.execute("SELECT * FROM transactions WHERE id=?", (tid,)).fetchone()
        if not (inv and tx):
            abort(404)
        cents = min(ledger.tx_remaining(g.conn, tid), inv["remaining_cents"])
        if cents > 0:
            g.conn.execute(
                "INSERT INTO payments(invoice_id,transaction_id,amount_cents,paid_date,confidence,status)"
                " VALUES(?,?,?,?,1.0,'confirmed') ON CONFLICT(invoice_id,transaction_id) DO UPDATE SET "
                "status='confirmed', amount_cents=excluded.amount_cents", (iid, tid, cents, tx["tx_date"]))
            g.conn.commit()
            flash(f"Assigned {fmt_money(cents)} to {inv['party']}.")
        return redirect(url_for("transactions"))

    @app.post("/transactions/<int:tid>/ignore")
    def tx_ignore(tid):
        g.conn.execute("UPDATE transactions SET ignored = 1 - ignored WHERE id=?", (tid,))
        g.conn.commit()
        return redirect(url_for("transactions"))

    # ---------------------------------------------------------------- review queue
    @app.route("/review")
    def review():
        rows = g.conn.execute("""
          SELECT p.*, i.party, i.invoice_number, i.direction, i.amount_cents AS inv_total, t.description
          FROM payments p JOIN invoices i ON i.id=p.invoice_id
          LEFT JOIN transactions t ON t.id=p.transaction_id
          WHERE p.status='pending' ORDER BY p.paid_date""").fetchall()
        return render_template("review.html", rows=rows)

    @app.post("/review/<int:pid>/<action>")
    def review_action(pid, action):
        if action not in ("confirm", "reject"):
            abort(404)
        g.conn.execute("UPDATE payments SET status=? WHERE id=? AND status='pending'",
                       ("confirmed" if action == "confirm" else "rejected", pid))
        g.conn.commit()
        return redirect(url_for("review"))

    # ---------------------------------------------------------------- reports / parties
    @app.route("/reports")
    def reports():
        rows = g.conn.execute("SELECT id, created_at, period_start, period_end FROM reports ORDER BY id DESC").fetchall()
        return render_template("reports.html", rows=rows)

    @app.route("/reports/<int:rid>")
    def report_view(rid):
        row = g.conn.execute("SELECT * FROM reports WHERE id=?", (rid,)).fetchone()
        if not row:
            abort(404)
        return render_template("report.html", r=row)

    @app.route("/parties", methods=["GET", "POST"])
    def parties():
        if request.method == "POST":
            g.conn.execute("UPDATE parties SET aliases=? WHERE id=?",
                           (request.form.get("aliases", "").strip(), request.form.get("id", type=int)))
            g.conn.commit()
            matching.run_matching(g.conn, today())
            flash("Saved. Re-checked matches with the new names.")
            return redirect(url_for("parties"))
        return render_template("parties.html", rows=g.conn.execute("SELECT * FROM parties ORDER BY name").fetchall())

    return app


app = create_app()

if __name__ == "__main__":
    # Local only by default. If you expose it, set APP_PASSWORD and use HTTPS.
    app.run(host=os.environ.get("HOST", "127.0.0.1"), port=int(os.environ.get("PORT", "5000")))
