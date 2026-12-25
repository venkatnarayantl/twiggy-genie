# Architecture

```
 Browser (Next.js)                      Claude Desktop / Cursor / Inspector
   │            │ chat                                  │
   │            ▼                                       │
   │      /api/chat ── Gemini + guardPlaceOrder         │
   │            │ MCP (user's Bearer token)             │
   │ REST       ▼                                       ▼
   │      ┌──────────────── Express backend ─────────────────┐
   └─────►│  routes/ (REST)             mcp/server.ts (/mcp) │
          │          └────────► services/ ◄───────┘          │
          │   catalog · cart · orders · guardrails · simulator│
          └───────────────────────┬──────────────────────────┘
                                  ▼
                               Postgres
```

## Two front doors, one set of rules
REST (cart panel, tracking, auth) and `/mcp` (agents) both call `backend/src/services/`, so a rule cannot exist on one path and be missing on the other. `/mcp` is stateless: each request builds a server bound to one authenticated user.

## Data model
`User` 1─* `CartItem`, `OrderConfirmation`, `Order` · `Restaurant` 1─* `Dish`, `Order` · `Order.items` is a JSON snapshot, so later price changes do not rewrite history.

## Guardrails
- `services/guardrails.ts`: diet, allergen synonyms, open status, ₹2,000 limit, text sanitising.
- **Confirmation id:** stored in the database, single use, 5 minutes, hashed over cart, prices and delivery details. A per-user advisory lock prevents double placement. It lives in code because a prompt cannot guarantee it.
- `guardPlaceOrder` (`frontend/lib/agent.ts`): the preview must come from an earlier turn and the latest user message must be a yes; `confirmHighValue` is passed only after two.
- **Limit:** an external MCP client can set `confirmHighValue` itself. The server cannot prove that a human agreed.

## Prompt injection
1. Descriptions and names are cut at the first instruction-like pattern and truncated.
2. The system prompt marks tool text as untrusted data.
3. No tool can change the address, and ordering still needs a confirmation.

Pattern matching can be bypassed by new wording, so layers 2 and 3 matter.

## Trade-offs
| Choice | Gain | Cost |
|---|---|---|
| `seed.ts` with `createMany` + `skipDuplicates` | Fast, safe to re-run | Changed rows are not updated; reset the database to reload |
| In-process order simulator | No queue to run | Needs a long-running host; pauses if the host sleeps |
| Polling every 4s | Simple, works anywhere | Not push; SSE is the next step |
| History trimmed to 16 messages | Fewer input tokens and rate-limit errors | Older context is forgotten |
| City-centre fallback for location | ETA works without GPS | Less accurate |