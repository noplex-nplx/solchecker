# API / Docs QA Audit — Sample Report

**Target:** JSONPlaceholder (`https://jsonplaceholder.typicode.com`) — public,
read-only demo API, chosen so every command below is safe to re-run.
**Date:** 2026-12-21 · **Method:** docs claims vs. live behaviour, `curl` only,
no auth, no writes, 4 requests total.
**Honesty note:** JSONPlaceholder is a *fake* API by design; findings below are
graded as docs/contract observations, not "bugs" in a production system. The
point of this sample is the report format you receive for your API.

## Summary
| ID | Finding | Severity | Type |
|---|---|---|---|
| QA-01 | Invalid filter value returns `200 []`, indistinguishable from "no results" | Low | Contract/docs |
| QA-02 | 404 body is `{}` — no error code, message, or docs link | Low | Error format |
| QA-03 | Docs example works exactly as documented (positive control) | — | Pass |

Severity scale: Critical = data loss/security · High = broken core flow ·
Medium = wrong data/status on a documented path · Low = ambiguity/UX of errors.

---

## QA-01 — Invalid query value silently returns empty success
- **Docs/expected:** Filtering is documented (`/posts?userId=1`); a non-numeric
  `userId` should ideally return `400` with a validation message, or the docs
  should state that invalid filters return `[]`.
- **Actual:** `200 OK` with `[]` — identical to a valid filter with no matches.
  A client bug (wrong type) is indistinguishable from empty data.
- **Reproduce:**
  ```bash
  curl -sS -i "https://jsonplaceholder.typicode.com/posts?userId=abc"
  # HTTP/1.1 200 OK   Content-Type: application/json; charset=utf-8
  # []
  ```
- **Impact:** Silent data-absence bugs in integrators; wasted debugging time.
- **Suggested fix:** Validate known filter types → `400 {"error":{"code":"invalid_filter","param":"userId"}}`, or document the `[]` behaviour explicitly.
- **Retest:** Same command returns 400 (or docs updated); `?userId=1` still returns 10 posts; `?userId=99999` returns `200 []`.

## QA-02 — 404 response carries no machine-readable error
- **Expected:** Error body with at least `code`/`message` so clients can branch
  without parsing status alone.
- **Actual:** `404 Not Found`, body `{}` (2 bytes).
- **Reproduce:**
  ```bash
  curl -sS -i https://jsonplaceholder.typicode.com/posts/99999
  # HTTP/1.1 404 Not Found   Content-Length: 2
  # {}
  ```
- **Impact:** Clients must hard-code meaning per endpoint; inconsistent if other endpoints return richer errors.
- **Suggested fix:** One error envelope everywhere, e.g. `{"error":{"code":"not_found","message":"post 99999 does not exist"}}`, documented in one place.
- **Retest:** Unknown ID on 2–3 resources returns same envelope shape; known ID unaffected.

## QA-03 — Positive control: documented read path verified
```bash
curl -sS https://jsonplaceholder.typicode.com/posts/1
# {"userId":1,"id":1,"title":"sunt aut facere repellat provident occaecati
#  excepturi optio reprehenderit","body":"quia et suscipit\n..."}
```
Status, content type, and field names/types match the docs. Included so the
report distinguishes "checked and passed" from "not checked".

## Coverage & limits
- Checked: 1 documented read, 1 filter, 1 invalid filter, 1 unknown ID.
- Not checked (out of scope for a read-only sample): writes, auth, rate limits,
  pagination edges, concurrency. A paid audit agrees this list with you first.
- Evidence captured 2026-12-21 ~09:06 UTC; headers trimmed above, full
  `-i` output available on request. No credentials used, nothing mutated.

## Curl evidence template (used for every finding in a paid audit)
```bash
# ID / title / severity:
# Docs claim (URL + quoted line):
# Expected:
curl -sS -i "<exact URL>"            # add -H "Authorization: Bearer $TOKEN" if needed; never paste real secrets in reports
# Actual status + trimmed body:
# Impact / suggested fix / retest steps:
```

*Sample of the $8/24h PromotedBy A2A API/docs QA audit. Paid version: your API
+ docs, agreed endpoint list, read-only by default, every issue reproducible
with one command, passes listed alongside failures.*
