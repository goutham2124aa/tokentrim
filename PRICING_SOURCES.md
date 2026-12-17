# Pricing Sources

All prices are in USD per 1M tokens unless noted otherwise.

## OpenAI
checked 2026-12-17
- GPT-5.4 (flagship, <=272K): input $2.50 / output $15.00 per 1M tokens ($0.25 cached input, Batch 50% off: $1.25 input / $7.50 output) https://developers.openai.com/api/docs/pricing
- GPT-5 (mid-tier): input $1.25 / output $10.00 per 1M tokens https://developers.openai.com/api/docs/pricing
- GPT-5 Nano (smallest): input $0.05 / output $0.40 per 1M tokens https://developers.openai.com/api/docs/pricing

## Anthropic
checked 2026-12-17
- Claude Opus 5.5 (flagship): input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- Claude Sonnet 5.5 (mid-tier): input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- Claude Haiku 5.5 (smallest, <=100K prompts): input $0.10 / output $0.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching: 5m write $5.00 / 1h write $8.00 / hit $0.20 on Opus 5.5; 5m write $2.50 / 1h write $4.00 / hit $0.10 on Sonnet 5.5; 5m write $0.125 / 1h write $0.20 / hit $0.01 on Haiku 5.5 (per 1M tokens) https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
Batch processing: 50% discount on input and output tokens via Message Batches API https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

## Google (Gemini)
checked 2026-12-17
- Gemini 4 Carbon (flagship, global standard): input $4.00 / output $20.00 per 1M tokens ($0.20 cache read) https://cloud.google.com/model-garden/pricing
- Gemini 4 Hydrogen (mid-tier, global): input $1.50 / output $7.50 per 1M tokens ($0.075 cache read / $1.875 cache write) https://cloud.google.com/model-garden/pricing
- Gemini 3.1 Flash-Lite Preview (smallest): input $0.25 / output $1.50 per 1M tokens https://aistudio.google.com/docs/pricing

## Mistral
checked 2026-12-17
- Mistral Large 4 (flagship): input $0.70 / output $2.10 per 1M tokens ($0.07 cached input) https://docs.mistral.ai/inference/pricing
- Mistral Small 4 (mid-tier): input $0.15 / output $0.60 per 1M tokens https://docs.mistral.ai/inference/pricing
- Ministral 3 3B (smallest): input $0.10 / output $0.10 per 1M tokens https://docs.mistral.ai/inference/pricing

## DeepSeek
checked 2026-12-17
- DeepSeek-V4-Pro (flagship): input $0.435 (cache miss) / output $0.87 per 1M tokens ($0.003625 cache hit) https://www.deepseek.com/platform/
- DeepSeek-V4.1-Flash (mid-tier, off-peak): input $0.15 (cache miss) / output $0.60 per 1M tokens ($0.003 cache hit) https://api-docs.deepseek.com/quick_start/pricing/
- DeepSeek-V4-Flash (smallest, off-peak): input $0.14 (cache miss) / output $0.28 per 1M tokens ($0.0028 cache hit) https://www.deepseek.com/platform/

## Groq (Open-Weight Hosted)
checked 2026-12-17
- Llama 3.3 70B Versatile (flagship): input $0.59 / output $0.79 per 1M tokens https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/
- GPT-OSS 20B (mid-tier): input $0.075 / output $0.30 per 1M tokens https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/
- Llama 3.1 8B Instant (smallest): input $0.05 / output $0.08 per 1M tokens https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/
Prompt caching & Batch API (Groq): 50% off cached input tokens and 50% off async batch processing on supported models https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ checked 2026-12-17
