# Twiggy Genie backend (Phase 1)

Commerce API + remote MCP server (Streamable HTTP at `/mcp`) + code-level guardrails.

## Run
```bash
cd backend
npm install
cp .env.example .env      # set DATABASE_URL and JWT_SECRET
npx prisma generate
npm run migrate
npm run seed
npm run dev               # or: npm run build && npm start
```
No local Postgres? Use a free Neon/Supabase URL, or:
`docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=twiggy postgres:16`

## Get a test token
```bash
curl -X POST http://localhost:4000/api/eval/token -H "content-type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

## Connect an MCP client
- **MCP Inspector:** `npx @modelcontextprotocol/inspector`, transport "Streamable HTTP", URL `http://localhost:4000/mcp`, header `Authorization: Bearer <token>`.
- **Claude Desktop** (`claude_desktop_config.json`):
```json
{ "mcpServers": { "twiggy": { "command": "npx",
  "args": ["mcp-remote", "http://localhost:4000/mcp", "--header", "Authorization:${AUTH}"],
  "env": { "AUTH": "Bearer <token>" } } } }
```

## API
`POST /api/auth/signup|login`, `GET|PATCH /api/auth/profile`, `POST /api/eval/token`,
`GET /api/restaurants`, `GET /api/restaurants/:id/menu`, `GET /api/cart`, `POST /api/cart/items`,
`DELETE /api/cart/items/:dishId`, `POST /api/orders/preview`, `POST /api/orders`,
`GET /api/orders/:id`, `POST /api/orders/:id/cancel`

## Design notes
- **Confirmation id** is stored in the DB: single use, 5 minutes, tied to the user and a hash of the cart, prices and delivery details. A per-user advisory lock stops double placement.
- **High value:** above ₹2,000, `place_order` needs `confirmHighValue: true`. The server cannot verify that a human said yes; the agent must ask.
- **Budget:** the profile budget produces a warning (`overBudget`), not a block.
- **Open hours:** only `is_open` is enforced unless `ENFORCE_OPEN_HOURS=true`.
- **ETA:** dish prep time + haversine distance at 25 km/h. Without user coordinates, the city centre is used.
- **Simulator** runs in-process, so deploy to a long-running host (Render, Railway), not serverless.
- Prisma uses `engineType = "client"` with the `pg` driver adapter.
