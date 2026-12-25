import { google } from "@ai-sdk/google";
import {
  convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream, type UIMessage,
} from "ai";
import { createAgent, MAX_STEPS, MODEL_ID } from "@/lib/agent";

export const maxDuration = 60;
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return fail("Please log in.", 401);

  let agent: Awaited<ReturnType<typeof createAgent>>;
  let history;
  try {
    const { messages } = (await req.json()) as { messages: UIMessage[] };
    // Recent turns only (fewer input tokens), starting on a user message.
    const recent = messages.slice(-16);
    const first = recent.findIndex((m) => m.role === "user");
    history = await convertToModelMessages(recent.slice(Math.max(first, 0)), { ignoreIncompleteToolCalls: true });
    agent = await createAgent(BACKEND_URL, token, history);
  } catch (e) {
    console.error(e);
    const status = (e as { status?: number }).status === 401 ? 401 : 502;
    return fail(status === 401 ? "Session expired. Log in again." : "Could not reach the Twiggy backend.", status);
  }

  const close = () => void agent.client.close().catch(() => {});
  const result = streamText({
    model: google(MODEL_ID),
    instructions: agent.instructions,
    tools: agent.tools,
    messages: history,
    temperature: 0,
    maxRetries: 3, // backs off on transient 429/5xx
    stopWhen: isStepCount(MAX_STEPS),
    abortSignal: req.signal,
    onFinish: close,
    onAbort: close,
    onError: ({ error }) => { console.error(error); close(); },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      tools: agent.tools,
      onError: (e) => (e instanceof Error ? e.message : "The model request failed."),
    }),
  });
}