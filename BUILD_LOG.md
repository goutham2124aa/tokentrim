## Day 1
2026-12-17
**Hours worked: ** 2
**Shipped today:** Initialized Next.js + TypeScript + Tailwind project, built initial interactive TokenTrim cost calculator UI, and documented pricing sources and task model tiers.
**Learned: ** Applying optimization levers sequentially avoids double-counting savings across overlapping discounts.
**Stuck on:* Confirming exact per-token rates, cache pricing, and task-level tier placements across six providers.
**Tomorrow: Build the deterministic multi-line cost engine, model catalog, and unit test suite.

## Day 2
2026-12-17
**Hours worked: ** 2
**Shipped today:** Built the 6-provider model catalog (`src/lib/models.ts`), deterministic multi-line cost engine (`src/lib/costEngine.ts`), intake schema validator (`src/lib/intakeSchema.ts`), 8 Vitest unit tests (`src/lib/costEngine.test.ts`), and GitHub Actions CI workflow (`.github/workflows/ci.yml`).
**Learned: ** Evaluating caching, batching, routing, and Meterline discounts sequentially on the recommended model prevents double-counting savings.
**Stuck on:* Keeping savings calculations clean across edge cases and aligning Vitest/Node dependency versions cleanly.
**Tomorrow: Build the multi-line workload input form with reload persistence, plain-English LLM intake endpoint, and full results breakdown.

## Day 4
2026-12-17
**Hours worked:** 2
**Shipped today:** Added report persistence (`src/lib/reportStore.ts`), report API with IP rate limiting and optional Resend email delivery (`src/app/api/reports/route.ts`), dynamic OG image generator (`src/app/api/og/route.tsx`), and public shareable report pages (`src/app/r/[id]/page.tsx`) with lead info stripped.
**Learned:** Separating public report views from lead metadata keeps shared URLs safe for social previews without leaking emails or company names.
**Stuck on:** PowerShell wildcard handling for bracketed Next.js dynamic route folders (`[id]`), resolved with `-LiteralPath`.
**Tomorrow:** Write GTM, unit economics, landing copy, and metrics docs, plus conduct and document 3 customer conversations.
