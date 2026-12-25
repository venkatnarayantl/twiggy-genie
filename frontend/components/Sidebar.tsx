"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Cart } from "@/lib/tools";
import { CartLines } from "./ToolTrace";

const STEPS = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
interface Order {
  orderId: string;
  status: string;
  totalAmount: number;
  etaMinutes: number;
}

export function Sidebar({
  token,
  orderId,
  refreshKey,
  onStatus,
}: {
  token: string;
  orderId: string | null;
  refreshKey: string;
  onStatus: (message: string) => void;
}) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const notify = useRef(onStatus);
  notify.current = onStatus;

  useEffect(() => {
    let live = true;
    api<Cart>("/api/cart", token)
      .then((c) => live && setCart(c))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [token, refreshKey]);

  useEffect(() => {
    setOrder(null);
    if (!orderId) return;
    let live = true;
    let last = "";
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const o = await api<Order>(`/api/orders/${orderId}`, token);
        if (!live) return;
        setOrder(o);
        if (last && o.status !== last) notify.current(`Order update: ${o.status.replaceAll("_", " ")}`);
        last = o.status;
        if (o.status === "DELIVERED" || o.status === "CANCELLED") return;
      } catch {
        /* retry on the next tick */
      }
      if (live) timer = setTimeout(poll, 4000);
    }
    poll();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [token, orderId, refreshKey]);

  const at = order ? STEPS.indexOf(order.status) : -1;
  return (
    <aside className="space-y-3">
      <section key={cart?.totalAmount ?? 0} className="card rise border-sky-100 bg-white">
        <h2 className="mb-2 flex items-center justify-between font-semibold text-slate-900">
          Live cart
          {!!cart?.items.length && (
            <span className="rounded-full bg-blue-600 px-2 text-xs text-white">
              {cart.items.reduce((n, i) => n + i.quantity, 0)}
            </span>
          )}
        </h2>
        {cart?.items.length ? (
          <CartLines cart={cart} />
        ) : (
          <div className="py-3 text-center text-sm text-slate-500">Your cart is empty.</div>
        )}
      </section>
      {order && (
        <section className="card rise border-sky-100 bg-white text-sm">
          <h2 className="font-semibold text-slate-900">Order · ₹{order.totalAmount}</h2>
          <p className="mb-2 text-xs text-slate-500">
            {order.orderId.slice(0, 8)} · ETA {order.etaMinutes} min
          </p>
          {order.status === "CANCELLED" ? (
            <p className="text-red-600">Cancelled</p>
          ) : (
            <>
              <div className="relative mb-3 mt-2 h-2 overflow-hidden rounded-full bg-sky-100">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-1000"
                  style={{ width: `${(Math.max(at, 0) / (STEPS.length - 1)) * 100}%` }}
                />
              </div>
              <ol className="space-y-1.5">
                {STEPS.map((s, i) => (
                  <li
                    key={s}
                    aria-current={i === at ? "step" : undefined}
                    className={
                      i === at
                        ? "flex items-center gap-2 rounded-lg bg-sky-100 px-2.5 py-1 font-semibold text-blue-900"
                        : i < at
                          ? "flex items-center gap-2 px-2.5 text-emerald-700"
                          : "flex items-center gap-2 px-2.5 text-slate-400"
                    }
                  >
                    <span className={i === at ? "h-2 w-2 animate-ping rounded-full bg-blue-600" : ""}>
                      {i < at ? "✓" : i === at ? "" : "○"}
                    </span>
                    <span>{s.replaceAll("_", " ")}</span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </aside>
  );
}