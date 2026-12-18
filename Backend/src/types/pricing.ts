
export interface ModelPrice {
  id: string;
  name: string;
  provider: string;
  tier: "flagship" | "mid" | "small";

  inputPerMTok: number;
  outputPerMTok: number;

  cacheReadPerMTok?: number;
  cacheWritePerMTok?: number;

  batchInputPerMTok?: number;
  batchOutputPerMTok?: number;

  sourceUrl: string;
  verifiedOn: string;
}
