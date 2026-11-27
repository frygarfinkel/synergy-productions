"""Bank feeds. All providers are READ-ONLY and return the same shape.

CsvFolderProvider  - drop Chase CSV exports into inbox/ (works today, no bank login)
PlaidProvider      - automatic pull via Plaid /transactions/sync (needs your Plaid keys)
"""
import json
import os
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

from .importers import RawTx, parse_bank_csv


@dataclass
class FetchResult:
    txs: list = field(default_factory=list)
    removed_ids: list = field(default_factory=list)
    next_state: str = ""              # e.g. Plaid cursor, saved only after a successful import
    on_success: object = None         # optional callback after the DB commit


class CsvFolderProvider:
    name = "csv"

    def __init__(self, inbox):
        self.inbox = Path(inbox)

    def fetch(self, state=None) -> FetchResult:
        res, done = FetchResult(), []
        if self.inbox.is_dir():
            for f in sorted(self.inbox.glob("*.csv")):
                res.txs += parse_bank_csv(f.read_text(errors="ignore"))
                done.append(f)

        def archive():
            target = self.inbox / "processed"
            target.mkdir(exist_ok=True)
            for f in done:
                f.rename(target / f.name)
        res.on_success = archive
        return res


class PlaidProvider:
    """Read-only. Env: PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ACCESS_TOKEN, PLAID_ENV (sandbox|production),
    optional PLAID_ACCOUNT_ID to restrict to one account. Get the access token once through Plaid Link
    (see README). NOTE: written against Plaid's documented API; verify in sandbox before relying on it."""
    name = "plaid"

    def __init__(self, post=None):
        self.client_id = os.environ["PLAID_CLIENT_ID"]
        self.secret = os.environ["PLAID_SECRET"]
        self.access_token = os.environ["PLAID_ACCESS_TOKEN"]
        env = os.environ.get("PLAID_ENV", "sandbox")
        self.base = f"https://{env}.plaid.com"
        self.account_id = os.environ.get("PLAID_ACCOUNT_ID")
        self._post = post or self._http_post

    def _http_post(self, path, body):
        req = urllib.request.Request(self.base + path, json.dumps(body).encode(),
                                     {"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)

    def fetch(self, state=None) -> FetchResult:
        cursor, res = state or "", FetchResult()
        while True:
            body = {"client_id": self.client_id, "secret": self.secret,
                    "access_token": self.access_token, "count": 250}
            if cursor:
                body["cursor"] = cursor
            data = self._post("/transactions/sync", body)
            for t in data.get("added", []) + data.get("modified", []):
                if t.get("pending") or (self.account_id and t.get("account_id") != self.account_id):
                    continue  # pending ones arrive again, with a new id, once posted
                # Plaid: positive = money leaving the account. We store positive = money in.
                cents = -int(round(float(t["amount"]) * 100))
                res.txs.append(RawTx(t["date"], t.get("name") or t.get("merchant_name") or "", cents,
                                     "plaid:" + t["transaction_id"]))
            res.removed_ids += ["plaid:" + r["transaction_id"] for r in data.get("removed", [])]
            cursor = data["next_cursor"]
            if not data.get("has_more"):
                break
        res.next_state = cursor
        return res


def get_provider(name, inbox):
    if name == "plaid":
        return PlaidProvider()
    return CsvFolderProvider(inbox)
