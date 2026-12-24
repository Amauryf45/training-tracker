import { kv } from "@vercel/kv";
import { distanceAtPace } from "./format";
import { SessionLog } from "./types";

/**
 * One-off repair, December 2026: on two runs the pace was typed into the kilometre field
 * ("450" for 4:50/km) and decimals were lost ("105" for 10.5 km).
 * Each fix applies only while the stored value is still the wrong one, so it runs once.
 */
const RUN_FIXES: { id: string; exerciseId: string; set: number; wrongKm: number; km: (minutes: number) => number }[] = [
  { id: "run-q-w3-1798029861523", exerciseId: "r-main", set: 0, wrongKm: 450, km: (min) => distanceAtPace(min, 290) },
  { id: "run-q-w3-1798029861523", exerciseId: "r-main", set: 1, wrongKm: 446, km: (min) => distanceAtPace(min, 286) },
  { id: "run-q-w3-1798029861523", exerciseId: "r-main", set: 2, wrongKm: 44, km: (min) => distanceAtPace(min, 280) },
  { id: "run-q-w3-1798029861523", exerciseId: "r-total", set: 0, wrongKm: 105, km: () => 10.5 },
  { id: "run-easy-1797837029371", exerciseId: "r-main", set: 0, wrongKm: 65, km: () => 6.5 },
];

let done: Promise<void> | undefined;

async function repair(): Promise<void> {
  for (const id of new Set(RUN_FIXES.map((f) => f.id))) {
    const session = await kv.get<SessionLog>(`session:${id}`);
    if (!session) continue;
    let changed = false;
    for (const fix of RUN_FIXES.filter((f) => f.id === id)) {
      const set = session.exercises.find((e) => e.exerciseId === fix.exerciseId)?.sets[fix.set];
      if (set?.distanceKm !== fix.wrongKm) continue;
      set.distanceKm = fix.km(set.value);
      changed = true;
    }
    if (changed) await kv.set(`session:${id}`, session);
  }
}

/** Runs the repair once per server instance; a failure is retried on the next call */
export function repairRunDistances(): Promise<void> {
  done ??= repair().catch(() => { done = undefined; });
  return done;
}
