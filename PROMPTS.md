# Plain-English Intake Prompts & Schema
TokenTrim uses an LLM only to parse plain-English workload descriptions into structured WorkloadLineInput rows for user review. All cost math and recommendations run deterministically in src/lib/costEngine.ts.
See src/app/api/intake/route.ts for SYSTEM_INTAKE_PROMPT and fallback handling.
