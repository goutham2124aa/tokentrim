# Model Quality Tiers

Tiers are grouped into **Frontier** (high reasoning, multi-step tool use, or complex synthesis), **Good Enough** (reliable general chat, RAG/Q&A, summarization, and structured extraction), and **Cheapest That Works** (high-throughput classification, short extraction, or low-complexity routing).

## Task Tier Mapping & Sources
- **Agentic / Multi-Step & Code Generation:**
  - *Frontier:* Claude Opus 5.5, GPT-5.4, Gemini 4 Carbon — https://platform.claude.com/docs/en/about-claude/pricing , https://developers.openai.com/api/docs/pricing , https://cloud.google.com/model-garden/pricing
  - *Good Enough:* Claude Sonnet 5.5, GPT-5, Mistral Large 4, DeepSeek-V4-Pro — https://platform.claude.com/docs/en/about-claude/pricing , https://docs.mistral.ai/inference/pricing , https://www.deepseek.com/platform/
  - *Cheapest That Works:* Mistral Small 4, DeepSeek-V4.1-Flash, Llama 3.3 70B Versatile — https://docs.mistral.ai/inference/pricing , https://api-docs.deepseek.com/quick_start/pricing/
- **Chat, RAG / Q&A & Summarisation:**
  - *Frontier:* Claude Opus 5.5, GPT-5.4, Gemini 4 Carbon — https://platform.claude.com/docs/en/about-claude/pricing , https://cloud.google.com/model-garden/pricing
  - *Good Enough:* Claude Sonnet 5.5, Gemini 4 Hydrogen, GPT-5, Mistral Large 4, DeepSeek-V4-Pro, Llama 3.3 70B Versatile — https://cloud.google.com/model-garden/pricing , https://www.deepseek.com/platform/
  - *Cheapest That Works:* Claude Haiku 5.5, GPT-5 Nano, Gemini 3.1 Flash-Lite Preview, Mistral Small 4, DeepSeek-V4-Flash, Llama 3.1 8B Instant — https://aistudio.google.com/docs/pricing , https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/
- **Classification / Extraction:**
  - *Frontier:* Claude Sonnet 5.5, GPT-5, Mistral Large 4 — https://platform.claude.com/docs/en/about-claude/pricing , https://docs.mistral.ai/inference/pricing
  - *Good Enough:* Claude Haiku 5.5, Gemini 3.1 Flash-Lite Preview, Mistral Small 4, DeepSeek-V4.1-Flash, Llama 3.3 70B Versatile — https://platform.claude.com/docs/en/about-claude/pricing , https://aistudio.google.com/docs/pricing
  - *Cheapest That Works:* GPT-5 Nano, Ministral 3 3B, DeepSeek-V4-Flash, Llama 3.1 8B Instant — https://docs.mistral.ai/inference/pricing , https://www.deepseek.com/platform/ , https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/

## Where Engineering Judgment Was Used
- **Provider tier mapping:** Where a provider offers flagship, mid-tier, and smaller models across families, each model is explicitly categorized rather than treating all providers as equivalent.
- **Task-specific downgrades:** Narrow extraction and classification tasks can often step down to smaller or faster models while preserving schema accuracy, whereas multi-step agentic workflows stay restricted when frontier quality is required.
- **Fallback assumptions:** Where public benchmark numbers are not listed directly on pricing pages, placements rely on provider positioning and should be validated against workload-specific evals.
