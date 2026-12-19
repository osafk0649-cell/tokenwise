# TokenWise - Pricing Sources

Currency: USD
Unit: per 1 million tokens (MTok)

Status: OpenAI and Anthropic are verified. Google, Mistral, DeepSeek and the open-weight provider are still pending, and no price from them is used in the engine until they are verified.

## Pricing Rules

- Input and output prices are stored separately.
- Cached input (cache read) and cache write prices are stored wherever the provider publishes them. Cache write options differ by provider, so each model keeps its own list (for example 5m and 1h for Anthropic, 30m and 12h for OpenAI).
- Batch prices are stored wherever available.
- Every model records its official source URL and the date it was checked.
- Never use invented or unverified prices.
- Prices apply to the standard, global, short-context tier. Long-context and priority/fast tiers are not modelled.

## OpenAI

Source: https://developers.openai.com/api/docs/pricing
Standard processing, short context (up to 272K input tokens). Above 272K, long-context rates apply and are not modelled.

- gpt-6.3-astra (flagship): input $8.00 / output $40.00 - cached input $0.40 - 30m write $10.00 / 12h write $20.00 - batch $4.00 in / $20.00 out - checked 2026-12-18
- gpt-6.2-sol (mid): input $2.00 / output $10.00 - cached input $0.10 - 30m write $2.50 / 12h write $5.00 - batch $1.00 in / $5.00 out - checked 2026-12-18
- gpt-6-luna (small): input $0.10 / output $0.50 - cached input $0.01 - 30m write $0.125 / 12h write $0.25 - batch $0.05 in / $0.25 out - checked 2026-12-18
- gpt-6.1-terra (verified, not in the catalogue yet): input $1.00 / output $5.00 - cached input $0.05 - 30m write $1.25 / 12h write $2.50 - batch $0.50 in / $2.50 out - checked 2026-12-18

## Anthropic

Source: https://platform.claude.com/docs/en/about-claude/pricing
Standard, global inference. Batch API is 50% off input and output. Cache hit price differs per model (0.05x base input on Sonnet 5.5 and Opus 5.5, 0.025x on Fable 5.2, 0.1x on most others).

- claude-fable-5-2 (flagship): input $8 / output $40 - cache hit $0.20 - 5m write $10 / 1h write $16 - batch $4 in / $20 out - checked 2026-12-18
- claude-sonnet-5-5 (mid): input $2 / output $10 - cache hit $0.10 - 5m write $2.50 / 1h write $4 - batch $1 in / $5 out - checked 2026-12-18
- claude-haiku-5-5 (small, prompts up to 100K tokens): input $0.10 / output $0.50 - cache hit $0.01 - 5m write $0.125 / 1h write $0.20 - batch $0.05 in / $0.25 out - checked 2026-12-18. Prompts over 100K tokens are priced higher and are not modelled.
- claude-opus-5-5 (verified, not in the catalogue yet): input $4 / output $20 - cache hit $0.20 - 5m write $5 / 1h write $8 - batch $2 in / $10 out - checked 2026-12-18

## Google (Gemini)

Source: https://ai.google.dev/gemini-api/docs/pricing
Status: PENDING verification. No prices added.

## Mistral

Source: https://docs.mistral.ai/inference/pricing
Status: PENDING verification. No prices added. Confirm this is the official pricing page before using it.

## DeepSeek

Source: https://api-docs.deepseek.com/quick_start/pricing/
Status: PENDING verification. No prices added.

## Open-weight model on a hosted provider (Groq)

Source: https://console.groq.com/docs/models
Status: PENDING verification. No prices added. This page lists models; confirm where Groq publishes per-token prices (a separate pricing page may be needed) and record that URL here.
