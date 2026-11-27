"""Money (integer cents) and date helpers shared across the app."""
import re
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation

_MONTHS = "%B %d, %Y|%b %d, %Y|%B %d %Y|%b %d %Y|%d %B %Y|%d %b %Y"
_DATE_FORMATS = ["%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y", "%m-%d-%Y"] + _MONTHS.split("|")


def parse_money(value) -> int:
    """'$1,234.50' / '(12.00)' / '-5' -> cents. Raises ValueError on junk."""
    s = str(value).strip().replace("$", "").replace(",", "").replace(" ", "")
    neg = s.startswith("(") and s.endswith(")")
    s = s.strip("()")
    try:
        cents = int((Decimal(s) * 100).quantize(Decimal("1")))
    except (InvalidOperation, ValueError):
        raise ValueError(f"Not a valid amount: {value!r}")
    return -cents if neg else cents


def fmt_money(cents) -> str:
    cents = int(cents or 0)
    sign = "-" if cents < 0 else ""
    return f"{sign}${abs(cents) / 100:,.2f}"


def parse_date(value):
    """Return ISO 'YYYY-MM-DD' or None."""
    s = str(value or "").strip().replace(",", ", ").replace("  ", " ")
    s = re.sub(r"(\d)(st|nd|rd|th)\b", r"\1", s)
    for variant in (s, s.replace(", ", " "), s.replace(", ", ",")):
        for fmt in _DATE_FORMATS:
            try:
                return datetime.strptime(variant.strip(), fmt).date().isoformat()
            except ValueError:
                continue
    return None


def today() -> date:
    return date.today()


def add_days(iso: str, days: int) -> str:
    return (date.fromisoformat(iso) + timedelta(days=days)).isoformat()
