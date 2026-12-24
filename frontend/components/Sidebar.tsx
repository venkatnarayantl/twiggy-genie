"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Cart } from "@/lib/tools";
import { CartLines } from "./ToolTrace";

const STEPS = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
interface Order { orderId: string; status: string; totalAmount: number; etaMinutes: number }

export function Sidebar({ token, orderId, refreshKey, onStatus }: {
  token: string; orderId: string | null; refreshKey: string; onStatus: (message: string) => void;
}) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const notify = useRef(onStatus);
  notify.current = onStatus;

  useEffect(() => {
    let live = true;
    api<Cart>("/api/cart", token).then((c) => live && setCart(c)).catch(() => {});
    return () => { live = false; };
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
      } catch { /* retry on the next tick */ }
      if (live) timer = setTimeout(poll, 4000);
    }
    poll();
    return () => { live = false; clearTimeout(timer); };
    // refreshKey: re-read at once after tools such as cancel_order
  }, [token, orderId, refreshKey]);

  const at = order ? STEPS.indexOf(order.status) : -1;
  return (
    <aside className="space-y-3">
      <section className="card">
        <h2 className="mb-2 font-semibold">Live cart</h2>
        {cart?.items.length ? <CartLines cart={cart} /> : <p className="text-sm text-slate-500">Your cart is empty.</p>}
      </section>
      {order && (
        <section className="card text-sm">
          <h2 className="font-semibold">Order · ₹{order.totalAmount}</h2>
          <p className="mb-2 text-xs text-slate-500">{order.orderId.slice(0, 8)} · ETA {order.etaMinutes} min</p>
          {order.status === "CANCELLED" ? <p className="text-red-600">Cancelled</p> : (
            <ol className="space-y-1">
              {STEPS.map((s, i) => (
                <li key={s} className={i <= at ? "font-semibold text-green-700" : "text-slate-400"}>
                  {i <= at ? "●" : "○"} {s.replaceAll("_", " ")}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </aside>
  );
}
