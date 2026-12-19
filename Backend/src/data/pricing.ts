import type { ModelPrice } from "../types/pricing";

// Every row below was read from the provider's official pricing page.
// See PRICING_SOURCES.md. Add a provider only after verifying it there.
const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const CHECKED = "2026-12-18";

export const PRICES: ModelPrice[] = [
  // OpenAI: standard processing, short context (up to 272K input tokens)
  {
    provider: "openai",
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    tier: "flagship",
    inputPerMTok: 8,
    outputPerMTok: 40,
    cacheReadPerMTok: 0.4,
    cacheWrites: [
      { ttl: "30m", perMTok: 10 },
      { ttl: "12h", perMTok: 20 },
    ],
    batchInputPerMTok: 4,
    batchOutputPerMTok: 20,
    sourceUrl: OPENAI_URL,
    verifiedOn: CHECKED,
    notes: "Short context only (up to 272K input tokens).",
  },
  {
    provider: "openai",
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    tier: "mid",
    inputPerMTok: 2,
    outputPerMTok: 10,
    cacheReadPerMTok: 0.1,
    cacheWrites: [
      { ttl: "30m", perMTok: 2.5 },
      { ttl: "12h", perMTok: 5 },
    ],
    batchInputPerMTok: 1,
    batchOutputPerMTok: 5,
    sourceUrl: OPENAI_URL,
    verifiedOn: CHECKED,
    notes: "Short context only (up to 272K input tokens).",
  },
  {
    provider: "openai",
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    tier: "small",
    inputPerMTok: 0.1,
    outputPerMTok: 0.5,
    cacheReadPerMTok: 0.01,
    cacheWrites: [
      { ttl: "30m", perMTok: 0.125 },
      { ttl: "12h", perMTok: 0.25 },
    ],
    batchInputPerMTok: 0.05,
    batchOutputPerMTok: 0.25,
    sourceUrl: OPENAI_URL,
    verifiedOn: CHECKED,
    notes: "Short context only (up to 272K input tokens).",
  },

  // Anthropic: standard, global inference. Batch is 50% off.
  {
    provider: "anthropic",
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    tier: "flagship",
    inputPerMTok: 8,
    outputPerMTok: 40,
    cacheReadPerMTok: 0.2,
    cacheWrites: [
      { ttl: "5m", perMTok: 10 },
      { ttl: "1h", perMTok: 16 },
    ],
    batchInputPerMTok: 4,
    batchOutputPerMTok: 20,
    sourceUrl: ANTHROPIC_URL,
    verifiedOn: CHECKED,
  },
  {
    provider: "anthropic",
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    tier: "mid",
    inputPerMTok: 2,
    outputPerMTok: 10,
    cacheReadPerMTok: 0.1,
    cacheWrites: [
      { ttl: "5m", perMTok: 2.5 },
      { ttl: "1h", perMTok: 4 },
    ],
    batchInputPerMTok: 1,
    batchOutputPerMTok: 5,
    sourceUrl: ANTHROPIC_URL,
    verifiedOn: CHECKED,
  },
  {
    provider: "anthropic",
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    tier: "small",
    inputPerMTok: 0.1,
    outputPerMTok: 0.5,
    cacheReadPerMTok: 0.01,
    cacheWrites: [
      { ttl: "5m", perMTok: 0.125 },
      { ttl: "1h", perMTok: 0.2 },
    ],
    batchInputPerMTok: 0.05,
    batchOutputPerMTok: 0.25,
    sourceUrl: ANTHROPIC_URL,
    verifiedOn: CHECKED,
    notes: "Prompts up to 100K tokens. Higher rates apply above 100K.",
  },
];

export function getPrice(id: string): ModelPrice | undefined {
  return PRICES.find((p) => p.id === id);
}
