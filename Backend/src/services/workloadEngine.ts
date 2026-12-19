import type { ModelPrice } from "../types/pricing";
import { calculateMonthlyCost } from "./costEngine";
import {
  optimizeCost,
  type LeverSavings,
  type OptimizationResult,
  type RoutingPlan,
} from "./optimizationEngine";
import {
  CACHE_WRITE_FRACTION,
  HIGH_SAVINGS_MONTHLY,
  LOW_SAVINGS_MONTHLY,
  ROUTING_EASY_SHARE,
} from "./assumptions";
import {
  MAX_TIER_FOR,
  type QualityTier,
  type TierLookup,
  type WorkloadLine,
} from "./workload";

export interface LineOption {
  model: ModelPrice;
  /** Undefined when the model has no sourced tier for this task. */
  tier: QualityTier | undefined;
  monthlyCost: number;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  routing: RoutingPlan | null;
  optimization: OptimizationResult;
  /** Up to three cheapest options that meet the quality bar, plus the current model. */
  topOptions: LineOption[];
  reason: string;
}

/** high: pitch Meterline. low: say so honestly. normal: everything in between. */
export type SavingsVerdict = "high" | "normal" | "low";

export interface WorkloadResult {
  lines: LineResult[];
  baselineCost: number;
  optimisedCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverSavings;
  verdict: SavingsVerdict;
}

const money = (n: number): string => `$${n.toFixed(2)}`;

export function optimizeLine(
  line: WorkloadLine,
  catalogue: ModelPrice[],
  tierOf: TierLookup
): LineResult {
  const current = catalogue.find((m) => m.id === line.currentModelId);
  if (!current) {
    throw new Error(`Unknown model "${line.currentModelId}"`);
  }

  const usage = {
    inputTokens: line.inputTokens,
    outputTokens: line.outputTokens,
    requestsPerMonth: line.requestsPerMonth,
  };
  const maxTier = MAX_TIER_FOR[line.quality];
  const costOf = (m: ModelPrice): number => calculateMonthlyCost(m, usage);

  // Only models with a sourced tier that meets the user's bar are candidates.
  const candidates: LineOption[] = [];
  for (const model of catalogue) {
    const tier = tierOf(model.id, line.taskType);
    if (tier !== undefined && tier <= maxTier) {
      candidates.push({ model, tier, monthlyCost: costOf(model) });
    }
  }
  candidates.sort((a, b) => a.monthlyCost - b.monthlyCost);

  // Recommend a switch only if it is strictly cheaper than staying put.
  const currentCost = costOf(current);
  const cheapest = candidates[0];
  const switchTo =
    cheapest && cheapest.monthlyCost < currentCost ? cheapest : undefined;
  const recommended = switchTo?.model ?? current;

  // Routing: easy requests go to the cheapest usable model, if it is cheaper.
  let routing: RoutingPlan | null = null;
  if (line.quality !== "must_stay_frontier") {
    const usable: LineOption[] = [];
    for (const model of catalogue) {
      const tier = tierOf(model.id, line.taskType);
      if (tier !== undefined && tier <= MAX_TIER_FOR.cheapest_that_works) {
        usable.push({ model, tier, monthlyCost: costOf(model) });
      }
    }
    usable.sort((a, b) => a.monthlyCost - b.monthlyCost);
    const small = usable[0];
    if (small && small.monthlyCost < costOf(recommended)) {
      routing = {
        smallModel: small.model,
        easyShare: ROUTING_EASY_SHARE[line.taskType],
      };
    }
  }

  const optimization = optimizeCost({
    currentModel: current,
    recommendedModel: recommended,
    usage,
    repeatedPrefixShare: line.repeatedPrefixShare,
    batchEligibleShare: line.batchEligibleShare,
    routing: routing ?? undefined,
    cacheWriteFraction: CACHE_WRITE_FRACTION,
  });

  // Top options: the current model plus cheapest candidates, no duplicates.
  const options = new Map<string, LineOption>();
  options.set(current.id, {
    model: current,
    tier: tierOf(current.id, line.taskType),
    monthlyCost: currentCost,
  });
  for (const c of candidates) options.set(c.model.id, c);
  const topOptions = [...options.values()]
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  const reason = switchTo
    ? `${recommended.name} meets your "${line.quality}" bar for ${line.taskType} (tier ${switchTo.tier}) and costs ${money(switchTo.monthlyCost)}/month instead of ${money(currentCost)}.`
    : `${current.name} is already the cheapest model that meets your "${line.quality}" bar for ${line.taskType}, so no model swap is recommended.`;

  return {
    line,
    currentModel: current,
    recommendedModel: recommended,
    routing,
    optimization,
    topOptions,
    reason,
  };
}

export function classifySavings(monthlySavings: number): SavingsVerdict {
  if (monthlySavings > HIGH_SAVINGS_MONTHLY) return "high";
  if (monthlySavings < LOW_SAVINGS_MONTHLY) return "low";
  return "normal";
}

export function optimizeWorkload(
  lines: WorkloadLine[],
  catalogue: ModelPrice[],
  tierOf: TierLookup
): WorkloadResult {
  const results = lines.map((l) => optimizeLine(l, catalogue, tierOf));

  const levers: LeverSavings = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    meterline: 0,
  };
  let baselineCost = 0;
  let optimisedCost = 0;
  for (const r of results) {
    baselineCost += r.optimization.baselineCost;
    optimisedCost += r.optimization.afterMeterline;
    levers.downgrade += r.optimization.levers.downgrade;
    levers.routing += r.optimization.levers.routing;
    levers.caching += r.optimization.levers.caching;
    levers.batch += r.optimization.levers.batch;
    levers.meterline += r.optimization.levers.meterline;
  }

  const monthlySavings = Math.max(0, baselineCost - optimisedCost);
  return {
    lines: results,
    baselineCost,
    optimisedCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers,
    verdict: classifySavings(monthlySavings),
  };
}
