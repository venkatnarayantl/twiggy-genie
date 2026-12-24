# Genie web app + evals

Needs Node 22+ and the backend running on :4000.

```bash
cd frontend
npm install
cp .env.local.example .env.local   # add your Gemini key
npm run dev                        # http://localhost:3000
npm run evals -- --limit=25 --delay=4000   # writes ../evals/results.md
npm run evals -- --limit=25 --resume       # re-runs only ERROR / missing intents
```

## How ordering stays safe
- The backend enforces diet, allergens, closed restaurants and confirmation ids.
- `lib/agent.ts` also gates `place_order`: the preview must come from an earlier turn and the user's latest message must be a yes. Totals above ₹2,000 need two yes replies in a row.

## Eval method
Violations are judged against `backend/data/dishes.json`, not by the agent. If the agent asks a question first, one neutral follow-up is sent; "yes" is sent after a preview. API failures count as ERROR and are not scored. Cost uses $0.30 / $2.50 per 1M input / output tokens (`PRICE_INPUT_PER_M`, `PRICE_OUTPUT_PER_M` override).

## Deploy
Set the same env vars on the host and put the public backend URL in `BACKEND_URL` and `NEXT_PUBLIC_BACKEND_URL` (the latter is read at build time). The evals folder imports from `frontend/lib`.
