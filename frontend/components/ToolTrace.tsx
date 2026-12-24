import { Cart, unwrap } from "@/lib/tools";

export function ToolTrace({ name, state, input, output, errorText }: {
  name: string; state: string; input: unknown; output?: unknown; errorText?: string;
}) {
  const result = state === "output-available" ? unwrap(output) : null;
  const failed = state === "output-error" || !!result?.isError;
  const error = result?.data?.error;
  const tone = failed ? "border-red-300 bg-red-50" : "border-slate-200 bg-slate-50";
  return (
    <details className={`rounded-lg border p-2 text-xs ${tone}`}>
      <summary className="cursor-pointer font-mono">
        {failed ? "⛔" : result ? "✅" : "⏳"} {name}
        {error?.code && <span className="ml-2 font-semibold text-red-700">{error.code}</span>}
      </summary>
      <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap">
        {`args: ${JSON.stringify(input, null, 1)}\nresult: ${errorText ?? (result ? JSON.stringify(result.data, null, 1) : "…")}`}
      </pre>
      {failed && error?.message && <p className="mt-1 text-red-700">{error.message}</p>}
    </details>
  );
}

export function CartLines({ cart }: { cart: Cart }) {
  return (
    <div className="space-y-1 text-sm">
      {cart.restaurantName && <p className="font-semibold">{cart.restaurantName}</p>}
      {cart.items.map((i) => (
        <div key={i.dishId} className="flex justify-between gap-2">
          <span>{i.quantity} × {i.name}</span><span>₹{i.lineTotal}</span>
        </div>
      ))}
      <div className="flex justify-between border-t pt-1 font-semibold">
        <span>Total</span><span>₹{cart.totalAmount}</span>
      </div>
      {cart.etaMinutes != null && <p className="text-xs text-slate-500">ETA {cart.etaMinutes} min</p>}
      {cart.warnings.map((w) => <p key={w} className="text-xs text-amber-700">⚠ {w}</p>)}
    </div>
  );
}
