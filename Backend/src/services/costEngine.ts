
import type { ModelPrice } from "../types/pricing";

export interface UsageInput {
  inputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
}

export function calculateMonthlyCost(
  model: ModelPrice,
  usage: UsageInput
): number {
  const inputCost =
    (usage.inputTokens * model.inputPerMTok) / 1_000_000;

  const outputCost =
    (usage.outputTokens * model.outputPerMTok) / 1_000_000;

  const costPerRequest = inputCost + outputCost;

  return costPerRequest * usage.requestsPerMonth;
}
