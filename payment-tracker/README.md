# Payment Tracker

Track what clients owe you **and** what you owe, match both against your Chase business
account, and get an update every 2 weeks.

## Run it (5 minutes)

**Easiest:** double-click `start_tracker.bat` (Windows) or `start_tracker.command` (Mac; if it won't open,
right-click → Open, or run `bash start_tracker.command` in Terminal). It installs what's needed, starts the app and opens your browser.

Or by hand:

```bash
cd payment-tracker
pip install -r requirements.txt
python -m tracker.app          # open http://127.0.0.1:5000
```

1. **Add invoice** – type it in, or upload a PDF / paste its text and click *Read it & fill in the fields*
   (text PDFs only; images are stored but not read). Always check the fields before saving.
   Use *"I owe someone"* for bills you have to pay.
2. **Bank activity** – import your Chase CSV (Accounts → Download account activity → CSV).
   Deposits are matched to client invoices, withdrawals to bills.
3. **Review** – uncertain matches (partial payment, amount-only, unclear name) wait for your OK and
   do **not** count as paid until confirmed.
4. **Names** – if a client appears on your statement as something else ("ACME PMT"), add that alias.

Try it with `sample_data/chase_sample.csv` and `sample_data/sample_invoice.txt`.

## Automatic every 2 weeks

`run_check.py` syncs the bank feed, matches payments, and writes/emails a report **only when 14 days have
passed since the last one**, so schedule it daily:

```cron
0 7 * * *  cd /path/to/payment-tracker && /usr/bin/python3 run_check.py --provider plaid
```

Must run on an always-on machine (home server, small VPS) - the SQLite DB lives in `data/`.
Reports are saved in the app (Reports page), in `reports/`, and emailed if you set:
`REPORT_TO`, `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.

### Fully automatic bank feed (Plaid, read-only)
1. Create a Plaid account, get `client_id` + `secret`. Start in **sandbox**.
2. Run Plaid Link once (Plaid's Quickstart app does this) to connect Chase and get an `access_token`.
   Chase uses OAuth, so production use requires Plaid's production/OAuth approval - check their current process.
3. Set env vars (never commit them): `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ACCESS_TOKEN`,
   `PLAID_ENV` (`sandbox` or `production`), optional `PLAID_ACCOUNT_ID`.
4. `python run_check.py --provider plaid --force`

The Plaid provider is covered by a mocked unit test only; **test it in sandbox before trusting it**.
Until then, drop CSVs into `inbox/` and run `python run_check.py` (default provider), or use the upload page.

## Security
- Bank access is read-only; the app never stores bank passwords.
- Binds to `127.0.0.1` by default. To expose it, set `APP_PASSWORD` (HTTP basic auth) **and** put it behind HTTPS.
- `data/`, `uploads/`, `reports/`, `inbox/`, `.env` are gitignored. Don't commit real financial data.

## How matching works
A deposit matches an invoice when the amount equals the balance and/or the bank description contains the
client's name/alias. Confidence ≥ 0.8 → confirmed automatically; lower → Review queue. A deposit that
covers several invoices pays the oldest first; partial and over-payments go to review.
Settings: `MATCH_AUTO_THRESHOLD`, `MATCH_TOLERANCE_CENTS`, `REPORT_EVERY_DAYS`.

## Tests
`python -m pytest -q tests`
