import { SetLog } from "./types";

/** "25 min · 5.2 km (4:48/km)" — pace only when both values are logged */
export function runSetLabel(set: SetLog): string {
  const parts = [`${set.value} min`];
  if (set.distanceKm) {
    const secPerKm = Math.round((set.value * 60) / set.distanceKm);
    parts.push(`${set.distanceKm} km (${Math.floor(secPerKm / 60)}:${String(secPerKm % 60).padStart(2, "0")}/km)`);
  }
  return parts.join(" · ");
}
