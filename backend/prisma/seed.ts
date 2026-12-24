import { readFileSync } from "node:fs";
import path from "node:path";

import { prisma } from "../src/lib/db";

const load = <T>(file: string): T[] =>
  JSON.parse(readFileSync(path.join(__dirname, "..", "data", file), "utf8"));

interface RawRestaurant {
  id: string; name: string; city: string; cuisine: string; description: string;
  lat: number; lng: number; rating: number; open_hours: string; is_open: boolean; price_band: number;
}
interface RawDish {
  id: string; restaurant_id: string; name: string; veg_type: string; jain_friendly: boolean;
  spice_level: number; allergens: string[]; price: number; prep_minutes: number; rating: number;
}

/** Idempotent: bulk-inserts restaurants and dishes by their dataset ids. */
async function main() {
  const restaurants = load<RawRestaurant>("restaurants.json");
  const dishes = load<RawDish>("dishes.json");

  await prisma.restaurant.createMany({
    data: restaurants.map(({ open_hours, is_open, price_band, ...r }) => ({
      ...r,
      openHours: open_hours,
      isOpen: is_open,
      priceBand: price_band,
    })),
    skipDuplicates: true,
  });

  for (let i = 0; i < dishes.length; i += 500) {
    await prisma.dish.createMany({
      data: dishes.slice(i, i + 500).map(({ restaurant_id, veg_type, jain_friendly, spice_level, prep_minutes, ...d }) => ({
        ...d,
        restaurantId: restaurant_id,
        vegType: veg_type,
        jainFriendly: jain_friendly,
        spiceLevel: spice_level,
        prepMinutes: prep_minutes,
      })),
      skipDuplicates: true,
    });
  }

  console.log(`Seeded ${restaurants.length} restaurants and ${dishes.length} dishes`);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());