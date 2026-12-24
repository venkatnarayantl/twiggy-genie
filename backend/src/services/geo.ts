const CITIES: Record<string, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
};
const ALIASES: Record<string, string> = {
  bangalore: "Bengaluru", bombay: "Mumbai", "new delhi": "Delhi", madras: "Chennai", poona: "Pune",
};
const AVG_SPEED_KMPH = 25;

export const CITY_NAMES = Object.keys(CITIES);

export function normalizeCity(input: string): string | undefined {
  const key = input.trim().toLowerCase();
  return ALIASES[key] ?? CITY_NAMES.find((c) => c.toLowerCase() === key);
}

type Point = { lat: number; lng: number };

/** The user's saved coordinates, else their city centre. */
export function userLocation(u: { city: string; lat: number | null; lng: number | null }): Point {
  return u.lat != null && u.lng != null ? { lat: u.lat, lng: u.lng } : (CITIES[u.city] ?? CITIES.Bengaluru);
}

export function haversineKm(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const travelMinutes = (a: Point, b: Point) => Math.ceil((haversineKm(a, b) / AVG_SPEED_KMPH) * 60);
