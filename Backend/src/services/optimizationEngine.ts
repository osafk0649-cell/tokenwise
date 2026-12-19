import type { ModelPrice } from "../types/pricing";
import { calculateMonthlyCost, type UsageInput } from "./costEngine";
import { METERLINE_DISCOUNT } from "./assumptions";

/** Send an "easy" share of requests to a smaller model. */
export interface RoutingPlan {
  smallModel: ModelPrice;
  easyShare: number;
}

export interface OptimizationInput {
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  usage: UsageInput;
  repeatedPrefixShare: number;
  batchEligibleShare: number;
  routing?: RoutingPlan;
  /** Share of cached-prefix requests that pay the cache write price. Default 0. */
  cacheWriteFraction?: number;
  /** Default is the flat 20% from the brief. */
  meterlineDiscount?: number;
}

/**
 * Money saved by each lever, in the order the levers are applied.
 * These add up exactly: baselineCost - sum(levers) = afterMeterline.
 * Only downgrade can be negative (if the caller passes a pricier model).
 */
export interface LeverSavings {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  meterline: number;
}

export interface OptimizationResult {
  baselineCost: number;
  afterDowngrade: number;
  afterRouting: number;
  afterCaching: number;
  afterBatch: number;
  afterMeterline: number;
  totalSavings: number;
  savingsPercentage: number;
  levers: LeverSavings;
}

interface Segment {
  model: ModelPrice;
  /** Fraction of requests handled by this model. */
  share: number;
}

const EPSILON = 1e-12;

function assertShare(name: string, value: number): void {
  if (value < 0 || value > 1) {
    throw new Error(`${name} must be between 0 and 1`);
  }
}

function cheapestCacheWriteRate(model: ModelPrice): number | undefined {
  const writes = model.cacheWrites ?? [];
  if (writes.length === 0) return undefined;
  return Math.min(...writes.map((w) => w.perMTok));
}

/** Cost of ONE request on ONE model, with the chosen levers switched on. */
function costPerRequest(
  model: ModelPrice,
  usage: UsageInput,
  prefixShare: number,
  batchShare: number,
  cacheWriteFraction: number,
  withCaching: boolean,
  withBatch: boolean
): number {
  // Caching only helps if THIS model has a cache price.
  const cachingOn = withCaching && model.cacheReadPerMTok != null;
  const cachedTokens = cachingOn ? usage.inputTokens * prefixShare : 0;
  const normalTokens = usage.inputTokens - cachedTokens;

  const readRate = model.cacheReadPerMTok ?? model.inputPerMTok;
  const writeRate = cheapestCacheWriteRate(model) ?? model.inputPerMTok;
  const cachedRate =
    (1 - cacheWriteFraction) * readRate + cacheWriteFraction * writeRate;

  // Batch only helps if THIS model has batch prices.
  const batchOn =
    withBatch &&
    model.batchInputPerMTok != null &&
    model.batchOutputPerMTok != null;
  const b = batchOn ? batchShare : 0;

  const inputRate =
    (1 - b) * model.inputPerMTok +
    b * (model.batchInputPerMTok ?? model.inputPerMTok);
  const outputRate =
    (1 - b) * model.outputPerMTok +
    b * (model.batchOutputPerMTok ?? model.outputPerMTok);

  return (
    (cachedTokens * cachedRate +
      normalTokens * inputRate +
      usage.outputTokens * outputRate) /
    1_000_000
  );
}

/**
 * Applies the levers in this order, each on the result of the one before:
 *   1. downgrade  - pick the model first, everything else depends on it
 *   2. routing    - decides which model each request really uses
 *   3. caching    - priced on the model(s) actually used after 1 and 2
 *   4. batch      - applies to the tokens that are not already cached
 *   5. Meterline  - a flat discount on whatever list-price spend is left
 * A lever is only applied if it lowers the cost, so no lever shows a
 * negative saving and no saving is invented.
 */
export function optimizeCost(input: OptimizationInput): OptimizationResult {
  const {
    currentModel,
    recommendedModel,
    usage,
    repeatedPrefixShare,
    batchEligibleShare,
    routing,
  } = input;
  const cacheWriteFraction = input.cacheWriteFraction ?? 0;
  const meterlineDiscount = input.meterlineDiscount ?? METERLINE_DISCOUNT;

  assertShare("Shares", repeatedPrefixShare);
  assertShare("Shares", batchEligibleShare);
  assertShare("cacheWriteFraction", cacheWriteFraction);
  assertShare("meterlineDiscount", meterlineDiscount);
  if (routing) assertShare("easyShare", routing.easyShare);

  const requests = usage.requestsPerMonth;

  const stageCost = (
    segments: Segment[],
    withCaching: boolean,
    withBatch: boolean
  ): number =>
    segments.reduce(
      (sum, s) =>
        sum +
        s.share *
          costPerRequest(
            s.model,
            usage,
            repeatedPrefixShare,
            batchEligibleShare,
            cacheWriteFraction,
            withCaching,
            withBatch
          ),
      0
    ) * requests;

  // 0. Baseline
  const baselineCost = calculateMonthlyCost(currentModel, usage);

  // 1. Downgrade
  const afterDowngrade = calculateMonthlyCost(recommendedModel, usage);

  // 2. Routing
  let segments: Segment[] = [{ model: recommendedModel, share: 1 }];
  let afterRouting = afterDowngrade;
  if (routing && routing.easyShare > 0) {
    const routed: Segment[] = [
      { model: routing.smallModel, share: routing.easyShare },
      { model: recommendedModel, share: 1 - routing.easyShare },
    ];
    const routedCost = stageCost(routed, false, false);
    if (routedCost < afterDowngrade - EPSILON) {
      segments = routed;
      afterRouting = routedCost;
    }
  }

  // 3. Caching
  const cachedCost = stageCost(segments, true, false);
  const useCaching = cachedCost < afterRouting - EPSILON;
  const afterCaching = useCaching ? cachedCost : afterRouting;

  // 4. Batch
  const batchedCost = stageCost(segments, useCaching, true);
  const afterBatch =
    batchedCost < afterCaching - EPSILON ? batchedCost : afterCaching;

  // 5. Meterline committed capacity
  const afterMeterline = afterBatch * (1 - meterlineDiscount);

  const totalSavings = Math.max(0, baselineCost - afterMeterline);
  const savingsPercentage =
    baselineCost > 0 ? (totalSavings / baselineCost) * 100 : 0;

  return {
    baselineCost,
    afterDowngrade,
    afterRouting,
    afterCaching,
    afterBatch,
    afterMeterline,
    totalSavings,
    savingsPercentage,
    levers: {
      downgrade: baselineCost - afterDowngrade,
      routing: afterDowngrade - afterRouting,
      caching: afterRouting - afterCaching,
      batch: afterCaching - afterBatch,
      meterline: afterBatch - afterMeterline,
    },
  };
}
