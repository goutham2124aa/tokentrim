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
