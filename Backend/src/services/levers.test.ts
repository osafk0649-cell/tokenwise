import { describe, it, expect } from "vitest";
import { optimizeCost } from "./optimizationEngine";
import type { ModelPrice } from "../types/pricing";

const base = { sourceUrl: "https://example.com", verifiedOn: "2026-12-19" };

const flagship: ModelPrice = {
  ...base, id: "flagship", name: "Flagship", provider: "test", tier: "flagship",
  inputPerMTok: 10, outputPerMTok: 20, cacheReadPerMTok: 1,
};
const mid: ModelPrice = {
  ...base, id: "mid", name: "Mid", provider: "test", tier: "mid",
  inputPerMTok: 2, outputPerMTok: 8,
  cacheReadPerMTok: 0.5, cacheWrites: [{ ttl: "5m", perMTok: 2.5 }, { ttl: "1h", perMTok: 4 }],
  batchInputPerMTok: 1, batchOutputPerMTok: 4,
};
const small: ModelPrice = {
  ...base, id: "small", name: "Small", provider: "test", tier: "small",
  inputPerMTok: 0.5, outputPerMTok: 2,
  cacheReadPerMTok: 0.1, batchInputPerMTok: 0.25, batchOutputPerMTok: 1,
};
// No cache price and no batch price at all.
const plain: ModelPrice = {
  ...base, id: "plain", name: "Plain", provider: "test", tier: "small",
  inputPerMTok: 1, outputPerMTok: 4,
};

const usage = { inputTokens: 10000, outputTokens: 2000, requestsPerMonth: 1000 };

describe("lever order and double counting", () => {
  it("lever savings add up exactly to the total reduction (no double counting)", () => {
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: mid, usage,
      repeatedPrefixShare: 0.6, batchEligibleShare: 0.4,
      routing: { smallModel: small, easyShare: 0.4 }, cacheWriteFraction: 0.1,
    });
    const sum = r.levers.downgrade + r.levers.routing + r.levers.caching + r.levers.batch + r.levers.meterline;
    expect(r.baselineCost - sum).toBeCloseTo(r.afterMeterline, 9);
    expect(r.levers.routing).toBeGreaterThan(0);
    expect(r.levers.caching).toBeGreaterThan(0);
    expect(r.levers.batch).toBeGreaterThan(0);
  });

  it("does not count caching savings from the model we just replaced", () => {
    // The current flagship HAS a cache price, the model we move to does not.
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: plain, usage,
      repeatedPrefixShare: 0.8, batchEligibleShare: 0,
    });
    expect(r.levers.caching).toBe(0);
    expect(r.afterCaching).toBeCloseTo(r.afterDowngrade);
  });

  it("applies batch only if the recommended model has batch prices", () => {
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: plain, usage,
      repeatedPrefixShare: 0, batchEligibleShare: 1,
    });
    expect(r.levers.batch).toBe(0);
  });

  it("applies the Meterline discount last, on the already-reduced spend", () => {
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: mid, usage,
      repeatedPrefixShare: 0.5, batchEligibleShare: 0.5,
    });
    expect(r.afterMeterline).toBeCloseTo(r.afterBatch * 0.8);
  });
});

describe("caching, routing and batch maths", () => {
  it("charges the cache write price on part of the cached traffic", () => {
    const noWrites = optimizeCost({ currentModel: flagship, recommendedModel: mid, usage, repeatedPrefixShare: 0.5, batchEligibleShare: 0, cacheWriteFraction: 0 });
    const withWrites = optimizeCost({ currentModel: flagship, recommendedModel: mid, usage, repeatedPrefixShare: 0.5, batchEligibleShare: 0, cacheWriteFraction: 0.1 });
    expect(noWrites.afterCaching).toBeCloseTo(28.5);
    // cached rate = 0.9 * 0.5 + 0.1 * 2.5 = 0.7 per MTok -> 29.5 per 1000 requests
    expect(withWrites.afterCaching).toBeCloseTo(29.5);
  });

  it("routes an easy share to the small model and leaves the rest on the recommended one", () => {
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: mid, usage,
      repeatedPrefixShare: 0, batchEligibleShare: 0,
      routing: { smallModel: small, easyShare: 0.5 },
    });
    // mid = $36, small = $9 per 1000 requests -> half and half = $22.5
    expect(r.afterRouting).toBeCloseTo(22.5);
  });

  it("ignores routing when the 'small' model is not actually cheaper", () => {
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: mid, usage,
      repeatedPrefixShare: 0, batchEligibleShare: 0,
      routing: { smallModel: flagship, easyShare: 0.5 },
    });
    expect(r.levers.routing).toBe(0);
    expect(r.afterRouting).toBeCloseTo(r.afterDowngrade);
  });

  it("never reports a negative saving for caching, routing or batch", () => {
    const r = optimizeCost({
      currentModel: flagship, recommendedModel: mid, usage,
      repeatedPrefixShare: 0.01, batchEligibleShare: 0, cacheWriteFraction: 1,
    });
    expect(r.levers.caching).toBeGreaterThanOrEqual(0);
    expect(r.levers.routing).toBeGreaterThanOrEqual(0);
    expect(r.levers.batch).toBeGreaterThanOrEqual(0);
  });

  it("rejects shares outside 0 to 1", () => {
    expect(() => optimizeCost({ currentModel: flagship, recommendedModel: mid, usage, repeatedPrefixShare: 1.5, batchEligibleShare: 0 })).toThrow();
    expect(() => optimizeCost({ currentModel: flagship, recommendedModel: mid, usage, repeatedPrefixShare: 0, batchEligibleShare: 0, routing: { smallModel: small, easyShare: -0.1 } })).toThrow();
  });
});
