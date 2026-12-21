#!/usr/bin/env python3
"""Clean + validate an orders CSV. Stdlib only, Python 3.10+.

Usage:
    python3 validate_and_clean.py messy-input.csv \
        --out cleaned-output.csv --rejects rejects.csv --report report.json

Rules (each fix/reject is counted in the report — nothing is silently changed):
  * trim whitespace; title-case name/city; lowercase email
  * phone -> E.164-ish +62... (ID numbers); unparseable phone -> reject
  * dates accepted: YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY, DD-MM-YYYY -> ISO out
  * total_idr: strip 'Rp', thousand dots, spaces -> int; must be > 0
  * status -> {paid, shipped, pending, cancelled, delivered, refunded}
  * email must match a conservative regex; name/order_id required
  * duplicate order_id: first occurrence kept, later ones rejected as duplicates
Rows that fail validation go to --rejects with a `reject_reason` column,
never dropped silently. Exit code 0 = ran OK (rejects are data, not failure).
"""
import argparse, csv, json, re, sys
from collections import Counter
from datetime import datetime

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")
STATUSES = {"paid", "shipped", "pending", "cancelled", "delivered", "refunded"}
DATE_FORMATS = ("%Y-%m-%d", "%Y/%m/%d", "%d/%m/%Y", "%d-%m-%Y")
FIELDS = ["order_id", "customer_name", "email", "phone", "city",
          "order_date", "total_idr", "status"]


def clean_phone(raw):
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("62"):
        digits = digits[2:]
    elif digits.startswith("0"):
        digits = digits[1:]
    if not (9 <= len(digits) <= 13) or not digits.startswith("8"):
        return None
    return "+62" + digits


def clean_date(raw):
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime((raw or "").strip(), fmt).date().isoformat()
        except ValueError:
            continue
    return None


def clean_amount(raw):
    s = re.sub(r"(?i)rp|\s", "", raw or "").replace(".", "").replace(",", "")
    return int(s) if s.lstrip("-").isdigit() else None


def process(rows):
    cleaned, rejects, fixes = [], [], Counter()
    seen_ids = set()
    for i, row in enumerate(rows, start=2):  # line 1 = header
        r = {k: (row.get(k) or "").strip() for k in FIELDS}
        reasons, row_fixes = [], []
        if r["order_id"] in seen_ids:
            reasons.append("duplicate order_id")
        seen_ids.add(r["order_id"])
        if not r["order_id"] or not r["customer_name"]:
            reasons.append("missing required order_id/customer_name")
        email = r["email"].lower()
        if email != r["email"]:
            row_fixes.append("email lowercased")
        if not EMAIL_RE.match(email):
            reasons.append(f"invalid email: {r['email']!r}")
        phone = clean_phone(r["phone"])
        if phone is None:
            reasons.append(f"invalid phone: {r['phone']!r}")
        elif phone != r["phone"]:
            row_fixes.append("phone normalized to +62")
        date = clean_date(r["order_date"])
        if date is None:
            reasons.append(f"invalid date: {r['order_date']!r}")
        elif date != r["order_date"]:
            row_fixes.append("date normalized to ISO")
        amount = clean_amount(r["total_idr"])
        if amount is None or amount <= 0:
            reasons.append(f"invalid total_idr: {r['total_idr']!r}")
        elif str(amount) != r["total_idr"]:
            row_fixes.append("amount parsed to integer IDR")
        status = r["status"].lower()
        if status not in STATUSES:
            reasons.append(f"unknown status: {r['status']!r}")
        elif status != r["status"]:
            row_fixes.append("status lowercased")
        name, city = r["customer_name"].title(), r["city"].title()
        if name != r["customer_name"] or city != r["city"]:
            row_fixes.append("name/city title-cased")
        if not reasons:
            fixes.update(row_fixes)
        if reasons:
            rejects.append({**r, "source_line": i,
                            "reject_reason": "; ".join(reasons)})
        else:
            cleaned.append({"order_id": r["order_id"], "customer_name": name,
                            "email": email, "phone": phone, "city": city,
                            "order_date": date, "total_idr": amount,
                            "status": status})
    return cleaned, rejects, fixes


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("input")
    ap.add_argument("--out", default="cleaned-output.csv")
    ap.add_argument("--rejects", default="rejects.csv")
    ap.add_argument("--report", default="report.json")
    a = ap.parse_args()
    with open(a.input, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    cleaned, rejects, fixes = process(rows)
    with open(a.out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS); w.writeheader(); w.writerows(cleaned)
    with open(a.rejects, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS + ["source_line", "reject_reason"])
        w.writeheader(); w.writerows(rejects)
    report = {"input_rows": len(rows), "cleaned_rows": len(cleaned),
              "rejected_rows": len(rejects), "fixes_applied": dict(fixes),
              "reject_reasons": dict(Counter(
                  part.split(":")[0] for r in rejects
                  for part in r["reject_reason"].split("; ")))}
    with open(a.report, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    print(f"\nWrote {a.out} ({len(cleaned)} rows), {a.rejects} "
          f"({len(rejects)} rows), {a.report}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
