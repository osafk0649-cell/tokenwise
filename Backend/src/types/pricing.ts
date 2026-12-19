export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "open-weight"
  | (string & {});

export type ModelTier = "flagship" | "mid" | "small";

/** One way of writing a prefix into the provider's prompt cache. */
export interface CacheWriteOption {
  /** Cache lifetime label as the provider names it, e.g. "5m", "1h", "30m", "12h". */
  ttl: string;
  /** USD per 1M tokens. */
  perMTok: number;
}

export interface ModelPrice {
  provider: Provider;
  /** Stable id used in code and URLs. */
  id: string;
  /** Display name. */
  name: string;
  tier: ModelTier;
  /** All prices are USD per 1M tokens. */
  inputPerMTok: number;
  outputPerMTok: number;
  /** Price of a cache hit; null if the provider has no prompt caching. */
  cacheReadPerMTok?: number | null;
  /** Empty if the provider charges nothing extra to write the cache. */
  cacheWrites?: CacheWriteOption[];
  /** Batch prices; null if the provider has no batch discount. */
  batchInputPerMTok?: number | null;
  batchOutputPerMTok?: number | null;
  /** Official pricing page this row was taken from. */
  sourceUrl: string;
  /** Date the price was checked, YYYY-MM-DD. */
  verifiedOn: string;
  notes?: string;
}


