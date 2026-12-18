
import { describe, it, expect } from "vitest";
import { optimizeCost } from "./optimizationEngine";
import type { ModelPrice } from "../types/pricing";

const currentModel: ModelPrice = {
  id: "flagship",
  name: "Flagship Model",
  provider: "test",
  tier: "flagship",
  inputPerMTok: 10,
  outputPerMTok: 20,
  sourceUrl: "https://example.com",
  verifiedOn: "2026-12-19",
};

const recommendedModel: ModelPrice = {
  id: "small",
  name: "Small Model",
  provider: "test",
  tier: "small",
  inputPerMTok: 2,
  outputPerMTok: 8,
  cacheReadPerMTok: 0.5,
  batchInputPerMTok: 1,
  batchOutputPerMTok: 4,
  sourceUrl: "https://example.com",
  verifiedOn: "2026-12-19",
};

const baseInput = {
  currentModel,
  recommendedModel,
  usage: {
    inputTokens: 10000,
    outputTokens: 2000,
    requestsPerMonth: 1000,
  },
  repeatedPrefixShare: 0,
  batchEligibleShare: 0,
};

describe("Optimization Engine", () => {
  it("calculates baseline and downgrade savings", () => {
    const result = optimizeCost(baseInput);

    expect(result.baselineCost).toBeCloseTo(140);
    expect(result.afterDowngrade).toBeCloseTo(36);
  });

  it("reduces cost through caching", () => {
    const result = optimizeCost({
      ...baseInput,
      repeatedPrefixShare: 0.5,
    });

    expect(result.afterCaching).toBeLessThan(
      result.afterDowngrade
    );
  });

  it("reduces cost through batch processing", () => {
    const result = optimizeCost({
      ...baseInput,
      batchEligibleShare: 0.5,
    });

    expect(result.afterBatch).toBeLessThan(
      result.afterDowngrade
    );
  });

  it("applies caching and batch without double counting", () => {
    const result = optimizeCost({
      ...baseInput,
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0.5,
    });

    expect(result.afterBatch).toBeCloseTo(22);
  });

  it("applies Meterline discount last", () => {
    const result = optimizeCost(baseInput);

    expect(result.afterMeterline).toBeCloseTo(28.8);
  });
});
