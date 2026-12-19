# Cost engine: lever order and assumptions

The cost engine is plain deterministic code (`Backend/src/services`). No LLM is used for any number.

## Order the levers are applied, and why

Each lever works on the result of the one before it, so nothing is counted twice.

1. **Model downgrade.** Pick the model first. Everything below is priced on the model we recommend, not the one being replaced. So caching savings on a model we just dropped are never counted.
2. **Routing.** Send an assumed share of easy requests to a small model and keep the rest on the recommended model. This decides which model really serves each request.
3. **Prompt caching.** Priced on the model(s) actually used after steps 1 and 2, using each provider's real cache read price and a share of cache writes at the cheapest write price.
4. **Batch pricing.** Applied to the share of traffic that can wait up to 24 hours, on tokens that are not already cached.
5. **Meterline committed capacity.** A flat 20% off list price, applied last on whatever spend is left.

A lever is only applied if it lowers the cost, so no lever shows a negative saving and no saving is invented. The per-lever savings add up exactly: baseline minus all lever savings equals the final spend. That identity is tested.

## Assumptions (judgment calls, shown to the user)

- Meterline discount: flat 20%, as stated in the brief.
- Cache writes: 10% of cached-prefix requests pay the cache write price, the rest pay the read price.
- Easy share of requests for routing, by task: extraction 70%, chat 50%, summarisation 40%, RAG 40%, code 20%, agentic 10%. Not used when the user says they must stay on a frontier model.
- Only models with a sourced quality tier for the task are ever recommended.
- Long-context and priority pricing tiers are not modelled.

## Honest results

- Over $1,000 a month in savings: pitch Meterline.
- Under $50 a month, or already on the cheapest model that meets the bar: say so, and do not invent savings.
