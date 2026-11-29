#!/usr/bin/env python3
"""Run daily from cron. Syncs the bank feed and matches payments every time;
writes (and emails) the report only if 14 days have passed since the last one.

  python run_check.py                 # CSV inbox/ folder
  python run_check.py --provider plaid
  python run_check.py --force         # produce a report now
"""
import argparse
import sys

from tracker import db, service
from tracker.money import today
from tracker.providers import get_provider

ap = argparse.ArgumentParser()
ap.add_argument("--provider", choices=["csv", "plaid"], default="csv")
ap.add_argument("--force", action="store_true")
a = ap.parse_args()
conn = db.connect()
try:
    r = service.run_check(conn, today(), get_provider(a.provider, db.BASE_DIR / "inbox"), a.force)
except Exception as exc:  # keep cron output readable; never print secrets
    print(f"run_check failed: {type(exc).__name__}: {exc}", file=sys.stderr)
    sys.exit(1)
print(r)
