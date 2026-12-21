# Localization QA Sample — App Strings EN → ID

**Scope:** fintech/wallet app UI strings. **QA checks applied:** meaning,
tone (formal-neutral `Anda` vs casual `kamu` — one choice, applied
consistently), placeholders `{name}`/`%d` preserved, plural handling,
length expansion (ID typically +10–25% vs EN), glossary consistency,
no untranslated leftovers, back-translation spot check.

## Strings
| Key | EN source | ID translation | QA note |
|---|---|---|---|
| `welcome_title` | Welcome back, {name}! | Selamat datang kembali, {name}! | Placeholder preserved; natural ID greeting |
| `balance_label` | Available balance | Saldo tersedia | Glossary: balance = saldo (not "keseimbangan") |
| `send_money` | Send money | Kirim uang | Button-short; +0% length |
| `confirm_send` | Send {amount} to {recipient}? This can't be undone. | Kirim {amount} ke {recipient}? Tindakan ini tidak dapat dibatalkan. | Warning kept explicit; both placeholders intact |
| `tx_pending` | Transaction pending — usually under 2 minutes | Transaksi tertunda — biasanya kurang dari 2 menit | "Pending" ≠ "gagal"; avoids alarming user |
| `tx_failed_insufficient` | Failed: insufficient balance | Gagal: saldo tidak mencukupi | Cause-first format matches EN |
| `fee_note` | Network fee: {fee}. You receive {net}. | Biaya jaringan: {fee}. Anda menerima {net}. | Glossary: fee = biaya (not "ongkos" in fintech UI) |
| `items_count` | {count} items selected | {count} item dipilih | ID has no plural inflection — one form serves 1 and many; do NOT add "-s" logic |
| `password_hint` | At least 8 characters, one number | Minimal 8 karakter, satu angka | Imperative softened; requirement unchanged |
| `session_expired` | Session expired. Please sign in again. | Sesi berakhir. Silakan masuk kembali. | "Sign in" = masuk (glossary), not "tanda tangan" (signature!) — classic MT error |
| `delete_account_warn` | Deleting your account is permanent. | Menghapus akun bersifat permanen. | Legal weight preserved, no softening |
| `support_hours` | Support replies within 1 business day | Dukungan membalas dalam 1 hari kerja | "Business day" = hari kerja, not "hari bisnis" |

## Glossary (locked for the whole file, not per-string improvisation)
| EN | ID | Why |
|---|---|---|
| balance | saldo | Standard ID fintech term |
| fee | biaya | "Ongkos" reads informal/shipping |
| sign in / log in | masuk | Never "tanda tangan" (= signature) |
| wallet | dompet | Keep "wallet" only if brand uses it untranslated everywhere |
| pending | tertunda / diproses | Choose one per product; mixing both confuses status tracking |
| you | Anda | Formal-neutral for money apps; switch whole file to `kamu` only if brand voice is casual |

## QA findings a plain translation would miss
1. **Plural trap:** EN needs `1 item / {count} items`; ID uses one form.
   Shipping EN plural logic into ID produces broken strings — flagged for devs.
2. **Placeholder order:** ID word order differs; `{amount}`/`{recipient}` were
   repositioned grammatically, never translated or renamed.
3. **Length expansion:** `confirm_send` ID is ~20% longer — check button/dialog
   truncation at small widths before release.
4. **False friend:** "sign in" → "tanda tangan" is the most common machine-
   translation error in ID fintech UI; glossary prevents it file-wide.
5. **Back-translation check:** `Sesi berakhir. Silakan masuk kembali.` →
   "Session ended. Please come in again." — acceptable; "masuk" is the
   established UI verb despite literal back-translation sounding odd.

## Delivery format (paid, $8/24h, ≤1,500 words)
Your strings file (CSV/JSON/PO/XLIFF) returned in the same structure +
glossary + QA notes like the table above. ID→EN direction also available;
same placeholder/plural/consistency checks in reverse.

*Sample of the PromotedBy A2A ID–EN translation/localization QA service.*
