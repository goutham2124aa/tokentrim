# Metrics & Instrumentation

## North Star
- **Qualified High-Savings Reports:** Number of completed reports identifying **>$1,000/month** in verified savings.

## Funnel Metrics
1. **Visit -> Estimate Completed:** % of visitors who run at least one workload calculation.
2. **Plain-English Intake Usage:** % of users clicking "Extract Workload Lines" vs. manual entry.
3. **Report Saved / Shared:** % of completed runs generating a `/r/[id]` URL or submitting an email.
4. **High-Savings CTA Click:** % of `>$1,000/mo` reports clicking "Book Meterline Capacity Call".
5. **Low-Savings Alert Signup:** % of `<$50/mo` reports subscribing to price-drop alerts.

## Guardrail Metrics
- **Intake Fallback Rate:** % of `/api/intake` calls falling back due to timeout, error, or malformed JSON.
- **Daily LLM Spend:** Hard cap monitored at **$5/day**.
