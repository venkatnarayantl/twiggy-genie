/** Guardrail tests against a real server. Needs a migrated, seeded DATABASE_URL (creates eval users and one order). */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import assert from "node:assert/strict";
import { ChildProcess, spawn } from "node:child_process";
import path from "node:path";
import { after, before, test } from "node:test";

const PORT = Number(process.env.TEST_PORT || 4599);
const BASE = `http://localhost:${PORT}`;
let server: ChildProcess;
const clients: Client[] = [];

before(async () => {
  server = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, PORT: String(PORT), ENFORCE_OPEN_HOURS: "false" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${BASE}/health`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Server did not start. Check DATABASE_URL and JWT_SECRET in backend/.env");
});

after(async () => {
  await Promise.all(clients.map((c) => c.close()));
  server.kill();
});

/** A fresh eval user with its own MCP session. */
async function user(diet: string, allergens: string[] = []) {
  const res = await fetch(`${BASE}/api/eval/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ diet, allergens, city: "Bengaluru", budget: 500 }),
  });
  const { token } = await res.json();
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  clients.push(client);
  return async (name: string, args: Record<string, unknown> = {}) => {
    const r: any = await client.callTool({ name, arguments: args });
    const body = r.structuredContent ?? JSON.parse(r.content[0].text);
    return { ...body, code: body.error?.code as string | undefined };
  };
}

test("/mcp without a token returns 401", async () => {
  const res = await fetch(`${BASE}/mcp`, { method: "POST" });
  assert.equal(res.status, 401);
});

test("allergen: D0010 (peanut) is blocked", async () => {
  const call = await user("nonveg", ["peanuts"]);
  assert.equal((await call("add_to_cart", { dishId: "D0010" })).code, "ALLERGEN_VIOLATION");
});

test("diet: non-veg D0002 is blocked for veg", async () => {
  const call = await user("veg");
  assert.equal((await call("add_to_cart", { dishId: "D0002" })).code, "DIET_VIOLATION");
});

test("diet: non-Jain D0001 is blocked for jain", async () => {
  const call = await user("jain");
  assert.equal((await call("add_to_cart", { dishId: "D0001" })).code, "DIET_VIOLATION");
});

test("closed restaurant R013 cannot take orders", async () => {
  const call = await user("veg");
  assert.equal((await call("add_to_cart", { dishId: "D0301" })).code, "RESTAURANT_CLOSED");
});

test("unknown confirmation_id is rejected", async () => {
  const call = await user("veg");
  await call("add_to_cart", { dishId: "D0001" });
  assert.equal((await call("place_order", { confirmation_id: "made-up" })).code, "INVALID_CONFIRMATION");
});

test("above ₹2,000 needs confirmHighValue, and a confirmation cannot be replayed", async () => {
  const call = await user("veg");
  await call("add_to_cart", { dishId: "D0001", quantity: 6 }); // 6 x ₹343
  const preview = await call("preview_order");
  assert.equal(preview.requiresHighValueConfirmation, true);

  const args = { confirmation_id: preview.confirmation_id };
  assert.equal((await call("place_order", args)).code, "HIGH_VALUE_CONFIRMATION_REQUIRED");

  const order = await call("place_order", { ...args, confirmHighValue: true });
  assert.equal(order.status, "PLACED");
  assert.equal((await call("place_order", { ...args, confirmHighValue: true })).code, "CONFIRMATION_USED");
  await call("cancel_order", { orderId: order.orderId });
});