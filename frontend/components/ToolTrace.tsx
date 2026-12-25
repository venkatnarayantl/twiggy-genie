import { Cart, unwrap } from "@/lib/tools";

export function ToolTrace({
  name,
  state,
  input,
  output,
  errorText,
}: {
  name: string;
  state: string;
  input: unknown;
  output?: unknown;
  errorText?: string;
}) {
  const result = state === "output-available" ? unwrap(output) : null;
  const failed = state === "output-error" || !!result?.isError;
  const error = result?.data?.error;
  const tone = failed
    ? "border-red-300 bg-red-50 text-red-800"
    : result
      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
      : "border-sky-200 bg-sky-50 text-sky-800";
  return (
    <details className="text-xs">
      <summary
        className={`inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono transition hover:brightness-95 ${tone}`}
      >
        <span>{failed ? "⛔" : result ? "✓" : "…"}</span>
        {name}
        {failed && <span className="font-semibold">{error?.code ?? "ERROR"}</span>}
      </summary>
      <pre className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-950 p-2.5 text-sky-100">
        {`args: ${JSON.stringify(input, null, 1)}\nresult: ${
          errorText ?? (result ? JSON.stringify(result.data, null, 1) : "…")
        }`}
      </pre>
      {failed && error?.message && <p className="mt-1 text-red-700">{error.message}</p>}
    </details>
  );
}

export function CartLines({ cart }: { cart: Cart }) {
  return (
    <div className="space-y-1.5 text-sm text-slate-900">
      {cart.restaurantName && <p className="font-semibold text-blue-950">{cart.restaurantName}</p>}
      {cart.items.map((i) => (
        <div key={i.dishId} className="flex justify-between gap-3">
          <span>
            {i.quantity} × {i.name}
            <span className="block text-xs text-slate-500">₹{i.price} each</span>
          </span>
          <span className="tabular-nums font-medium">₹{i.lineTotal}</span>
        </div>
      ))}
      <div className="flex justify-between border-t border-dashed border-slate-300 pt-1.5 text-base font-bold">
        <span>Total</span>
        <span className="tabular-nums">₹{cart.totalAmount}</span>
      </div>
      {cart.etaMinutes != null && (
        <p className="text-xs text-slate-500">Arrives in about {cart.etaMinutes} min</p>
      )}
      {cart.warnings.map((w) => (
        <p key={w} className="text-xs text-amber-700">
          ⚠ {w}
        </p>
      ))}
    </div>
  );
}