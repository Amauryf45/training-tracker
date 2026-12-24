import { SessionLog, SetLog } from "./types";

/** "4:40" from seconds per kilometre */
export function formatPace(secPerKm: number): string {
  const sec = Math.round(secPerKm);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** Seconds per kilometre from "4:40", "4.40", "4,40", "4'40" or "440"; undefined while incomplete */
export function parsePace(text: string): number | undefined {
  const t = text.trim();
  let min: number, sec: number;
  const parts = t.split(/[:.,'’]/);
  if (parts.length === 2 && /^\d{1,2}$/.test(parts[0]) && /^\d{1,2}$/.test(parts[1])) {
    min = Number(parts[0]);
    sec = parts[1].length === 1 ? Number(parts[1]) * 10 : Number(parts[1]);
  } else if (/^\d$/.test(t)) {
    min = Number(t); sec = 0;
  } else if (/^\d{3,4}$/.test(t)) {
    min = Number(t.slice(0, -2)); sec = Number(t.slice(-2));
  } else return undefined;
  if (sec >= 60 || min < 2 || min > 15) return undefined;
  return min * 60 + sec;
}

/** A number typed with a comma or a dot; "56:30" reads as minutes and seconds */
export function parseNumber(text: string): number {
  const t = text.trim().replace(",", ".");
  const clock = /^(\d+):(\d{1,2})$/.exec(t);
  if (clock) return Math.round((Number(clock[1]) + Number(clock[2]) / 60) * 100) / 100;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : 0;
}

/** Distance covered in `minutes` at `secPerKm` */
export const distanceAtPace = (minutes: number, secPerKm: number) => Math.round(((minutes * 60) / secPerKm) * 1000) / 1000;

/** "25 min · 5.2 km (4:48/km)" — pace only when both values are logged */
export function runSetLabel(set: SetLog): string {
  const parts = [`${set.value} min`];
  if (set.distanceKm) {
    parts.push(`${Math.round(set.distanceKm * 100) / 100} km (${formatPace((set.value * 60) / set.distanceKm)}/km)`);
  }
  return parts.join(" · ");
}

/** A session saved with no working set: a note explaining why it did not happen */
export function isSkipped(session: SessionLog): boolean {
  return !session.exercises.some((e) => e.tag !== "prehab" && e.sets.length > 0);
}
