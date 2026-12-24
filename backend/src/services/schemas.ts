/** Zod schemas shared by REST validation and MCP tool input/output. */
import { z } from "zod";
import { CITY_NAMES, normalizeCity } from "./geo";

export const dietSchema = z.enum(["veg", "jain", "eggetarian", "nonveg"]);
export const citySchema = z.string().transform((v, ctx) => {
  const city = normalizeCity(v);
  if (!city) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `City must be one of ${CITY_NAMES.join(", ")}` });
    return z.NEVER;
  }
  return city;
});

export const searchShape = {
  city: z.string().optional().describe("Defaults to the user's city"),
  cuisine: z.string().optional(),
  diet: dietSchema.optional().describe("Can only tighten the user's profile diet, never loosen it"),
  maxPrice: z.coerce.number().positive().optional().describe("Max price of a dish in rupees"),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxEta: z.coerce.number().positive().optional().describe("Max delivery time in minutes"),
  minSpice: z.coerce.number().int().min(1).max(5).optional(),
  query: z.string().max(80).optional().describe("Dish name contains, e.g. 'biryani'"),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};

export const addItemShape = {
  dishId: z.string().min(1),
  quantity: z.number().int().min(0).max(50).default(1),
  mode: z.enum(["add", "set"]).default("add").describe("'set' replaces the quantity; set 0 removes the dish"),
  replaceCart: z.boolean().default(false).describe("Clear items from another restaurant first. Ask the user before using."),
};

export const placeShape = {
  confirmation_id: z.string().min(1).describe("From preview_order"),
  confirmHighValue: z.boolean().optional().describe("Only after the user separately confirms a total above ₹2,000"),
};

const dishOut = z.object({
  dishId: z.string(), name: z.string(), price: z.number(), vegType: z.string(), jainFriendly: z.boolean(),
  spiceLevel: z.number(), allergens: z.array(z.string()), rating: z.number(), prepMinutes: z.number(),
  etaMinutes: z.number(), allowed: z.boolean(), blockedReasons: z.array(z.string()),
});
const restaurantOut = z.object({
  id: z.string(), name: z.string(), city: z.string(), cuisine: z.string(), description: z.string(),
  rating: z.number(), priceBand: z.number(), openHours: z.string(), isOpen: z.boolean(),
  distanceKm: z.number(), etaMinutes: z.number(),
});
const lineOut = z.object({
  dishId: z.string(), name: z.string(), quantity: z.number(), price: z.number(), lineTotal: z.number(),
});

export const searchOut = z.object({
  restaurants: z.array(restaurantOut.extend({ matchingDishes: z.array(dishOut) })),
});
export const menuOut = z.object({ restaurant: restaurantOut, dishes: z.array(dishOut) });
export const cartOut = z.object({
  restaurantId: z.string().nullable(), restaurantName: z.string().nullable(), items: z.array(lineOut),
  totalAmount: z.number(), budget: z.number(), overBudget: z.boolean(), etaMinutes: z.number().nullable(),
  warnings: z.array(z.string()),
});
export const previewOut = cartOut.extend({
  confirmation_id: z.string(), expiresAt: z.string(), requiresHighValueConfirmation: z.boolean(),
  deliveryAddress: z.string(),
});
export const orderOut = z.object({
  orderId: z.string(), restaurantId: z.string(), status: z.string(), items: z.array(lineOut),
  totalAmount: z.number(), etaMinutes: z.number(), createdAt: z.string(), updatedAt: z.string(),
});
