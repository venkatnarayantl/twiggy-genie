/** Shape helpers for MCP tool results (safe for browser and server). */
export interface Line { dishId: string; name: string; quantity: number; price: number; lineTotal: number }
export interface Cart {
  restaurantName: string | null; items: Line[]; totalAmount: number; budget: number; overBudget: boolean;
  etaMinutes: number | null; warnings: string[];
}

export function unwrap(output: unknown): { data: any; isError: boolean } {
  const o = output as { structuredContent?: unknown; content?: { type: string; text?: string }[]; isError?: boolean };
  if (o?.structuredContent) return { data: o.structuredContent, isError: !!o.isError };
  const text = o?.content?.find((c) => c.type === "text")?.text;
  if (text === undefined) return { data: output, isError: !!o?.isError };
  try {
    return { data: JSON.parse(text), isError: !!o.isError };
  } catch {
    return { data: text, isError: !!o.isError };
  }
}
