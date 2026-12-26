# 🧞 Twiggy Genie

Order food from any AI assistant over MCP, safely. A commerce backend, a remote MCP server and Genie, a web agent that uses the same tools.

| | URL |
|---|---|
| Web app | https://twiggy-genie-eta-ten.vercel.app |
| API | https://twiggy-backend-k8zc.onrender.com (health: `/health`) |
| MCP endpoint | https://twiggy-backend-k8zc.onrender.com/mcp |

Test login: `YOUR_TEST_EMAIL` / `YOUR_TEST_PASSWORD`

**Test login:** click **Quick Demo User** in the web app, or create a token:
```bash
curl -X POST http://localhost:4000/api/eval/token -H "content-type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```
Use it as `Authorization: Bearer <token>` on `/mcp`. MCP Inspector: transport **Streamable HTTP**.

## Local setup
Needs Node 22+ and Postgres.
```bash
cd backend && npm install
cp .env.example .env            # DATABASE_URL, JWT_SECRET
npx prisma generate && npm run migrate && npm run seed
npm run dev                     # :4000
npm test                        # guardrail tests (writes test users to the database)

cd ../frontend && npm install
cp .env.local.example .env.local   # GOOGLE_GENERATIVE_AI_API_KEY, GEMINI_MODEL=gemini-3.5-flash-lite
npm run dev                     # :3000
```

## MCP tools
| Tool | Does |
|---|---|
| `search_restaurants` | Restaurants with dishes safe for this user; filters for cuisine, price, rating, ETA, spice |
| `get_menu` | Menu with `allowed` and `blockedReasons` per dish |
| `add_to_cart` | Add, set quantity or remove (one restaurant per cart) |
| `view_cart` | Items, total, ETA, warnings |
| `preview_order` | Single-use `confirmation_id`, valid 5 minutes |
| `place_order` | Needs that id; `confirmHighValue` above ₹2,000 |
| `track_order` | PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED |
| `cancel_order` | Only while PLACED or ACCEPTED |

## Guardrails (in code)
- Diet, allergen and closed-restaurant checks on the server, for REST and MCP alike.
- The confirmation id is tied to the user, cart, prices and delivery details.
- Genie also blocks `place_order` until you say yes in a later message; above ₹2,000 it needs two.
- Restaurant and dish text is cut at instruction-like patterns before any model sees it.
- The profile budget is a warning; only the ₹2,000 rule blocks.

## Bonus
- **Hinglish:** replies in Hinglish only when you write Hindi words; English stays English.
- **Voice:** Web Speech API input (`en-IN`) and read-aloud replies. Browser support varies; Chrome works best.

## Dataset quirks
- Biryani exists only in Hyderabad, Chennai and Mumbai, so there is none in Bengaluru, Pune or Delhi.
- R031 is named "Biryani Express 31" but its cuisine is Desserts.
- R023, R041, R058, R096, R111 and R118 carry prompt injections in their descriptions.
- Nine restaurants are closed (R013, R026, R039, …).
- `seed.ts` uses `createMany` + `skipDuplicates`: fast and safe to re-run, but it does not update existing rows.

## Eval results
`cd frontend && npm run evals -- --limit=25 --delay=4000` writes `evals/results.md`. Method: violations are judged against the dataset, not by the agent; API failures are not scored.

23/25 passed (92%), 0 constraint violations. Model: gemini-3.5-flash-lite.
Full table: [evals/results.md](evals/results.md)
Estimated LLM cost is about $0.14–0.23 per run; the $0.3514 in results.md was calculated with higher token prices.

Failed: #5 (no biryani exists in Pune, so the above-₹2,000 check never triggered) and #20 (no preview shown for a dessert under ₹150).

## Feature status
Done: M1–M6, streaming tool trace, voice, Hinglish. Order tracking uses 4-second polling, not SSE. Not built: preference memory, group orders.

## AI usage log
| Tool | Used for |
|---|---|
| Claude | Generated the backend, MCP server, frontend, evals, tests and docs from my prompts |
| Me | Ran the tests and evals, checked MCP in Inspector, fixed local setup issues, requested prompt and UI changes, deployed to Neon, Render and Vercel |

Design details: [ARCHITECTURE.md](ARCHITECTURE.md).