export interface Profile {
  name?: string; address: string; city: string; diet: string; allergens: string; budget: number;
}
export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const DIETS = ["veg", "jain", "eggetarian", "nonveg"];
export const splitList = (s: string) => s.split(",").map((a) => a.trim()).filter(Boolean);

export function ProfileFields({ value, onChange }: { value: Profile; onChange: (p: Profile) => void }) {
  const set = (k: keyof Profile) => (e: { target: { value: string } }) =>
    onChange({ ...value, [k]: k === "budget" ? Number(e.target.value) : e.target.value });
  return (
    <>
      <label className="block text-xs">City
        <select className="field" value={value.city} onChange={set("city")}>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="block text-xs">Address
        <input className="field" value={value.address} onChange={set("address")} maxLength={200} />
      </label>
      <label className="block text-xs">Diet
        <select className="field" value={value.diet} onChange={set("diet")}>
          {DIETS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </label>
      <label className="block text-xs">Allergens (comma separated)
        <input className="field" value={value.allergens} onChange={set("allergens")} placeholder="peanut, dairy" />
      </label>
      <label className="block text-xs">Default budget (₹)
        <input className="field" type="number" min={1} value={value.budget} onChange={set("budget")} />
      </label>
    </>
  );
}
