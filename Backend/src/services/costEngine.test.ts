
import { describe, it, expect } from "vitest";
import { calculateMonthlyCost } from "./costEngine";
import type { ModelPrice } from "../types/pricing";

const model: ModelPrice = {
  id: "test-model",
  name: "Test Model",
  provider: "test",
  tier: "mid",
  inputPerMTok: 2,
  outputPerMTok: 8,
  sourceUrl: "https://example.com",
  verifiedOn: "2026-12-19",
};

describe("TokenWise Cost Engine", () => {
  it("calculates monthly cost correctly", () => {
    const result = calculateMonthlyCost(model, {
      inputTokens: 10000,
      outputTokens: 2000,
      requestsPerMonth: 1000,
    });

    expect(result).toBeCloseTo(36);
  });

  it("returns zero when requests are zero", () => {
    const result = calculateMonthlyCost(model, {
      inputTokens: 10000,
      outputTokens: 2000,
      requestsPerMonth: 0,
    });

    expect(result).toBe(0);
  });

  it("returns zero when token usage is zero", () => {
    const result = calculateMonthlyCost(model, {
      inputTokens: 0,
      outputTokens: 0,
      requestsPerMonth: 1000,
    });

    expect(result).toBe(0);
  });

  it("calculates input cost when output tokens are zero", () => {
    const result = calculateMonthlyCost(model, {
      inputTokens: 1000000,
      outputTokens: 0,
      requestsPerMonth: 1,
    });

    expect(result).toBe(2);
  });

  it("calculates output cost when input tokens are zero", () => {
    const result = calculateMonthlyCost(model, {
      inputTokens: 0,
      outputTokens: 1000000,
      requestsPerMonth: 1,
    });

    expect(result).toBe(8);
  });
});
