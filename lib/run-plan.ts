import { DayRoutine, ExerciseDef } from "./types";
import { addDays, mondayOf } from "./dates";

/**
 * 12-week 10 km plan (goal: clean sub-45, i.e. 4:30/km on real distance).
 * Two planned runs a week: Wednesday = quality, Sunday = long easy.
 */
export const RUN_PLAN_NAME = "Plan 10 km — objectif sub-45";
export const RUN_PLAN_START = "2026-12-07"; // Monday of week 1
export const RUN_PLAN_WEEKS = 12;
export const RUN_PLAN_END = addDays(RUN_PLAN_START, RUN_PLAN_WEEKS * 7 - 1);

/** Target paces on real distance, with the effort that goes with each */
export const PACES = [
  { key: "easy", name: "Facile", pace: "5:45 à 6:15/km", effort: "Tu peux parler en phrases complètes." },
  { key: "tempo", name: "Tempo", pace: "4:50/km (entre 4:45 et 4:55)", effort: "Confortablement dur : quelques mots, pas de phrases. Tenable ~1 h en course." },
  { key: "hard", name: "Intervalles durs", pace: "4:30 à 4:35/km", effort: "Dur mais contrôlé : 2-3 mots maximum. Tu finis en pouvant en faire une de plus." },
  { key: "goal", name: "Allure objectif 10 km", pace: "4:30/km pile", effort: "L'allure du sub-45. Régulier, jamais plus vite." },
  { key: "jog", name: "Récupération", pace: "6:30/km ou plus lent", effort: "Footing très lent, marche autorisée." },
] as const;

const pace = (key: (typeof PACES)[number]["key"]) => PACES.find((p) => p.key === key)!.pace;

export const PHONE_NOTE = "Allures sur distance réelle. Téléphone en main, l'allure affichée peut être jusqu'à 5 % trop rapide : en cas de doute, fie-toi à l'effort décrit. Avec la Garmin, fie-toi à la montre.";

const WARMUP_STEP = `Échauffement : 10 à 15 min de footing facile (${pace("easy")}), puis 3 accélérations de 15 s avec 45 s de marche.`;
const COOLDOWN_STEP = `Retour au calme : 5 à 10 min de footing très lent (${pace("jog")}).`;
const STRIDES_STEP = "Puis 6 lignes droites : 20 s rapide et relâché (environ 4:00/km, pas un sprint), 60 à 90 s de marche entre chaque.";

const run = (id: string, name: string, prescription: string, note: string, rest = ""): ExerciseDef =>
  ({ id, name, tag: "run", prescription, rest, note, type: "run" });
const check = (id: string, name: string, prescription: string, note?: string): ExerciseDef =>
  ({ id, name, tag: "prehab", prescription, rest: "", note, type: "time" });

const warmup = check("r-warmup", "Footing d'échauffement", `10-15 min à ${pace("easy")} + 3 accélérations de 15 s`);
const cooldown = check("r-cooldown", "Retour au calme", `5-10 min à ${pace("jog")}`);
const strides = check("r-strides", "Lignes droites", "6 × 20 s rapide (≈ 4:00/km) · 60-90 s de marche entre");
const total = run("r-total", "Total de la sortie", "durée + distance de toute la sortie", "Une seule ligne : durée totale et distance, échauffement compris.");

interface Quality { label: string; focus: string; brief: string[]; main: ExerciseDef[]; easy?: boolean }

/** Real steps stay numbered; total duration and caveats become side notes */
function splitBrief(items: string[]): { brief: string[]; briefNotes: string[] } {
  const isNote = (s: string) => s.startsWith("Durée totale") || s.startsWith("Pas d'échauffement") || s.startsWith("Si tu ne peux plus") || s.startsWith("Lieu :");
  return { brief: items.filter((s) => !isNote(s)), briefNotes: [...items.filter(isNote), PHONE_NOTE] };
}

/** Warm-up ≈ 12 min, cool-down ≈ 8 min */
const totalMin = (work: number) => `Durée totale : environ ${Math.round((work + 20) / 5) * 5} min.`;
const ONE_LINE = "Une ligne par répétition.";

const tempoReps = (reps: number, min: number): Quality => ({
  label: `Tempo ${reps} × ${min} min`,
  focus: "Seuil : relever la vitesse que tu tiens longtemps",
  brief: [
    WARMUP_STEP,
    `${reps} × ${min} min à ${pace("tempo")}. ${PACES[1].effort}`,
    `Entre chaque répétition : 2 min de footing très lent (${pace("jog")}).`,
    COOLDOWN_STEP,
    totalMin(reps * min + (reps - 1) * 2),
  ],
  main: [run("r-main", "Tempo", `${reps} × ${min} min à ${pace("tempo")}`, `${PACES[1].effort} ${ONE_LINE}`, "2 min")],
});

const hardReps = (reps: number): Quality => ({
  label: `Intervalles ${reps} × 4 min`,
  focus: "VO2max : agrandir le moteur",
  brief: [
    WARMUP_STEP,
    `${reps} × 4 min à ${pace("hard")} (à peu près ton allure sur 5 km). ${PACES[2].effort}`,
    `Entre chaque répétition : 3 min de footing très lent (${pace("jog")}).`,
    COOLDOWN_STEP,
    totalMin(reps * 4 + (reps - 1) * 3),
  ],
  main: [run("r-main", "Intervalles durs", `${reps} × 4 min à ${pace("hard")}`, `${PACES[2].effort} ${ONE_LINE}`, "3 min")],
});

const goalReps = (reps: number, km: number, restMin: number): Quality => {
  const repSec = km * 270;
  const repTime = `${Math.floor(repSec / 60)}:${String(repSec % 60).padStart(2, "0")}`;
  return {
    label: `Allure 10 km — ${reps} × ${km} km`,
    focus: "Spécifique : rendre 4:30/km familier",
    brief: [
      WARMUP_STEP,
      `${reps} × ${km} km à ${pace("goal")}, soit ${repTime} par répétition. Idéalement sur piste (${km * 2.5} tours de 400 m).`,
      `Entre chaque répétition : ${restMin} min de footing très lent (${pace("jog")}).`,
      COOLDOWN_STEP,
      totalMin((reps * repSec) / 60 + (reps - 1) * restMin),
    ],
    main: [run("r-main", "Allure objectif", `${reps} × ${km} km à ${pace("goal")} (${repTime} chacune)`, `Régulier, jamais plus vite. ${ONE_LINE} Les minutes en décimal : 4.5 = 4 min 30.`, `${restMin} min`)],
  };
};

const easyDay = (min: number): Quality => ({
  label: `Footing facile ${min} min`,
  focus: "Semaine allégée : récupérer",
  easy: true,
  brief: [
    `${min} min de footing à ${pace("easy")}, d'une traite. ${PACES[0].effort}`,
    STRIDES_STEP,
    `Durée totale : environ ${min + 10} min.`,
  ],
  main: [run("r-main", "Footing facile", `${min} min à ${pace("easy")}`, PACES[0].effort)],
});

const QUALITY: Quality[] = [
  tempoReps(3, 8), tempoReps(2, 12), tempoReps(3, 10), easyDay(40),
  hardReps(4),
  {
    label: "Tempo continu 25 min",
    focus: "Seuil : relever la vitesse que tu tiens longtemps",
    brief: [WARMUP_STEP, `25 min d'une traite à ${pace("tempo")}. ${PACES[1].effort}`, COOLDOWN_STEP, totalMin(25)],
    main: [run("r-main", "Tempo continu", `25 min à ${pace("tempo")}`, PACES[1].effort)],
  },
  hardReps(5), easyDay(40),
  goalReps(5, 1, 2), goalReps(3, 2, 3), goalReps(2, 3, 4), easyDay(30),
];

/** Sunday long run minutes; `tempoFinish` = last minutes at tempo */
const LONG: { min: number; tempoFinish?: number }[] = [
  { min: 50 }, { min: 55 }, { min: 60 }, { min: 50 },
  { min: 65 }, { min: 70, tempoFinish: 10 }, { min: 75, tempoFinish: 10 }, { min: 60 },
  { min: 70 }, { min: 70 }, { min: 60 }, { min: 0 },
];

/** Distance covered at easy pace, e.g. "8 à 8,5 km" */
const easyKm = (min: number) => `${(Math.floor((min / 6.25) * 2) / 2).toString().replace(".", ",")} à ${(Math.ceil((min / 5.75) * 2) / 2).toString().replace(".", ",")} km`;

function qualityTemplate(week: number): DayRoutine {
  const q = QUALITY[week - 1];
  return {
    id: `run-q-w${week}`,
    label: `Run S${week} — ${q.label}`,
    focus: q.focus,
    tags: ["run"],
    ...splitBrief(q.brief),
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
      ...splitBrief([
        "Lieu : piste (25 tours de 400 m) ou course officielle, pour une distance fiable.",
        WARMUP_STEP,
        "Km 1 à 7 : 4:30/km pile, pas plus vite. Repères : 1 km en 4:30, 5 km en 22:30, 7 km en 31:30.",
        "Km 8 à 10 : accélère seulement s'il te reste de la marge. À 4:30/km jusqu'au bout, tu finis en 45:00.",
        COOLDOWN_STEP,
      ]),
      sections: [
        { title: "Échauffement", tag: "prehab", exercises: [warmup] },
        { title: "Test", tag: "run", exercises: [run("r-main", "10 km chrono", "10 km à 4:30/km — objectif < 45:00", "Une ligne : ton temps en minutes (44.5 = 44 min 30) et 10 km.")] },
        { title: "Fin de séance", tag: "prehab", exercises: [cooldown] },
      ],
    };
  }
  const { min, tempoFinish } = LONG[week - 1];
  const easyPart = tempoFinish ? min - tempoFinish : min;
  const brief = tempoFinish
    ? [
        `${easyPart} min de footing à ${pace("easy")}. ${PACES[0].effort}`,
        `Puis, sans t'arrêter, les ${tempoFinish} dernières minutes à ${pace("tempo")}. ${PACES[1].effort}`,
        `Durée totale : ${min} min. Pas d'échauffement séparé : les premières minutes en font office.`,
      ]
    : [
        `${min} min de footing d'une traite à ${pace("easy")}, soit ${easyKm(min)}. ${PACES[0].effort}`,
        "Pas d'échauffement séparé : pars lentement, les premières minutes en font office.",
        "Si tu ne peux plus parler en phrases complètes, ralentis. Finir frais est le but.",
      ];
  const main = [run("r-main", "Sortie longue facile", `${easyPart} min à ${pace("easy")}`, PACES[0].effort)];
  if (tempoFinish) main.push(run("r-finish", "Final au tempo", `${tempoFinish} min à ${pace("tempo")}`, `Enchaîné sans pause après les ${easyPart} min faciles. ${PACES[1].effort}`));
  return {
    id,
    label: `Run S${week} — Sortie longue ${min} min`,
    focus: "Endurance : tout en aisance respiratoire",
    tags: ["run"],
    ...splitBrief(brief),
    sections: [{ title: "Sortie", tag: "run", exercises: main }],
  };
}

/** Optional third run, startable on any day */
export const easyRunTemplate: DayRoutine = {
  id: "run-easy",
  label: "Run bonus — Footing facile",
  focus: "3e run optionnel : du volume facile en plus",
  tags: ["run"],
  brief: [
    `35 à 45 min de footing à ${pace("easy")}, soit ${easyKm(40)}. ${PACES[0].effort}`,
    STRIDES_STEP,
  ],
  briefNotes: [
    "Pourquoi ce run : l'objectif du plan est 10 km en moins de 45 min. Ce 3e run ajoute du volume sans fatigue, et c'est ce volume qui rend les deux autres séances plus efficaces. Il ne sert que s'il reste vraiment facile.",
    "Quand : n'importe quel jour, sauf la veille de la séance du mercredi.",
    PHONE_NOTE,
  ],
  sections: [
    {
      title: "Sortie",
      tag: "run",
      exercises: [run("r-main", "Footing facile", `35-45 min à ${pace("easy")}`, PACES[0].effort), strides],
    },
  ],
};

const weeks = Array.from({ length: RUN_PLAN_WEEKS }, (_, i) => i + 1);
export const runTemplates: DayRoutine[] = [...weeks.flatMap((w) => [qualityTemplate(w), longTemplate(w)]), easyRunTemplate];

/** Both runs of every plan week, for the programme overview */
export const runPlanWeeks = weeks.map((week) => ({
  week,
  monday: addDays(RUN_PLAN_START, (week - 1) * 7),
  quality: qualityTemplate(week),
  long: longTemplate(week),
}));

/** 1-based plan week containing `date`, or undefined outside the plan */
export function runWeekOf(date: string): number | undefined {
  if (date < RUN_PLAN_START || date > RUN_PLAN_END) return undefined;
  const days = Math.round((new Date(`${mondayOf(date)}T12:00:00`).getTime() - new Date(`${RUN_PLAN_START}T12:00:00`).getTime()) / 86400000);
  return days / 7 + 1;
}

/** The two planned runs of the week containing `date`: [Wednesday quality, Sunday long] */
/** Weeks where the runs move off Wednesday and Sunday: days counted from Monday (0) */
const MOVED_RUNS: Record<string, { quality: number; long: number }> = {
  "2026-12-14": { quality: 5, long: 1 }, // long run with a friend on Tuesday, quality on Saturday
};

export function runsOfWeek(date: string): { date: string; template: DayRoutine }[] {
  const week = runWeekOf(date);
  if (!week) return [];
  const monday = mondayOf(date);
  const days = MOVED_RUNS[monday] ?? { quality: 2, long: 6 };
  return [
    { date: addDays(monday, days.long), template: longTemplate(week) },
    { date: addDays(monday, days.quality), template: qualityTemplate(week) },
  ].sort((a, b) => a.date.localeCompare(b.date));
}
