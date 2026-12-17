export type SkillTag = "fl" | "hspu" | "flag" | "prehab" | "acc" | "core" | "run" | "climb";

export interface ExerciseDef {
  id: string;
  name: string;
  tag: SkillTag;
  /** e.g. "4 × 8-12s" */
  prescription: string;
  rest: string;
  note?: string;
  /** "hold" = timed hold, "reps" = rep-based, "time" = timed set, "run" = minutes + km */
  type: "hold" | "reps" | "time" | "run";
}

export interface SetLog {
  /** For holds: seconds held. For reps: number of reps. For runs: minutes. */
  value: number;
  /** Weight added in kg (0 for bodyweight) */
  weight: number;
  /** Runs only: distance covered */
  distanceKm?: number;
  /** Rate of perceived exertion 1-10 */
  rpe: number;
  note?: string;
  completedAt: string;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName: string;
  tag: SkillTag;
  sets: SetLog[];
}

export interface SessionLog {
  id: string;
  /** Template the session was started from, e.g. "force" (Block 1: "day1"…"day5") */
  dayType: string;
  dayLabel: string;
  /** Calendar date this session belongs to (YYYY-MM-DD) */
  date?: string;
  startedAt: string;
  completedAt?: string;
  exercises: ExerciseLog[];
  /** Overall session notes */
  notes?: string;
  /** Overall session RPE */
  sessionRpe?: number;
  /** Snapshot of the day routine at save time (for stable past-session display) */
  dayRoutine?: DayRoutine;
  /** Soft delete: hidden from the app but kept in storage, saving again restores it */
  deletedAt?: string;
}

export interface DayRoutine {
  id: string;
  label: string;
  focus: string;
  tags: SkillTag[];
  /** Step-by-step run-through shown at the top of the session (runs) */
  brief?: string[];
  /** Side notes shown under the steps: total duration, pace caveats */
  briefNotes?: string[];
  sections: {
    title: string;
    tag: SkillTag;
    exercises: ExerciseDef[];
  }[];
}
