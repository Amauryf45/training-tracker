import { DayRoutine, ExerciseDef } from "./types";
import { addDays, mondayOf } from "./dates";

/**
 * 12-week 10 km plan (goal: clean sub-45, i.e. 4:30/km on real distance).
 * Two planned runs a week: Wednesday = quality, Sunday = long easy.
 * Paces are for real distance: until the phone GPS is calibrated, go by effort.
 */
export const RUN_PLAN_NAME = "Plan 10 km — objectif sub-45";
export const RUN_PLAN_START = "2026-12-07"; // Monday of week 1
export const RUN_PLAN_WEEKS = 12;
export const RUN_PLAN_END = addDays(RUN_PLAN_START, RUN_PLAN_WEEKS * 7 - 1);

const EASY_CUE = "Allure facile : tu peux parler en phrases complètes (~5:45-6:15/km réel). Si tu ne peux pas, ralentis.";
const TEMPO_CUE = "Tempo = « confortablement dur » : quelques mots seulement, une allure tenable ~1h en course (~4:50/km réel).";
const HARD_CUE = "Dur mais contrôlé (~4:30-4:35/km réel). Tu finis en pouvant faire une répétition de plus.";
const GOAL_CUE = "Allure objectif : 4:30/km réel, idéalement sur piste. Régulier, pas plus vite.";

const run = (id: string, name: string, prescription: string, note: string, rest = ""): ExerciseDef =>
  ({ id, name, tag: "run", prescription, rest, note, type: "run" });
const check = (id: string, name: string, prescription: string, note?: string): ExerciseDef =>
  ({ id, name, tag: "prehab", prescription, rest: "", note, type: "time" });

const warmup = check("r-warmup", "Footing d'échauffement", "10-15 min", "Très facile, puis 2-3 accélérations progressives.");
const cooldown = check("r-cooldown", "Retour au calme", "5-10 min", "Footing très lent.");
const strides = check("r-strides", "Lignes droites", "6 × 20s", "Rapide et relâché, retour en marchant. Pas un sprint.");
const total = run("r-total", "Total de la sortie", "durée + distance", "Une seule ligne : durée totale et distance (appli ou montre).");

interface Quality { label: string; focus: string; main: ExerciseDef[]; easy?: boolean }

const tempoReps = (reps: number, min: number): Quality => ({
  label: `Tempo ${reps} × ${min} min`,
  focus: "Seuil — relever la vitesse tenable longtemps",
  main: [run("r-main", "Tempo", `${reps} × ${min} min`, `${TEMPO_CUE} Une ligne par répétition.`, "2 min")],
});
const hardReps = (reps: number): Quality => ({
  label: `Intervalles ${reps} × 4 min`,
  focus: "VO2max — agrandir le moteur",
  main: [run("r-main", "Intervalles durs", `${reps} × 4 min`, `${HARD_CUE} Récup : 3 min de footing lent.`, "3 min")],
});
const goalReps = (reps: number, km: number, rest: string): Quality => ({
  label: `Allure 10 km — ${reps} × ${km} km`,
  focus: "Spécifique — rendre 4:30/km familier",
  main: [run("r-main", "Allure objectif 4:30/km", `${reps} × ${km} km`, `${GOAL_CUE} Note minutes (4.5 = 4 min 30) et km par répétition.`, rest)],
});
const easyDay = (min: number): Quality => ({
  label: `Footing facile ${min} min`,
  focus: "Semaine allégée — récupérer",
  easy: true,
  main: [run("r-main", "Footing facile", `${min} min`, EASY_CUE)],
});

const QUALITY: Quality[] = [
  tempoReps(3, 8), tempoReps(2, 12), tempoReps(3, 10), easyDay(40),
  hardReps(4),
  { label: "Tempo continu 25 min", focus: "Seuil — relever la vitesse tenable longtemps", main: [run("r-main", "Tempo continu", "25 min", TEMPO_CUE)] },
  hardReps(5), easyDay(40),
  goalReps(5, 1, "2 min"), goalReps(3, 2, "3 min"), goalReps(2, 3, "4 min"), easyDay(30),
];

/** Sunday long run minutes; `tempoFinish` = last minutes at tempo */
const LONG: { min: number; tempoFinish?: number }[] = [
  { min: 50 }, { min: 55 }, { min: 60 }, { min: 50 },
  { min: 65 }, { min: 70, tempoFinish: 10 }, { min: 75, tempoFinish: 10 }, { min: 60 },
  { min: 70 }, { min: 70 }, { min: 60 }, { min: 0 },
];

function qualityTemplate(week: number): DayRoutine {
  const q = QUALITY[week - 1];
  return {
    id: `run-q-w${week}`,
    label: `Run S${week} — ${q.label}`,
    focus: q.focus,
    tags: ["run"],
    sections: q.easy
      ? [{ title: "Sortie", tag: "run", exercises: [...q.main, strides] }]
      : [
          { title: "Échauffement", tag: "prehab", exercises: [warmup] },
          { title: "Séance", tag: "run", exercises: q.main },
          { title: "Fin de séance", tag: "run", exercises: [cooldown, total] },
        ],
  };
}

function longTemplate(week: number): DayRoutine {
  const id = `run-long-w${week}`;
  if (week === RUN_PLAN_WEEKS) {
    return {
      id,
      label: `Run S${week} — Test 10 km`,
      focus: "Objectif : moins de 45:00 sur une distance réelle",
      tags: ["run"],
      sections: [
        { title: "Échauffement", tag: "prehab", exercises: [warmup] },
        { title: "Test", tag: "run", exercises: [run("r-main", "10 km chrono", "10 km — objectif < 45:00", "Piste (25 tours) ou course officielle, pour une distance fiable. Départ à 4:30/km, pas plus vite : accélère seulement après le 7e km.")] },
        { title: "Fin de séance", tag: "prehab", exercises: [cooldown] },
      ],
    };
  }
  const { min, tempoFinish } = LONG[week - 1];
  const main = [run("r-main", "Sortie longue facile", `${min} min`, `${EASY_CUE} Pas plus de 10 % de plus que ta plus longue sortie des 30 derniers jours.`)];
  if (tempoFinish) main.push(run("r-finish", "Final au tempo", `${tempoFinish} dernières min`, `Compris dans les ${min} min. ${TEMPO_CUE}`));
  return {
    id,
    label: `Run S${week} — Sortie longue ${min} min`,
    focus: "Endurance — tout en aisance respiratoire",
    tags: ["run"],
    sections: [{ title: "Sortie", tag: "run", exercises: main }],
  };
}

/** Optional third run, startable on any day */
export const easyRunTemplate: DayRoutine = {
  id: "run-easy",
  label: "Run bonus — Footing facile",
  focus: "3e run optionnel — du volume facile en plus",
  tags: ["run"],
  sections: [
    {
      title: "Sortie",
      tag: "run",
      exercises: [
        run("r-main", "Footing facile", "35-45 min", `Objectif du plan : 10 km en moins de 45 min. Ce run ajoute du volume sans fatigue : c'est lui qui rend les deux autres plus efficaces, à condition de rester vraiment facile. ${EASY_CUE} Évite la veille de la séance du mercredi.`),
        strides,
      ],
    },
  ],
};

const weeks = Array.from({ length: RUN_PLAN_WEEKS }, (_, i) => i + 1);
export const runTemplates: DayRoutine[] = [...weeks.flatMap((w) => [qualityTemplate(w), longTemplate(w)]), easyRunTemplate];

/** 1-based plan week containing `date`, or undefined outside the plan */
export function runWeekOf(date: string): number | undefined {
  if (date < RUN_PLAN_START || date > RUN_PLAN_END) return undefined;
  const days = Math.round((new Date(`${mondayOf(date)}T12:00:00`).getTime() - new Date(`${RUN_PLAN_START}T12:00:00`).getTime()) / 86400000);
  return days / 7 + 1;
}

/** The two planned runs of the week containing `date`: [Wednesday quality, Sunday long] */
export function runsOfWeek(date: string): { date: string; template: DayRoutine }[] {
  const week = runWeekOf(date);
  if (!week) return [];
  const monday = mondayOf(date);
  return [
    { date: addDays(monday, 2), template: qualityTemplate(week) },
    { date: addDays(monday, 6), template: longTemplate(week) },
  ];
}
