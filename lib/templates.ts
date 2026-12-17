import { DayRoutine, ExerciseDef } from "./types";
import { easyRunTemplate, runsOfWeek, runTemplates } from "./run-plan";

/**
 * Session templates offered when starting a new session.
 * Saved sessions keep their own copy (`dayRoutine`), so editing or removing
 * a template never changes past sessions.
 */

// Bloc 2 rules, repeated in notes: RPE 7-8 on every set, a set at RPE 9 ends the exercise,
// progress only if last week's sets all stayed at RPE 8 or below.

const pullWarmup: ExerciseDef[] = [
  { id: "b2-wu-neck", name: "Mobilité cervicale (rotations, chin tucks)", tag: "prehab", prescription: "2 min", rest: "", type: "time" },
  { id: "b2-wu-bands", name: "Écartés élastique", tag: "prehab", prescription: "2 × 15", rest: "", type: "reps" },
  { id: "b2-wu-scap", name: "Tractions scapulaires", tag: "prehab", prescription: "2 × 10", rest: "", type: "reps" },
  { id: "b2-wu-disloc", name: "Dislocations épaules", tag: "prehab", prescription: "2 × 12", rest: "", type: "reps" },
  { id: "b2-wu-wrists", name: "Cercles + étirements poignets", tag: "prehab", prescription: "2 min", rest: "", type: "time" },
  { id: "b2-wu-hs", name: "Équilibre libre — pratique", tag: "prehab", prescription: "5 min", rest: "", note: "Pratique espacée du handstand : kick-ups et équilibre, zéro fatigue. Pas de HSPU ici.", type: "time" },
];

const pushWarmup: ExerciseDef[] = [
  { id: "b2-wu-neck", name: "Mobilité cervicale (rotations, chin tucks)", tag: "prehab", prescription: "2 min", rest: "", type: "time" },
  { id: "b2-wu-wrists5", name: "Échauffement poignets", tag: "prehab", prescription: "5 min", rest: "", note: "Parallettes si douleur aux poignets.", type: "time" },
  { id: "b2-wu-shoulders", name: "Rotations articulaires épaules", tag: "prehab", prescription: "2 × 5 chaque sens", rest: "", type: "reps" },
  { id: "b2-wu-pike", name: "Pike push-ups (échauffement)", tag: "prehab", prescription: "2 × 6", rest: "", type: "reps" },
  { id: "b2-wu-wallhs", name: "Équilibre au mur", tag: "prehab", prescription: "2 × 20s", rest: "", type: "hold" },
];

export const templates: DayRoutine[] = [
  {
    id: "b2-pull-vol",
    label: "Tirage — Volume",
    focus: "Front lever volume, RPE 7-8",
    tags: ["fl"],
    sections: [
      { title: "Échauffement", tag: "prehab", exercises: pullWarmup },
      {
        title: "Front Lever",
        tag: "fl",
        exercises: [
          { id: "b2-pv-fl-1", name: "FL complet sans assistance", tag: "fl", prescription: "5 × 3s", rest: "2.5 min", note: "S1 : 4×3s · S2 : 5×3s · S3 : 6×3s · S4 : 6×4s. Garde 1-2s en réserve (RPE 8). Une série à RPE 9 = on arrête l'exercice. Lâche dès que les hanches tombent.", type: "hold" },
          { id: "b2-pv-fl-2", name: "FL assisté élastique (bande légère)", tag: "fl", prescription: "3 × 10-12s", rest: "2 min", note: "S1 : 2 séries. RPE 7-8, corps droit, omoplates rétractées.", type: "hold" },
          { id: "b2-pv-fl-3", name: "FL excentriques (descente lente)", tag: "fl", prescription: "3 × 3 reps (5s)", rest: "2 min", note: "S1 : 2 séries. Descente 5s contrôlée. Stop si la descente accélère.", type: "reps" },
        ],
      },
      {
        title: "Force — maintien",
        tag: "acc",
        exercises: [
          { id: "b2-pv-acc-1", name: "Tractions lestées (maintenance)", tag: "acc", prescription: "2 × 4 à +35 kg", rest: "3 min", note: "Charge fixe tout le bloc, RPE 7. Pas de +1 kg.", type: "reps" },
          { id: "b2-pv-acc-2", name: "Dragon flags", tag: "core", prescription: "2 × 5", rest: "90s", note: "Montée et descente contrôlées. Stop si la nuque tire.", type: "reps" },
        ],
      },
    ],
  },
  {
    id: "b2-push-vol",
    label: "Poussée — Volume",
    focus: "HSPU volume, RPE 7-8",
    tags: ["hspu"],
    sections: [
      { title: "Échauffement", tag: "prehab", exercises: pushWarmup },
      {
        title: "HSPU libre — Skill",
        tag: "hspu",
        exercises: [
          { id: "b2-sv-hspu-1", name: "Tentatives HSPU libres", tag: "hspu", prescription: "6 × 1", rest: "2 min", note: "S1 : 5 tentatives. Qualité avant tout. 2 échecs d'affilée = on arrête l'exercice pour aujourd'hui.", type: "reps" },
        ],
      },
      {
        title: "HSPU mur — Force",
        tag: "hspu",
        exercises: [
          { id: "b2-sv-hspu-2", name: "HSPU au mur (amplitude complète)", tag: "hspu", prescription: "4 × 5", rest: "2.5 min", note: "S1 : 3×5 · S2 : 4×5 · S3-S4 : 4×6 si RPE ≤ 8. Garde 2 reps en réserve.", type: "reps" },
          { id: "b2-sv-hspu-3", name: "Négatives HSPU (libres)", tag: "hspu", prescription: "3 × 2 (5s descente)", rest: "2 min", note: "S1 : 2 séries. Descente lente, sortie propre.", type: "reps" },
          { id: "b2-sv-hspu-4", name: "Équilibre libre (maintien)", tag: "hspu", prescription: "3 × max propre", rest: "90s", note: "Descends avant de tomber. Gainé, pas de cambrure.", type: "hold" },
        ],
      },
      {
        title: "Force — maintien",
        tag: "acc",
        exercises: [
          { id: "b2-sv-acc-1", name: "Dips lestés", tag: "acc", prescription: "3 × 4 à +50 kg", rest: "3 min", note: "Charge fixe tout le bloc, RPE 7. Pas de +1 kg.", type: "reps" },
          { id: "b2-sv-acc-2", name: "Face pulls / élévations inversées", tag: "acc", prescription: "2 × 15", rest: "60s", note: "Léger. Santé des épaules.", type: "reps" },
        ],
      },
    ],
  },
  {
    id: "b2-pull-int",
    label: "Tirage — Intensité",
    focus: "Front lever intensité, RPE 8 max",
    tags: ["fl"],
    sections: [
      { title: "Échauffement", tag: "prehab", exercises: pullWarmup },
      {
        title: "Front Lever",
        tag: "fl",
        exercises: [
          { id: "b2-pi-fl-1", name: "FL complet sans assistance", tag: "fl", prescription: "4 × 4s", rest: "3 min", note: "S1 : 3×4s · S2 : 4×4s · S3 : 4×4-5s · S4 : 4×5s. Arrête 1s avant de perdre la forme (RPE 8). Jamais de max.", type: "hold" },
          { id: "b2-pi-fl-2", name: "FL raises (suspension → FL → retour)", tag: "fl", prescription: "3 × 4", rest: "2.5 min", note: "S1 : 2 séries. S3-S4 : 3×5 si RPE ≤ 8. Bras tendus, reps propres.", type: "reps" },
          { id: "b2-pi-fl-3", name: "FL assisté élastique (bande légère)", tag: "fl", prescription: "2 × 10s", rest: "2 min", note: "Facile, pour finir sur de la qualité.", type: "hold" },
        ],
      },
      {
        title: "Force — maintien",
        tag: "acc",
        exercises: [
          { id: "b2-pi-acc-1", name: "Tractions archer", tag: "acc", prescription: "3 × 3 chaque bras", rest: "2 min", note: "Garde 2 reps en réserve.", type: "reps" },
          { id: "b2-pi-acc-2", name: "Dragon flags", tag: "core", prescription: "2 × 5", rest: "90s", note: "Montée et descente contrôlées. Stop si la nuque tire.", type: "reps" },
        ],
      },
    ],
  },
  {
    id: "b2-push-int",
    label: "Poussée — Intensité",
    focus: "HSPU intensité, RPE 8 max",
    tags: ["hspu"],
    sections: [
      { title: "Échauffement", tag: "prehab", exercises: pushWarmup },
      {
        title: "HSPU libre — Skill",
        tag: "hspu",
        exercises: [
          { id: "b2-si-hspu-1", name: "HSPU libres (singles)", tag: "hspu", prescription: "6 × 1", rest: "2 min", note: "S1 : 5 singles. Objectif 5/6 propres. 2 échecs d'affilée = on arrête l'exercice pour aujourd'hui.", type: "reps" },
        ],
      },
      {
        title: "HSPU mur — Intensité",
        tag: "hspu",
        exercises: [
          { id: "b2-si-hspu-2", name: "HSPU mur (déficit si prêt)", tag: "hspu", prescription: "4 × 4 (déficit 5 cm)", rest: "3 min", note: "S1 : 3×4 sans déficit · S2 : 4×4 déficit 5 cm · S3-S4 : 4×5 si RPE ≤ 8.", type: "reps" },
          { id: "b2-si-hspu-3", name: "HSPU mur — maintien bas", tag: "hspu", prescription: "3 × 10s", rest: "2 min", note: "S1 : 2 séries. S3-S4 : 3×12s. Pousse activement, RPE 8.", type: "hold" },
          { id: "b2-si-hspu-4", name: "Équilibre libre (maintien)", tag: "hspu", prescription: "3 × max propre", rest: "90s", note: "Descends avant de tomber.", type: "hold" },
        ],
      },
      {
        title: "Force — maintien",
        tag: "acc",
        exercises: [
          { id: "b2-si-acc-1", name: "Dips lestés (lourd)", tag: "acc", prescription: "3 × 3 à +55 kg", rest: "3 min", note: "Charge fixe tout le bloc, RPE 7-8. Pas de +1 kg.", type: "reps" },
        ],
      },
    ],
  },
  {
    id: "bonus",
    label: "Bonus — Skill & Mobilité",
    focus: "Maintien FL/HSPU + mobilité — selon la motiv",
    tags: ["fl", "hspu"],
    sections: [
      {
        title: "Mobilité (10 min)",
        tag: "prehab",
        exercises: [
          { id: "b-mob-1", name: "Mobilité cervicale + thoracique", tag: "prehab", prescription: "5 min", rest: "", note: "Rotations, chin tucks, extensions thoraciques. Foam roller si dispo.", type: "time" },
          { id: "b-mob-2", name: "Étirements épaules (german hang, skin the cat)", tag: "prehab", prescription: "3 min", rest: "", note: "Doucement, amplitude progressive.", type: "time" },
          { id: "b-mob-3", name: "Échauffement poignets", tag: "prehab", prescription: "2 min", rest: "", type: "time" },
        ],
      },
      {
        title: "Front Lever — Maintien",
        tag: "fl",
        exercises: [
          { id: "b-fl-1", name: "FL complet sans assistance", tag: "fl", prescription: "3 × 3s", rest: "3 min", note: "Pas de record, juste maintenir le pattern. Lâche proprement.", type: "hold" },
          { id: "b-fl-2", name: "FL assisté élastique (maintien)", tag: "fl", prescription: "2 × 10s", rest: "2 min", note: "Élastique épais, facile. Omoplates rétractées, corps droit.", type: "hold" },
        ],
      },
      {
        title: "HSPU — Maintien",
        tag: "hspu",
        exercises: [
          { id: "b-hspu-1", name: "HSPU libres (singles)", tag: "hspu", prescription: "5 × 1", rest: "2 min", note: "Retrouver le groove. Kick-up propre, descente contrôlée.", type: "reps" },
          { id: "b-hspu-2", name: "Équilibre libre (maintien)", tag: "hspu", prescription: "3 × max propre", rest: "90s", note: "Tranquille, travail de balance.", type: "hold" },
        ],
      },
    ],
  },
];

/** Climbing is logged as one block of minutes with an RPE; the detail goes in the notes */
export const climbTemplate: DayRoutine = {
  id: "climb",
  label: "Escalade",
  focus: "Séance libre : durée, RPE, et le détail en notes",
  tags: ["climb"],
  sections: [
    {
      title: "Escalade",
      tag: "climb",
      exercises: [
        { id: "climb-1", name: "Escalade", tag: "climb", prescription: "Durée de la séance", rest: "", type: "time", note: "Note la durée en minutes et ton RPE. Dans les notes : blocs ou voies, doigts, épaules. Grosse charge en tirage et en préhension : la séance de tirage suivante attend 48 h." },
      ],
    },
  ],
};

/** One-off sessions reachable from the calendar but not offered in the "+" picker */
const oneOffTemplates: DayRoutine[] = [
  {
    id: "restart-pull",
    label: "Reprise — Tirage léger",
    focus: "Retrouver les sensations, RPE 6-7, rien de dur",
    tags: ["fl"],
    sections: [
      { title: "Échauffement", tag: "prehab", exercises: pullWarmup },
      {
        title: "Front Lever",
        tag: "fl",
        exercises: [
          { id: "rs-pl-fl-1", name: "FL complet sans assistance", tag: "fl", prescription: "3 × 3s", rest: "2.5 min", note: "Après 3 semaines de pause : 3s propres, 2s en réserve. Si 3s est dur aujourd'hui, fais 2s — c'est normal.", type: "hold" },
          { id: "rs-pl-fl-2", name: "FL assisté élastique (bande légère)", tag: "fl", prescription: "2 × 10s", rest: "2 min", note: "Facile. Corps droit, omoplates rétractées.", type: "hold" },
        ],
      },
      {
        title: "Force — réveil",
        tag: "acc",
        exercises: [
          { id: "rs-pl-acc-1", name: "Tractions (poids du corps)", tag: "acc", prescription: "2 × 6", rest: "2 min", note: "Sans lest. Reps propres, loin de l'échec.", type: "reps" },
          { id: "rs-pl-acc-2", name: "Dragon flags", tag: "core", prescription: "1 × 4", rest: "90s", note: "Une seule série. Stop si la nuque tire.", type: "reps" },
        ],
      },
    ],
  },
  {
    id: "restart-push",
    label: "Reprise — Poussée légère",
    focus: "Retrouver le groove HSPU, RPE 6-7, rien de dur",
    tags: ["hspu"],
    sections: [
      { title: "Échauffement", tag: "prehab", exercises: pushWarmup },
      {
        title: "HSPU",
        tag: "hspu",
        exercises: [
          { id: "rs-ps-hspu-1", name: "Tentatives HSPU libres", tag: "hspu", prescription: "4 × 1", rest: "2 min", note: "Juste retrouver le mouvement. 2 échecs d'affilée = on arrête, sans frustration : ça revient en 1-2 séances.", type: "reps" },
          { id: "rs-ps-hspu-2", name: "HSPU au mur (amplitude complète)", tag: "hspu", prescription: "2 × 5", rest: "2.5 min", note: "3 reps en réserve.", type: "reps" },
          { id: "rs-ps-hspu-3", name: "Équilibre libre (maintien)", tag: "hspu", prescription: "3 × max propre", rest: "90s", note: "Descends avant de tomber.", type: "hold" },
        ],
      },
      {
        title: "Force — réveil",
        tag: "acc",
        exercises: [
          { id: "rs-ps-acc-1", name: "Dips (poids du corps)", tag: "acc", prescription: "2 × 8", rest: "2 min", note: "Sans lest. Loin de l'échec.", type: "reps" },
        ],
      },
    ],
  },
];

export function getTemplate(id: string): DayRoutine | undefined {
  return [...templates, climbTemplate, ...oneOffTemplates, ...runTemplates].find((t) => t.id === id);
}

/** What "+" offers on a date: gym sessions, that week's two planned runs, and the optional easy run */
export function pickerTemplates(date: string): DayRoutine[] {
  return [...templates, climbTemplate, ...runsOfWeek(date).map((r) => r.template), easyRunTemplate];
}
