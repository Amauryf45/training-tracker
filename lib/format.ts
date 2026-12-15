import { SessionLog, SetLog } from "./types";

/** "25 min · 5.2 km (4:48/km)" — pace only when both values are logged */
export function runSetLabel(set: SetLog): string {
  const parts = [`${set.value} min`];
  if (set.distanceKm) {
    const secPerKm = Math.round((set.value * 60) / set.distanceKm);
    parts.push(`${set.distanceKm} km (${Math.floor(secPerKm / 60)}:${String(secPerKm % 60).padStart(2, "0")}/km)`);
  }
  return parts.join(" · ");
}

/** A session saved with no working set: a note explaining why it did not happen */
export function isSkipped(session: SessionLog): boolean {
  return !session.exercises.some((e) => e.tag !== "prehab" && e.sets.length > 0);
}
