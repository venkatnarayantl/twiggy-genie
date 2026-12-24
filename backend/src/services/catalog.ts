import type { Dish, Restaurant, User } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../lib/db";
import { AppError } from "../lib/errors";
import { haversineKm, normalizeCity, travelMinutes, userLocation } from "./geo";
import { clean, dietAllows, dishViolations, isRestaurantOpen } from "./guardrails";
import type { searchShape } from "./schemas";

export type SearchFilters = z.infer<z.ZodObject<typeof searchShape>>;

function restaurantView(user: User, r: Restaurant, prepMinutes: number) {
  const from = userLocation(user);
  return {
    id: r.id, name: clean(r.name, 80), city: r.city, cuisine: r.cuisine, description: clean(r.description),
    rating: r.rating, priceBand: r.priceBand, openHours: r.openHours, isOpen: isRestaurantOpen(r),
    distanceKm: Math.round(haversineKm(r, from) * 10) / 10,
    etaMinutes: prepMinutes + travelMinutes(r, from),
  };
}

function dishView(user: User, r: Restaurant, d: Dish) {
  const blockedReasons = dishViolations(user, d);
  return {
    dishId: d.id, name: clean(d.name, 80), price: d.price, vegType: d.vegType, jainFriendly: d.jainFriendly,
    spiceLevel: d.spiceLevel, allergens: d.allergens, rating: d.rating, prepMinutes: d.prepMinutes,
    etaMinutes: d.prepMinutes + travelMinutes(r, userLocation(user)),
    allowed: blockedReasons.length === 0, blockedReasons,
  };
}

/** Returns only restaurants with at least one dish that is safe for this user and matches the filters. */
export async function searchRestaurants(user: User, f: SearchFilters) {
  const city = f.city ? normalizeCity(f.city) : user.city;
  if (!city) throw new AppError("UNKNOWN_CITY", `We do not deliver in ${f.city}.`);

  const rows = await prisma.restaurant.findMany({
    where: {
      city,
      cuisine: f.cuisine ? { equals: f.cuisine.trim(), mode: "insensitive" } : undefined,
      rating: f.minRating != null ? { gte: f.minRating } : undefined,
    },
    include: { dishes: true },
  });

  const results = rows.flatMap(({ dishes, ...r }) => {
    const matches = dishes
      .filter(
        (d) =>
          dishViolations(user, d).length === 0 &&
          (!f.diet || dietAllows(f.diet, d)) &&
          (f.maxPrice == null || d.price <= f.maxPrice) &&
          (f.minSpice == null || d.spiceLevel >= f.minSpice) &&
          (!f.query || d.name.toLowerCase().includes(f.query.trim().toLowerCase())),
      )
      .map((d) => dishView(user, r, d))
      .filter((d) => f.maxEta == null || d.etaMinutes <= f.maxEta)
      .sort((a, b) => b.rating - a.rating || a.price - b.price);
    if (!matches.length) return [];
    const fastest = Math.min(...matches.map((d) => d.prepMinutes));
    return [{ ...restaurantView(user, r, fastest), matchingDishes: matches.slice(0, 3) }];
  });

  results.sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || b.rating - a.rating || a.etaMinutes - b.etaMinutes);
  return { restaurants: results.slice(0, f.limit) };
}

export async function getMenu(user: User, restaurantId: string) {
  const found = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: { dishes: { orderBy: { id: "asc" } } },
  });
  if (!found) throw new AppError("NOT_FOUND", "Restaurant not found.", 404);
  const { dishes, ...r } = found;
  const fastest = dishes.length ? Math.min(...dishes.map((d) => d.prepMinutes)) : 0;
  return { restaurant: restaurantView(user, r, fastest), dishes: dishes.map((d) => dishView(user, r, d)) };
}
