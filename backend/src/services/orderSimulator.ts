import type { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/db";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

export function startSimulation(orderId: string, status: OrderStatus) {
  const next = NEXT[status];
  if (!next) return;
  const timer = setTimeout(async () => {
    try {
      // Conditional update: a cancelled order never advances.
      const { count } = await prisma.order.updateMany({
        where: { id: orderId, status },
        data: { status: next },
      });
      if (count) startSimulation(orderId, next);
    } catch (e) {
      console.error(`Simulator failed for order ${orderId}`, e);
      startSimulation(orderId, status);
    }
  }, Number(process.env.SIM_INTERVAL_MS) || 12_000);
  timer.unref();
}

/** Picks up in-flight orders after a restart. */
export async function resumeSimulations() {
  const open = await prisma.order.findMany({
    where: { status: { notIn: ["DELIVERED", "CANCELLED"] } },
    select: { id: true, status: true },
  });
  for (const o of open) startSimulation(o.id, o.status);
}
