import type { User } from "@prisma/client";
import { prisma, Tx, withUserLock } from "../lib/db";
import { AppError } from "../lib/errors";
import { travelMinutes, userLocation } from "./geo";
import { assertDishSafe, assertOpen, clean } from "./guardrails";

export const loadCart = (tx: Tx, userId: string) =>
  tx.cartItem.findMany({
    where: { userId },
    include: { dish: true, restaurant: true },
    orderBy: { dishId: "asc" },
  });

export type CartRows = Awaited<ReturnType<typeof loadCart>>;

export function summarizeCart(user: User, rows: CartRows) {
  const restaurant = rows[0]?.restaurant;
  const items = rows.map((c) => ({
    dishId: c.dishId, name: clean(c.dish.name, 80), quantity: c.quantity,
    price: c.dish.price, lineTotal: c.dish.price * c.quantity,
  }));
  const totalAmount = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const warnings: string[] = [];
  if (restaurant && restaurant.city !== user.city) {
    warnings.push(`This restaurant is in ${restaurant.city} but the delivery city is ${user.city}.`);
  }
  if (totalAmount > user.budget) warnings.push(`Total is above the default budget of ₹${user.budget}.`);
  return {
    restaurantId: restaurant?.id ?? null,
    restaurantName: restaurant ? clean(restaurant.name, 80) : null,
    items,
    totalAmount,
    budget: user.budget,
    overBudget: totalAmount > user.budget,
    etaMinutes: restaurant
      ? Math.max(...rows.map((c) => c.dish.prepMinutes)) + travelMinutes(restaurant, userLocation(user))
      : null,
    warnings,
  };
}

export const viewCart = async (user: User) => summarizeCart(user, await loadCart(prisma, user.id));

export function addToCart(
  user: User,
  input: { dishId: string; quantity: number; mode: "add" | "set"; replaceCart: boolean },
) {
  const { dishId, quantity, mode, replaceCart } = input;
  return withUserLock(user.id, async (tx) => {
    const key = { userId_dishId: { userId: user.id, dishId } };
    if (quantity === 0) {
      if (mode !== "set") throw new AppError("INVALID_QUANTITY", "Use mode 'set' with quantity 0 to remove.");
      await tx.cartItem.deleteMany({ where: { userId: user.id, dishId } });
      return summarizeCart(user, await loadCart(tx, user.id));
    }

    const dish = await tx.dish.findUnique({ where: { id: dishId }, include: { restaurant: true } });
    if (!dish) throw new AppError("NOT_FOUND", "Dish not found.", 404);
    assertOpen(dish.restaurant);
    assertDishSafe(user, dish);

    const other = await tx.cartItem.findFirst({
      where: { userId: user.id, restaurantId: { not: dish.restaurantId } },
    });
    if (other) {
      if (!replaceCart) {
        throw new AppError(
          "CART_RESTAURANT_CONFLICT",
          "The cart has items from another restaurant. Ask the user, then retry with replaceCart: true.",
          409,
          { cartRestaurantId: other.restaurantId },
        );
      }
      await tx.cartItem.deleteMany({ where: { userId: user.id } });
    }

    const existing = await tx.cartItem.findUnique({ where: key });
    const next = mode === "add" ? (existing?.quantity ?? 0) + quantity : quantity;
    if (next > 50) throw new AppError("INVALID_QUANTITY", "Maximum 50 of one dish.");
    await tx.cartItem.upsert({
      where: key,
      create: { userId: user.id, dishId, restaurantId: dish.restaurantId, quantity: next },
      update: { quantity: next },
    });
    return summarizeCart(user, await loadCart(tx, user.id));
  });
}

export function removeFromCart(user: User, dishId: string) {
  return withUserLock(user.id, async (tx) => {
    const { count } = await tx.cartItem.deleteMany({ where: { userId: user.id, dishId } });
    if (!count) throw new AppError("NOT_FOUND", "Dish is not in your cart.", 404);
    return summarizeCart(user, await loadCart(tx, user.id));
  });
}
