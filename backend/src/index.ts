import "dotenv/config";
import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "./lib/errors";
import { assertAuthConfig } from "./middleware/auth";
import { mcpRouter } from "./mcp/server";
import { authRouter } from "./routes/auth";
import { commerceRouter } from "./routes/commerce";
import { resumeSimulations } from "./services/orderSimulator";

assertAuthConfig();
const app = express();
app.disable("x-powered-by");
app.use(cors({ exposedHeaders: ["mcp-session-id", "WWW-Authenticate"] }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => void res.json({ ok: true }));
app.use("/mcp", mcpRouter);
app.use("/api", authRouter);
app.use("/api", commerceRouter);
app.use((_req, res) => void res.status(404).json({ error: { code: "NOT_FOUND", message: "No such route" } }));

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) return void res.status(err.status).json(err);
  if (err instanceof ZodError) {
    return void res.status(400).json({ error: { code: "VALIDATION", message: "Invalid input", details: err.issues } });
  }
  if (err?.type === "entity.parse.failed") {
    return void res.status(400).json({ error: { code: "BAD_JSON", message: "Invalid JSON" } });
  }
  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Internal error" } });
};
app.use(onError);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
  console.log(`Twiggy backend on :${port} (MCP at /mcp)`);
  resumeSimulations().catch((e) => console.error("Could not resume simulations", e));
});
