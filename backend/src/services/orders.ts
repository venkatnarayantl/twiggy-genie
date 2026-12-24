import type { Order, User } from "@prisma/client";
import { createHash } from "node:crypto";
import { prisma, withUserLock } from "../lib/db";
import { AppError } from "../lib/errors";
import { CartRows, loadCart, summarizeCart } from "./cart";
import {
  assertDishSafe, assertHighValueConfirmed, assertOpen, requiresHighValueConfirmation,
} from "./guardrails";
import { startSimulation } from "./orderSimulator";

const CONFIRMATION_TTL_MS = 5 * 60 * 1000;

/** Anything the user approved at preview time. If it changes, the confirmation is void. */
function cartHash(user: User, rows: CartRows): string {
  return createHash("sha256")
    .update(JSON.stringify([
      user.id, user.address, user.city, user.lat, user.lng,
      rows.map((c) => [c.restaurantId, c.dishId, c.quantity, c.dish.price]),
    ]))
    .digest("hex");
}

/** Re-runs every guardrail, since profile or restaurant state may have changed since add_to_cart. */
function assertOrderable(user: User, rows: CartRows) {
  if (!rows.length) throw new AppError("EMPTY_CART", "Your cart is empty.");
  assertOpen(rows[0].restaurant);
  for (const c of rows) assertDishSafe(user, c.dish);
}

export function previewOrder(user: User) {
  return withUserLock(user.id, async (tx) => {
    const rows = await loadCart(tx, user.id);
    assertOrderable(user, rows);
    const cart = summarizeCart(user, rows);
    const requiresConfirm = requiresHighValueConfirmation(cart.totalAmount);
    const confirmation = await tx.orderConfirmation.create({
      data: {
        userId: user.id,
        cartHash: cartHash(user, rows),
        totalAmount: cart.totalAmount,
        requiresHighValueConfirm: requiresConfirm,
        expiresAt: new Date(Date.now() + CONFIRMATION_TTL_MS),
      },
    });
    return {
      ...cart,
      confirmation_id: confirmation.id,
      expiresAt: confirmation.expiresAt.toISOString(),
      requiresHighValueConfirmation: requiresConfirm,
      deliveryAddress: user.address || user.city,
    };
  });
}

export async function placeOrder(user: User, input: { confirmation_id?: string; confirmHighValue?: boolean }) {
  const id = input.confirmation_id;
  if (!id) throw new AppError("CONFIRMATION_REQUIRED", "Call preview_order first and pass its confirmation_id.");

  const order = await withUserLock(user.id, async (tx) => {
    // Scoped by userId: another user's id looks the same as a missing one.
    const c = await tx.orderConfirmation.findFirst({ where: { id, userId: user.id } });
    if (!c) throw new AppError("INVALID_CONFIRMATION", "Unknown confirmation_id.", 404);
    if (c.used) throw new AppError("CONFIRMATION_USED", "This confirmation_id was already used.", 409);
    if (c.expiresAt <= new Date()) {
      throw new AppError("CONFIRMATION_EXPIRED", "Confirmation expired. Preview again.", 410);
    }

    const rows = await loadCart(tx, user.id);
    if (cartHash(user, rows) !== c.cartHash) {
      throw new AppError("CART_CHANGED", "Cart or delivery details changed since preview. Preview again.", 409);
    }
    assertOrderable(user, rows);
    const cart = summarizeCart(user, rows);
    assertHighValueConfirmed(cart.totalAmount, input.confirmHighValue);

    await tx.orderConfirmation.update({ where: { id }, data: { used: true } });
    const created = await tx.order.create({
      data: {
        userId: user.id,
        restaurantId: rows[0].restaurantId,
        items: cart.items,
        totalAmount: cart.totalAmount,
        etaMinutes: cart.etaMinutes!,
      },
    });
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    return created;
  });

  startSimulation(order.id, order.status);
  return orderView(order);
}

export function orderView(o: Order) {
  return {
    orderId: o.id, restaurantId: o.restaurantId, status: o.status as string,
    items: o.items as { dishId: string; name: string; quantity: number; price: number; lineTotal: number }[],
    totalAmount: o.totalAmount, etaMinutes: o.etaMinutes,
    createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  };
}

export async function trackOrder(user: User, orderId: string) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId: user.id } });
  if (!order) throw new AppError("NOT_FOUND", "Order not found.", 404);
  return orderView(order);
}

export async function cancelOrder(user: User, orderId: string) {
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, userId: user.id, status: { in: ["PLACED", "ACCEPTED"] } },
    data: { status: "CANCELLED" },
  });
  const order = await trackOrder(user, orderId);
  if (!count) {
    throw new AppError("CANNOT_CANCEL", `Order is ${order.status}; only PLACED or ACCEPTED can be cancelled.`, 409);
  }
  return order;
}
