import type { TaskType } from "./workload";

/** Meterline committed capacity: flat 20% off list price (from the brief). */
export const METERLINE_DISCOUNT = 0.2;

/**
 * Share of cached-prefix traffic that pays the cache WRITE price instead of
 * the cache READ price. A cache entry is written once per time-to-live window
 * and read many times after, so most requests read. We assume 10% write.
 * This is a judgment call and is shown to the user as an assumption.
 */
export const CACHE_WRITE_FRACTION = 0.1;

/**
 * Share of a line's requests we assume are "easy" enough for a small model,
 * by task type. Simple extraction is mostly easy; agentic work rarely is.
 * These are judgment calls, not measurements, and are shown to the user.
 */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  classification_extraction: 0.7,
  chat: 0.5,
  summarisation: 0.4,
  rag_qa: 0.4,
  code_generation: 0.2,
  agentic: 0.1,
};

/** Monthly savings above this are worth a call with Meterline. */
export const HIGH_SAVINGS_MONTHLY = 1000;

/** Monthly savings below this are reported honestly as "already efficient". */
export const LOW_SAVINGS_MONTHLY = 50;
