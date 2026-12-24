import { SkillTag } from "./types";
import { parseDateStr } from "./dates";
import { RUN_PLAN_END, runsOfWeek } from "./run-plan";

/** What the calendar suggests for a day. `template` makes the card startable. */
export interface PlannedSession {
  label: string;
  tags: SkillTag[];
  template?: string;
}

export interface Block {
  name: string;
  short: string;
  /** Inclusive YYYY-MM-DD */
  start: string;
  end: string;
  /** Recurring plan by weekday (0 = Sunday) */
  byWeekday?: Record<number, PlannedSession>;
  /** One-off plan by date, wins over byWeekday; null clears that day */
  byDate?: Record<string, PlannedSession | null>;
  /** Weeks already done before a pause, so the week count carries on (S2 after a light week) */
  weekOffset?: number;
}

const bloc2Week: Record<number, PlannedSession> = {
  1: { label: "Tirage — Volume", tags: ["fl"], template: "b2-pull-vol" },
  2: { label: "Poussée — Volume", tags: ["hspu"], template: "b2-push-vol" },
  4: { label: "Tirage — Intensité", tags: ["fl"], template: "b2-pull-int" },
  5: { label: "Poussée — Intensité", tags: ["hspu"], template: "b2-push-int" },
};

const force: PlannedSession = { label: "Force lestée", tags: ["acc"] };

export const blocks: Block[] = [
  {
    name: "Bloc 1 — Reset fondation",
    short: "Bloc 1",
    start: "2026-09-07",
    end: "2026-10-19",
    byWeekday: {
      1: { label: "Tirage + Flag (Volume)", tags: ["fl", "flag"] },
      2: { label: "Poussée + Équilibre (Volume)", tags: ["hspu"] },
      4: { label: "Tirage + Flag (Intensité)", tags: ["fl", "flag"] },
      5: { label: "Poussée (Intensité)", tags: ["hspu"] },
    },
  },
  {
    name: "Deload — Tests",
    short: "Deload",
    start: "2026-10-20",
    end: "2026-10-21",
    byDate: {
      "2026-10-20": { label: "Deload Test (FL + HSPU)", tags: ["fl", "hspu"] },
    },
  },
  {
    name: "Bloc Force — Tractions & Dips lestés",
    short: "Force",
    start: "2026-10-22",
    end: "2026-11-12",
    byDate: {
      "2026-10-22": force,
      "2026-10-23": force,
      "2026-10-26": force,
      "2026-10-28": force,
      "2026-10-30": force,
      "2026-11-02": force,
      "2026-11-05": force,
      "2026-11-09": force,
      "2026-11-11": force,
    },
  },
  {
    name: "Vacances — Mobilité",
    short: "Vacances",
    start: "2026-11-13",
    end: "2026-12-06",
  },
  {
    name: "Semaine de reprise — tranquille",
    short: "Reprise",
    start: "2026-12-07",
    end: "2026-12-13",
    byDate: {
      "2026-12-07": { label: "Reprise — Tirage léger", tags: ["fl"], template: "restart-pull" },
      "2026-12-08": { label: "Reprise — Poussée légère", tags: ["hspu"], template: "restart-push" },
      "2026-12-11": { label: "Optionnel — Bonus Skill & Mobilité", tags: ["fl", "hspu"], template: "bonus" },
    },
  },
  {
    name: "Bloc 2 — FL + HSPU (RPE 8 max)",
    short: "Bloc 2",
    start: "2026-12-14",
    end: "2026-12-20",
    byWeekday: bloc2Week,
    // Busy week: run Tue, climbing Wed, push before pull so pulling gets 48 h after climbing
    byDate: {
      "2026-12-14": null,
      "2026-12-15": null,
      "2026-12-16": { label: "Escalade", tags: ["climb"], template: "climb" },
      "2026-12-17": bloc2Week[2],
      "2026-12-18": bloc2Week[1],
    },
  },
  {
    name: "Semaine légère — Noël (RPE 7)",
    short: "Légère",
    start: "2026-12-21",
    end: "2026-12-27",
    // No fixed days this week; these two were added once the days were known
    byDate: {
      "2026-12-24": bloc2Week[4],
      "2026-12-25": bloc2Week[5],
    },
  },
  {
    name: "Bloc 2 — FL + HSPU (RPE 8 max)",
    short: "Bloc 2",
    start: "2026-12-28",
    end: "2027-01-17",
    weekOffset: 1,
    byWeekday: bloc2Week,
  },
  {
    name: "Bloc 2 — Deload + Tests",
    short: "Deload",
    start: "2027-01-18",
    end: "2027-01-24",
    byWeekday: {
      1: { label: "Deload Tirage + test FL", tags: ["fl"] },
      2: { label: "Deload Poussée + test HSPU", tags: ["hspu"] },
    },
  },
];

export const PROGRAM_START = blocks[0].start;
const lastBlockEnd = blocks[blocks.length - 1].end;
export const PROGRAM_END = RUN_PLAN_END > lastBlockEnd ? RUN_PLAN_END : lastBlockEnd;

export function blockFor(date: string): Block | undefined {
  return blocks.find((b) => date >= b.start && date <= b.end);
}

/** Everything planned on a date: the gym block's session, then the running plan's run */
export function plannedFor(date: string): PlannedSession[] {
  const planned: PlannedSession[] = [];
  const block = blockFor(date);
  const gym = block?.byDate && date in block.byDate ? block.byDate[date] : block?.byWeekday?.[parseDateStr(date).getDay()];
  if (gym) planned.push(gym);
  const plannedRun = runsOfWeek(date).find((r) => r.date === date);
  if (plannedRun) planned.push({ label: plannedRun.template.label, tags: ["run"], template: plannedRun.template.id });
  return planned;
}

/** 1-based week index of `monday` within the block */
export function blockWeek(block: Block, monday: string): number {
  const ms = parseDateStr(monday).getTime() - parseDateStr(block.start).getTime();
  return Math.max(1, Math.floor(ms / (7 * 24 * 3600 * 1000)) + 1) + (block.weekOffset ?? 0);
}

/** "S2" for blocks longer than a week, or split around a pause; undefined for one-week blocks */
export function blockWeekLabel(block: Block, monday: string): string | undefined {
  const split = blocks.filter((b) => b.name === block.name).length > 1;
  const multiWeek = parseDateStr(block.end).getTime() - parseDateStr(block.start).getTime() >= 7 * 24 * 3600 * 1000;
  return split || multiWeek ? `S${blockWeek(block, monday)}` : undefined;
}
