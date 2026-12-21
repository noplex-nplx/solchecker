# Data Cleanup Demo — Change Log

**Input:** `messy-input.csv` (18 rows, synthetic Indonesian e-commerce orders —
no real customer data) · **Run:** 2026-12-21, see `run-output.txt`
**Result:** 9 cleaned rows (`cleaned-output.csv`) + 9 rejected rows
(`rejects.csv`, each with source line + reason) + `report.json`.
Reproduce: `python3 validate_and_clean.py messy-input.csv`

## What was fixed automatically (cleaned rows only)
| Fix | Count | Example |
|---|---|---|
| Phone normalized to +62 E.164-style | 9 | `0812-3456-7890` → `+6281234567890` |
| Amount parsed to integer IDR | 6 | `Rp1.250.000` → `1250000` |
| Status lowercased to allowed set | 4 | `PAID` → `paid` |
| Date normalized to ISO | 4 | `01/12/2026`, `2026/12/02`, `03-12-2026` → `2026-12-01` etc. |
| Name/city trimmed + title-cased | 2 | ` jakarta ` → `Jakarta` |
| Email lowercased | 1 | `BUDI.SANTOSO@Gmail.com` → `budi.santoso@gmail.com` |

## What was rejected, never silently dropped or guessed
| Reason | Rows | Example |
|---|---|---|
| Invalid/missing email | 2 | `dewi.lestari@gmail` (no TLD), empty email |
| Invalid total (≤ 0) | 2 | `-45000`, `0` |
| Duplicate order_id | 1 | second `ORD-002` (first kept) |
| Invalid phone | 1 | `phone?` |
| Invalid date | 1 | `2026-13-01` (month 13) |
| Unknown status | 1 | `unknown_status` |
| Missing required name | 1 | empty `customer_name` |

## Assumptions stated, not hidden
- Ambiguous `DD/MM/YYYY` read day-first (Indonesian convention); tell me if your
  source is US-format and the rule flips in one line.
- Zero/negative totals are treated as errors, not free orders — changeable rule.
- Duplicate = same `order_id`; first occurrence wins.

## Paid version ($8/24h, ≤5,000 rows)
Your CSV/JSON, your schema rules, same deliverables: cleaned file + rejects
with reasons + runnable validation script (stdlib Python, no installs) +
this change log. JSON input/output supported on request.
