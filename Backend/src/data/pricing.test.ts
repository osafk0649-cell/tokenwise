import { describe, expect, it } from "vitest";
import { PRICES, getPrice } from "./pricing";

describe("pricing catalogue", () => {
  it("has unique model ids", () => {
    const ids = PRICES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every model an official https source and a valid check date", () => {
    for (const p of PRICES) {
      expect(p.sourceUrl.startsWith("https://")).toBe(true);
      expect(p.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("has no negative prices and batch never costs more than standard", () => {
    for (const p of PRICES) {
      expect(p.inputPerMTok).toBeGreaterThan(0);
      expect(p.outputPerMTok).toBeGreaterThan(0);
      if (p.cacheReadPerMTok != null) {
        expect(p.cacheReadPerMTok).toBeLessThan(p.inputPerMTok);
      }
      if (p.batchInputPerMTok != null) {
        expect(p.batchInputPerMTok).toBeLessThanOrEqual(p.inputPerMTok);
      }
      if (p.batchOutputPerMTok != null) {
        expect(p.batchOutputPerMTok).toBeLessThanOrEqual(p.outputPerMTok);
      }
      for (const w of p.cacheWrites ?? []) {
        expect(w.perMTok).toBeGreaterThanOrEqual(p.inputPerMTok);
      }
    }
  });

  it("covers flagship, mid and small for every provider in the catalogue", () => {
    const providers = new Set(PRICES.map((p) => p.provider));
    for (const provider of providers) {
      const tiers = PRICES.filter((p) => p.provider === provider).map((p) => p.tier);
      expect(tiers).toEqual(expect.arrayContaining(["flagship", "mid", "small"]));
    }
  });

  it("prices flagship above mid above small within a provider", () => {
    const providers = new Set(PRICES.map((p) => p.provider));
    for (const provider of providers) {
      const rows = PRICES.filter((p) => p.provider === provider);
      const input = (tier: string): number =>
        rows.find((r) => r.tier === tier)?.inputPerMTok ?? Number.NaN;
      expect(input("flagship")).toBeGreaterThanOrEqual(input("mid"));
      expect(input("mid")).toBeGreaterThanOrEqual(input("small"));
    }
  });

  it("looks models up by id", () => {
    expect(getPrice("claude-sonnet-5-5")?.provider).toBe("anthropic");
    expect(getPrice("does-not-exist")).toBeUndefined();
  });
});
