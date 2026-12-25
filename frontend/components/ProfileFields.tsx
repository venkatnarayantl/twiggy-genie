export interface Profile {
  name?: string;
  address: string;
  city: string;
  diet: string;
  allergens: string;
  budget: number;
}
export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const DIETS = ["veg", "jain", "eggetarian", "nonveg"];
export const splitList = (s: string) =>
  s
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);

export function ProfileFields({
  value,
  onChange,
}: {
  value: Profile;
  onChange: (p: Profile) => void;
}) {
  const set = (k: keyof Profile) => (e: { target: { value: string } }) =>
    onChange({ ...value, [k]: k === "budget" ? Number(e.target.value) : e.target.value });
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-slate-700">
        City
        <select className="field mt-1" value={value.city} onChange={set("city")}>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-medium text-slate-700">
        Address
        <input
          className="field mt-1"
          value={value.address}
          onChange={set("address")}
          maxLength={200}
        />
      </label>
      <label className="block text-xs font-medium text-slate-700">
        Diet
        <select className="field mt-1" value={value.diet} onChange={set("diet")}>
          {DIETS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-medium text-slate-700">
        Allergens (comma separated)
        <input
          className="field mt-1"
          value={value.allergens}
          onChange={set("allergens")}
          placeholder="peanut, dairy"
        />
      </label>
      <label className="block text-xs font-medium text-slate-700">
        Default budget (₹)
        <input
          className="field mt-1"
          type="number"
          min={1}
          value={value.budget}
          onChange={set("budget")}
        />
      </label>
    </div>
  );
}