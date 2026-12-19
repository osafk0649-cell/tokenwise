import { z } from "zod";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

/** Quality tier of a model for one task type. 1 is best. */
export type QualityTier = 1 | 2 | 3;

/** Worst tier a user will accept for each quality requirement. */
export const MAX_TIER_FOR: Record<QualityRequirement, QualityTier> = {
  must_stay_frontier: 1,
  good_enough: 2,
  cheapest_that_works: 3,
};

/**
 * Looks up a model's tier for a task. Returns undefined when we have no
 * sourced placement for that model, and such a model is never recommended.
 * The real data (MODEL_TIERS.md) is injected, so the engine stays pure.
 */
export type TierLookup = (
  modelId: string,
  task: TaskType
) => QualityTier | undefined;

/** One line of a workload. Also used to validate the LLM's JSON output. */
export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  currentModelId: z.string().min(1),
  requestsPerMonth: z.number().nonnegative(),
  inputTokens: z.number().nonnegative(),
  outputTokens: z.number().nonnegative(),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;
