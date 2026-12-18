
import type { ModelPrice } from "../types/pricing";
import {
  calculateMonthlyCost,
  type UsageInput,
} from "./costEngine";

export interface OptimizationInput {
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  usage: UsageInput;
  repeatedPrefixShare: number;
  batchEligibleShare: number;
}

export interface OptimizationResult {
  baselineCost: number;
  afterDowngrade: number;
  afterCaching: number;
  afterBatch: number;
  afterMeterline: number;
  totalSavings: number;
  savingsPercentage: number;
}

export function optimizeCost(
  input: OptimizationInput
): OptimizationResult {
  const {
    currentModel,
    recommendedModel,
    usage,
    repeatedPrefixShare,
    batchEligibleShare,
  } = input;

  if (
    repeatedPrefixShare < 0 ||
    repeatedPrefixShare > 1 ||
    batchEligibleShare < 0 ||
    batchEligibleShare > 1
  ) {
    throw new Error("Shares must be between 0 and 1");
  }

  // 1. Baseline
  const baselineCost = calculateMonthlyCost(
    currentModel,
    usage
  );

  // 2. Model downgrade
  const afterDowngrade = calculateMonthlyCost(
    recommendedModel,
    usage
  );

  const requests = usage.requestsPerMonth;

  // 3. Caching
  const cachedInputTokens =
    usage.inputTokens * repeatedPrefixShare;

  const normalInputTokens =
    usage.inputTokens - cachedInputTokens;

  const cachedInputRate =
    recommendedModel.cacheReadPerMTok ??
    recommendedModel.inputPerMTok;

  const cachedInputCost =
    (cachedInputTokens * cachedInputRate) / 1_000_000;

  const normalInputCost =
    (normalInputTokens *
      recommendedModel.inputPerMTok) / 1_000_000;

  const outputCost =
    (usage.outputTokens *
      recommendedModel.outputPerMTok) / 1_000_000;

  const afterCaching =
    (cachedInputCost + normalInputCost + outputCost) *
    requests;

  // 4. Batch processing
  let afterBatch = afterCaching;

  if (
    recommendedModel.batchInputPerMTok !== undefined &&
    recommendedModel.batchOutputPerMTok !== undefined
  ) {
    const batchShare = batchEligibleShare;

    const onlineInputCost =
      normalInputTokens *
      (1 - batchShare) *
      recommendedModel.inputPerMTok /
      1_000_000;

    const batchInputCost =
      normalInputTokens *
      batchShare *
      recommendedModel.batchInputPerMTok /
      1_000_000;

    const onlineOutputCost =
      usage.outputTokens *
      (1 - batchShare) *
      recommendedModel.outputPerMTok /
      1_000_000;

    const batchOutputCost =
      usage.outputTokens *
      batchShare *
      recommendedModel.batchOutputPerMTok /
      1_000_000;

    afterBatch =
      (
        cachedInputCost +
        onlineInputCost +
        batchInputCost +
        onlineOutputCost +
        batchOutputCost
      ) * requests;
  }

  // 5. Meterline discount
  const afterMeterline = afterBatch * 0.8;

  const totalSavings = Math.max(
    0,
    baselineCost - afterMeterline
  );

  const savingsPercentage =
    baselineCost > 0
      ? (totalSavings / baselineCost) * 100
      : 0;

  return {
    baselineCost,
    afterDowngrade,
    afterCaching,
    afterBatch,
    afterMeterline,
    totalSavings,
    savingsPercentage,
  };
}
