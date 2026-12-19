import { describe, it, expect } from "vitest";
import { classifySavings, optimizeLine, optimizeWorkload } from "./workloadEngine";
import { WorkloadLineSchema, type QualityTier, type TaskType, type WorkloadLine } from "./workload";
import type { ModelPrice } from "../types/pricing";

const base = { sourceUrl: "https://example.com", verifiedOn: "2026-12-19" };
const catalogue: ModelPrice[] = [
  { ...base, id: "big", name: "Big", provider: "test", tier: "flagship", inputPerMTok: 10, outputPerMTok: 30, cacheReadPerMTok: 1 },
  { ...base, id: "mid", name: "Mid", provider: "test", tier: "mid", inputPerMTok: 2, outputPerMTok: 8, cacheReadPerMTok: 0.5, batchInputPerMTok: 1, batchOutputPerMTok: 4 },
  { ...base, id: "tiny", name: "Tiny", provider: "test", tier: "small", inputPerMTok: 0.2, outputPerMTok: 0.8, cacheReadPerMTok: 0.05, batchInputPerMTok: 0.1, batchOutputPerMTok: 0.4 },
  { ...base, id: "unrated", name: "Unrated", provider: "test", tier: "small", inputPerMTok: 0.01, outputPerMTok: 0.01 },
];

// Fixture tiers. "unrated" has no sourced tier, so it must never be recommended.
const tiers: Record<string, Partial<Record<TaskType, QualityTier>>> = {
  big: { chat: 1, classification_extraction: 1 },
  mid: { chat: 2, classification_extraction: 1 },
  tiny: { chat: 3, classification_extraction: 2 },
};
const tierOf = (id: string, task: TaskType): QualityTier | undefined => tiers[id]?.[task];

const line = (over: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: "l1", currentModelId: "big", requestsPerMonth: 100_000,
  inputTokens: 2000, outputTokens: 500, taskType: "chat",
  quality: "good_enough", repeatedPrefixShare: 0, batchEligibleShare: 0, ...over,
});

describe("model recommendation", () => {
  it("recommends the cheapest model that meets the quality bar", () => {
    const r = optimizeLine(line({ quality: "good_enough" }), catalogue, tierOf);
    expect(r.recommendedModel.id).toBe("mid");
  });

  it("keeps a frontier-only workload on tier 1 models", () => {
    const r = optimizeLine(line({ quality: "must_stay_frontier", currentModelId: "big" }), catalogue, tierOf);
    expect(r.recommendedModel.id).toBe("big");
    expect(r.routing).toBeNull();
  });

  it("never recommends a model without a sourced tier", () => {
    const r = optimizeLine(line({ quality: "cheapest_that_works" }), catalogue, tierOf);
    expect(r.recommendedModel.id).not.toBe("unrated");
    expect(r.recommendedModel.id).toBe("tiny");
  });

  it("does not invent savings when the current model is already the cheapest", () => {
    const r = optimizeLine(line({ currentModelId: "tiny", quality: "cheapest_that_works" }), catalogue, tierOf);
    expect(r.recommendedModel.id).toBe("tiny");
    expect(r.optimization.levers.downgrade).toBe(0);
    expect(r.reason).toContain("already the cheapest");
  });

  it("lists at most three options, cheapest first, including the current model", () => {
    const r = optimizeLine(line({ quality: "cheapest_that_works" }), catalogue, tierOf);
    expect(r.topOptions.length).toBeLessThanOrEqual(3);
    const costs = r.topOptions.map((o) => o.monthlyCost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    expect(r.topOptions.some((o) => o.model.id === "big")).toBe(true);
  });

  it("throws for a model that is not in the catalogue", () => {
    expect(() => optimizeLine(line({ currentModelId: "nope" }), catalogue, tierOf)).toThrow(/Unknown model/);
  });
});

describe("workload totals", () => {
  it("sums lines and reports annual savings as 12x monthly", () => {
    const a = line({ id: "a" });
    const b = line({ id: "b", taskType: "classification_extraction", requestsPerMonth: 200_000 });
    const w = optimizeWorkload([a, b], catalogue, tierOf);
    const ra = optimizeLine(a, catalogue, tierOf);
    const rb = optimizeLine(b, catalogue, tierOf);
    expect(w.baselineCost).toBeCloseTo(ra.optimization.baselineCost + rb.optimization.baselineCost);
    expect(w.monthlySavings).toBeCloseTo(w.baselineCost - w.optimisedCost);
    expect(w.annualSavings).toBeCloseTo(w.monthlySavings * 12);
  });

  it("classifies savings into high, normal and low", () => {
    expect(classifySavings(5000)).toBe("high");
    expect(classifySavings(300)).toBe("normal");
    expect(classifySavings(10)).toBe("low");
  });
});

describe("workload line validation", () => {
  it("accepts a valid line", () => {
    expect(WorkloadLineSchema.safeParse(line()).success).toBe(true);
  });
  it("rejects shares above 1, negative volumes and unknown task types", () => {
    expect(WorkloadLineSchema.safeParse(line({ repeatedPrefixShare: 1.2 })).success).toBe(false);
    expect(WorkloadLineSchema.safeParse(line({ requestsPerMonth: -5 })).success).toBe(false);
    expect(WorkloadLineSchema.safeParse({ ...line(), taskType: "poetry" }).success).toBe(false);
  });
});
