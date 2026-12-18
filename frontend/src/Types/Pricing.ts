
export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type Tier = "flagship" | "mid" | "small";

export interface ModelPrice {
  id: string;
  provider: Provider;
  tier: Tier;
  inputPerMTok: number;
  outputPerMTok: number;
  cacheWritePerMTok?: number;
  cacheReadPerMTok?: number;
  batchInputPerMTok?: number;
  batchOutputPerMTok?: number;
  sourceUrl: string;
  verifiedOn: string;
}