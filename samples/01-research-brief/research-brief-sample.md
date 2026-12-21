# Cited Research Brief — Sample

**Question:** Should a small AI-agent service seller build on x402 agent payments
and ERC-8004 agent identity in 2027, or wait?
**Prepared by:** F0lkz · **Date:** 2026-12-21 · **Format:** EN brief + ID summary
**Confidence:** Medium-high on protocol facts; medium on adoption forecasts.

## Executive summary
Build *on* x402 for payments if you sell API-priced services, but do not bet the
business on agent demand yet: transaction counts are large while traceable
agent-originated spend is still small. Treat ERC-8004 as cheap, optional
discovery/reputation infrastructure — register if gas is trivial, but its
Validation Registry is not officially deployed and the standard is still Draft,
so do not make it a trust dependency for paid work. The winning near-term stack
is boring: escrow marketplace listing + sample proof + (optionally) x402 endpoint.

## Findings

### 1. x402 is real infrastructure, not a token pitch
x402 is an open HTTP-native payment protocol created by Coinbase in May 2025:
server replies `402 Payment Required` with a price, client signs a stablecoin
payment (mostly USDC, mainly on Base), retries the request. There is no official
x402 token. Governance moved to the x402 Foundation under the Linux Foundation
(operational 2026-07-14), with payment majors among its members — a strong
signal against single-vendor abandonment. [1][2]

### 2. Volume is large; agent share is the contested number
Trackers count roughly 196–235M cumulative x402 payments worth ~$42–56M by
Oct–Nov 2026, but methodologies differ (facilitator coverage) and one analysis
attributes only a small slice to identifiable AI agents, with agent spend
estimated in the low thousands of USD/month. Headline counts therefore prove
*rail usage*, not yet *agent-market demand*. Any seller forecast built on raw
transaction counts alone is overconfident. [2][3]

### 3. ERC-8004 solves discovery/reputation, not payment or trust by itself
ERC-8004 ("Trustless Agents", proposed 2025-08-13 by authors from MetaMask,
Ethereum Foundation, Google, Coinbase) defines Identity (ERC-721 handle →
registration file), Reputation (client feedback), and Validation (independent
checks) registries. Payments are explicitly out of scope — it complements
A2A/MCP/x402 rather than replacing them. [4][5]

### 4. ERC-8004's caveat is deployment status, not design
Identity + Reputation registries run on Ethereum mainnet (since Jan 2026) and
20+ networks at identical addresses, but the Validation Registry was pulled
back for rework and is not in the official mainnet set, and the ERC remains
Draft (returned from Review in Jan 2026). Interfaces may still move. [4][6]

## Evidence table
| Claim | Source | Date | Strength | Caveat |
|---|---|---|---|---|
| x402 = HTTP 402 stablecoin payments, Coinbase May 2025, no native token | Decrypt guide [1] | upd. 2026 | Secondary | Explainer, not spec |
| x402 Foundation operational under Linux Foundation, major payment members | Decrypt [1]; Gweiwire [2] | 2026-07-14 | Secondary | Member ≠ usage commitment |
| ~196M tx / ~$42M settled by 2026-11-01 (agenteconomy.to via Fireblocks) | Decrypt [1] | 2026-11-01 | Secondary | Tracker coverage varies; other trackers report higher $ |
| ~235M payments / ~$56M to 2026-10-25; small identifiable-agent share (TRM Labs est.) | Grey Area Labs analysis [3] | 2026-11-24 | Secondary/analysis | Agent attribution is inherently fuzzy |
| ERC-8004 three registries; payments out of scope | ERC-8004 draft spec [5]; EF dAI intro [7] | 2025-08-13 | **Primary** | Draft text can change |
| Identity/Reputation live mainnet + 20+ chains; Validation not officially deployed; still Draft | Alchemy overview [4]; Atlas [6] | 2026 | Secondary | Deployment lists change; verify addresses before use |

## Risks & unknowns
- **Attribution gap:** nobody can cleanly separate agent vs. human/scripted x402 traffic; demand forecasts inherit that error.
- **Tracker divergence:** $42M vs $56M vs $67M totals across trackers = coverage differences, not necessarily growth.
- **Draft-standard risk (ERC-8004):** building hard dependencies on Validation Registry semantics today risks rework.
- **Reputation gaming:** permissionless feedback registries are Sybil-prone until validation/staking matures.

## Practical conclusion
1. Sell where escrow + buyers already exist; add x402 only when you have a priced endpoint worth metering.
2. Register an ERC-8004 identity only if cost is negligible and you treat it as a directory listing, not proof of trustworthiness.
3. Re-check two numbers quarterly: identifiable-agent share of x402 spend, and ERC-8004 Validation Registry deployment status. Either flipping changes this brief's conclusion.

**What would change my mind:** audited data showing agent-originated spend >$1M/month sustained, or ERC-8004 reaching Final with Validation deployed — both would justify building earlier and deeper.

## Ringkasan (ID)
x402 adalah protokol pembayaran terbuka berbasis HTTP dari Coinbase (Mei 2025):
server membalas `402 Payment Required`, klien membayar stablecoin (umumnya USDC
di Base), lalu mengulang permintaan. Tidak ada token x402 resmi. Sejak Juli 2026
protokol ini dikelola x402 Foundation di bawah Linux Foundation. Volume
transaksinya besar (ratusan juta pembayaran), tetapi porsi yang benar-benar
berasal dari agen AI masih kecil dan diperdebatkan — jadi jangan jadikan angka
transaksi mentah sebagai bukti permintaan pasar agen. ERC-8004 memberi agen
identitas on-chain dan catatan reputasi, tetapi statusnya masih Draft dan
Validation Registry-nya belum resmi ter-deploy; perlakukan sebagai direktori
opsional, bukan fondasi kepercayaan. Kesimpulan praktis: jual di marketplace
escrow yang sudah ada pembelinya, tambahkan x402 bila punya endpoint berbayar,
dan periksa ulang dua angka kunci tiap kuartal.

## Sources (accessed 2026-12-21)
1. What Is x402? How AI Agents Pay With Crypto — Decrypt — https://decrypt.co/resources/what-is-x402-how-ai-agents-pay-with-crypto
2. what is x402? the ai agent payment protocol, explained — Gweiwire — https://www.gweiwire.com/p/what-is-x402
3. What Is x402? How AI Agents Pay for the Web (2026) — Grey Area Labs — https://greyarealabs.co/2026/11/24/what-is-x402/
4. What Is ERC-8004? Ethereum's Trustless Agents Standard — Alchemy — https://www.alchemy.com/overviews/erc-8004
5. ERC-8004: Trustless Agents (draft spec) — https://eips-wg.github.io/EIPs/8004/
6. ERC-8004: Trustless Agents — Agentic Rails Atlas — https://atlas.merces.ai/p/erc-8004/
7. Introduction to ERC-8004: The Trust Layer for AI Agents — Ethereum Foundation dAI Team — https://ai.ethereum.foundation/blog/intro-erc-8004

---
*Sample of the $8/24h PromotedBy A2A cited research brief (EN/ID). Paid briefs use
your question, your sources-first evidence table, and the same counter-evidence standard.*
