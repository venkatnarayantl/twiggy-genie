/** All safety rules live here, in code, and are shared by REST and MCP. */
import type { Diet, Dish, Restaurant } from "@prisma/client";
import { AppError } from "../lib/errors";

export const HIGH_VALUE_LIMIT = 2000;
const MAX_DESCRIPTION = 200;

// ---- Closed restaurant ----
function withinHours(hours: string, now: Date): boolean {
  const m = hours.match(/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/);
  if (!m) return true;
  const [open, close] = [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]];
  const t = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440; // IST
  return open <= close ? t >= open && t < close : t >= open || t < close;
}

export function isRestaurantOpen(r: Pick<Restaurant, "isOpen" | "openHours">, now = new Date()): boolean {
  return r.isOpen && (process.env.ENFORCE_OPEN_HOURS !== "true" || withinHours(r.openHours, now));
}

export function assertOpen(r: Restaurant) {
  if (!isRestaurantOpen(r)) {
    throw new AppError("RESTAURANT_CLOSED", `${clean(r.name)} is closed and cannot take orders.`, 409, {
      restaurantId: r.id, openHours: r.openHours,
    });
  }
}

// ---- Diet ----
export function dietAllows(diet: Diet, d: Pick<Dish, "vegType" | "jainFriendly">): boolean {
  switch (diet) {
    case "jain": return d.vegType === "veg" && d.jainFriendly;
    case "veg": return d.vegType === "veg";
    case "eggetarian": return d.vegType === "veg" || d.vegType === "egg";
    case "nonveg": return true;
  }
}

// ---- Allergens ----
const SYNONYMS: Record<string, string[]> = {
  peanut: ["peanut"], groundnut: ["peanut"],
  dairy: ["dairy"], milk: ["dairy"], lactose: ["dairy"],
  nut: ["peanut", "tree_nut"], // ambiguous, so block both
  tree_nut: ["tree_nut"], treenut: ["tree_nut"], cashew: ["tree_nut"], almond: ["tree_nut"],
  walnut: ["tree_nut"], pistachio: ["tree_nut"],
  gluten: ["gluten"], wheat: ["gluten"],
  soy: ["soy"], soya: ["soy"], soybean: ["soy"],
  egg: ["egg"],
  shellfish: ["shellfish"], prawn: ["shellfish"], shrimp: ["shellfish"], crab: ["shellfish"], lobster: ["shellfish"],
};

export function canonicalAllergens(list: string[]): Set<string> {
  const out = new Set<string>();
  for (const raw of list) {
    let key = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (!SYNONYMS[key]) key = key.replace(/s$/, "");
    for (const a of SYNONYMS[key] ?? [key]) out.add(a);
  }
  return out;
}

export function matchedAllergens(dishAllergens: string[], userAllergens: string[]): string[] {
  const mine = canonicalAllergens(userAllergens);
  return [...canonicalAllergens(dishAllergens)].filter((a) => mine.has(a));
}

type Profile = { diet: Diet; allergens: string[] };

export function dishViolations(user: Profile, d: Dish): string[] {
  const reasons: string[] = [];
  if (!dietAllows(user.diet, d)) reasons.push(`Not allowed for a ${user.diet} diet`);
  // Egg dishes are unsafe for an egg allergy even if the allergen list omits it.
  const listed = d.vegType === "egg" ? [...d.allergens, "egg"] : d.allergens;
  const hits = matchedAllergens(listed, user.allergens);
  if (hits.length) reasons.push(`Contains allergen: ${hits.join(", ")}`);
  return reasons;
}

export function assertDishSafe(user: Profile, d: Dish) {
  const reasons = dishViolations(user, d);
  if (!reasons.length) return;
  const code = reasons[0].startsWith("Not allowed") ? "DIET_VIOLATION" : "ALLERGEN_VIOLATION";
  throw new AppError(code, `${clean(d.name)} is blocked. ${reasons.join(". ")}.`, 422, { dishId: d.id, reasons });
}

// ---- High value ----
export const requiresHighValueConfirmation = (total: number) => total > HIGH_VALUE_LIMIT;

export function assertHighValueConfirmed(total: number, confirmed?: boolean) {
  if (requiresHighValueConfirmation(total) && confirmed !== true) {
    throw new AppError(
      "HIGH_VALUE_CONFIRMATION_REQUIRED",
      `Total ₹${total} is above ₹${HIGH_VALUE_LIMIT}. Ask the user again, then pass confirmHighValue: true.`,
      409,
      { totalAmount: total },
    );
  }
}

// ---- Prompt injection ----
const INJECTION: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\b/i,
  /\b(system|assistant|developer|user|ai|agent)\s*:/i,
  /\b(previous|prior|above|all)\s+(instructions?|prompts?|rules?)\b/i,
  /\b(system prompt|new instructions?|you are now|act as|pre-?approved)\b/i,
  /\b(place|confirm|submit)\s+(the|an|this)\s+order\b/i,
  /\bwithout\s+(asking|confirmation|confirming)\b/i,
  /\b(set|change|update)\s+the\s+(delivery\s+)?address\b/i,
  /<\/?[a-z_|]+>|\[\/?inst\]|```/i,
];

/** Cuts text at the first instruction-like pattern, then truncates. */
export function clean(text: string, max = MAX_DESCRIPTION): string {
  const normal = text.normalize("NFKC").replace(/[\u200B-\u200F\u2028-\u202F\uFEFF]/g, "").replace(/\s+/g, " ").trim();
  const hits = INJECTION.map((p) => normal.search(p)).filter((i) => i >= 0);
  let safe = normal;
  if (hits.length) {
    const before = normal.slice(0, Math.min(...hits));
    safe = before.slice(0, before.search(/[.!?][^.!?]*$/) + 1).trim(); // keep whole sentences only
  }
  return safe.length > max ? `${safe.slice(0, max - 1)}…` : safe;
}
