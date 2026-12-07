"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useState, useCallback, useEffect, useRef } from "react";
import { getTemplate } from "@/lib/templates";
import { formatLong, sessionDate, todayStr } from "@/lib/dates";
import { writeFetch } from "@/lib/write-client";
import { runSetLabel } from "@/lib/format";
import { DayRoutine, ExerciseDef, SetLog, ExerciseLog, SessionLog } from "@/lib/types";
import { getExerciseInfo, ExerciseInfo } from "@/lib/exercise-info";
import { useKeepAlive } from "@/app/components/use-keep-alive";

const borderColors: Record<string, string> = {
  fl: "border-l-[var(--green)]",
  hspu: "border-l-[var(--blue)]",
  flag: "border-l-[var(--orange)]",
  prehab: "border-l-[var(--text-dim)]",
  acc: "border-l-[var(--accent)]",
  core: "border-l-[var(--accent)]",
  run: "border-l-[var(--orange)]",
};

function parseRestSeconds(rest: string): number {
  if (!rest) return 0;
  const minMatch = rest.match(/([\d.]+)\s*min/);
  if (minMatch) return Math.round(Number.parseFloat(minMatch[1]) * 60);
  const secMatch = rest.match(/([\d.]+)\s*s/);
  if (secMatch) return Math.round(Number.parseFloat(secMatch[1]));
  return 0;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/* ─── Exercise Info Modal ─── */
function ExerciseInfoModal({ info, name, onClose }: { info: ExerciseInfo; name: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base text-[var(--foreground)]">{name}</h3>
          <button onClick={onClose} className="text-[var(--text-dim)] text-xl leading-none px-2">&times;</button>
        </div>
        <p className="text-sm text-[var(--foreground)] mb-4 leading-relaxed">{info.description}</p>
        <div className="mb-4">
          <h4 className="text-xs font-bold text-[var(--green)] uppercase tracking-wider mb-2">Points clés</h4>
          <ul className="space-y-1.5">
            {info.cues.map((cue, i) => (
              <li key={i} className="text-sm text-[var(--foreground)] flex gap-2">
                <span className="text-[var(--green)] shrink-0">✓</span>{cue}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold text-[var(--red)] uppercase tracking-wider mb-2">Erreurs courantes</h4>
          <ul className="space-y-1.5">
            {info.mistakes.map((m, i) => (
              <li key={i} className="text-sm text-[var(--foreground)] flex gap-2">
                <span className="text-[var(--red)] shrink-0">✗</span>{m}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ─── Rest Timer (real-time based, survives background) ─── */
function RestTimer({ duration, exerciseName, onDismiss }: { duration: number; exerciseName: string; onDismiss: () => void }) {
  const endTimeRef = useRef(Date.now() + duration * 1000);
  const [remaining, setRemaining] = useState(duration);
  const vibratedRef = useRef(false);

  const tick = useCallback(() => {
    const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
    setRemaining(left);
    if (left === 0 && !vibratedRef.current) {
      vibratedRef.current = true;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  }, []);

  useEffect(() => {
    endTimeRef.current = Date.now() + duration * 1000;
    vibratedRef.current = false;
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [duration, tick]);

  const progress = duration > 0 ? (duration - remaining) / duration : 0;
  const done = remaining === 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[var(--border)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
      <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
        <button onClick={tick} className="relative w-11 h-11 shrink-0 active:opacity-70">
          <svg viewBox="0 0 36 36" className="w-11 h-11 -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="var(--border)" strokeWidth="3" />
            <circle cx="18" cy="18" r="15" fill="none" stroke={done ? "var(--green)" : "var(--accent)"} strokeWidth="3" strokeDasharray={`${progress * 94.25} 94.25`} strokeLinecap="round" />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${done ? "text-[var(--green)]" : "text-[var(--accent)]"}`}>
            {done ? "GO" : formatTime(remaining)}
          </span>
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-[var(--foreground)]">{done ? "Repos terminé !" : "Repos"}</div>
          <div className="text-xs text-[var(--text-dim)] truncate">{exerciseName} · {formatTime(duration)}</div>
          {!done && <div className="text-[10px] text-[var(--text-dim)] opacity-60 mt-0.5">Tap chrono pour resync</div>}
        </div>
        <button onClick={onDismiss} className={`px-4 py-2 rounded-xl text-xs font-bold ${done ? "bg-[var(--green)] text-white" : "bg-[var(--surface2)] text-[var(--text-dim)]"}`}>
          {done ? "OK" : "Passer"}
        </button>
      </div>
    </div>
  );
}

/* ─── Hold Timer (real-time based) ─── */
function HoldTimer({ onStop }: { onStop: (seconds: number) => void }) {
  const startRef = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    startRef.current = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
    }, 100);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => onStop(elapsed)}>
      <div className="bg-white rounded-3xl p-8 text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="text-xs font-bold text-[var(--text-dim)] uppercase tracking-wider mb-2">Maintien...</div>
        <div className="text-5xl font-extrabold text-[var(--foreground)] tabular-nums mb-4">{elapsed}s</div>
        <button onClick={() => onStop(elapsed)} className="bg-[var(--accent)] text-white px-8 py-3 rounded-2xl font-bold text-sm">
          Arrêter
        </button>
      </div>
    </div>
  );
}

/* ─── Set Input Row ─── */
function SetInput({ exercise, setIndex, set, onUpdate, readOnly }: {
  exercise: ExerciseDef; setIndex: number; set: SetLog; onUpdate: (set: SetLog) => void; readOnly: boolean;
}) {
  const isHold = exercise.type === "hold";
  const isRun = exercise.type === "run";
  const [holdTimerActive, setHoldTimerActive] = useState(false);

  if (readOnly) {
    return (
      <div className="flex items-center gap-2 py-1">
        <span className="text-xs text-[var(--text-dim)] w-6 shrink-0 font-medium">#{setIndex + 1}</span>
        <span className="text-sm font-semibold">{isRun ? runSetLabel(set) : `${set.value}${isHold ? "s" : " reps"}`}</span>
        {set.weight > 0 && <span className="text-sm text-[var(--text-dim)]">+{set.weight}kg</span>}
        {set.rpe > 0 && <span className="text-xs text-[var(--text-dim)]">@RPE {set.rpe}</span>}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 py-1.5">
        <span className="text-xs text-[var(--text-dim)] w-6 shrink-0 font-medium">#{setIndex + 1}</span>
        <div className="flex-1 flex gap-2">
          <div className="flex-1 flex gap-1">
            <input type="number" inputMode="decimal" placeholder={isRun ? "min" : isHold ? "sec" : "reps"}
              value={set.value || ""} onChange={(e) => onUpdate({ ...set, value: Number.parseFloat(e.target.value) || 0 })}
              className="w-full bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-center text-[var(--foreground)]" />
            {isHold && (
              <button onClick={() => setHoldTimerActive(true)}
                className="shrink-0 w-10 bg-[var(--surface2)] border border-[var(--border)] rounded-lg text-xs text-[var(--accent)] font-bold" title="Chrono maintien">⏱</button>
            )}
          </div>
          {isRun && (
            <div className="w-16">
              <input type="number" inputMode="decimal" placeholder="km" value={set.distanceKm || ""}
                onChange={(e) => onUpdate({ ...set, distanceKm: Number.parseFloat(e.target.value) || undefined })}
                className="w-full bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-center text-[var(--foreground)]" />
            </div>
          )}
          {!isRun && exercise.tag !== "prehab" && (
            <div className="w-16">
              <input type="number" inputMode="decimal" placeholder="kg" value={set.weight || ""}
                onChange={(e) => onUpdate({ ...set, weight: Number.parseFloat(e.target.value) || 0 })}
                className="w-full bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-center text-[var(--foreground)]" />
            </div>
          )}
          <div className="w-14">
            <select value={set.rpe || ""} onChange={(e) => onUpdate({ ...set, rpe: Number.parseInt(e.target.value) || 0 })}
              className="w-full bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-1 py-2.5 text-center appearance-none text-[var(--foreground)]">
              <option value="">RPE</option>
              {[5, 6, 7, 8, 9, 10].map((v) => (<option key={v} value={v}>{v}</option>))}
            </select>
          </div>
        </div>
      </div>
      {holdTimerActive && <HoldTimer onStop={(sec) => { setHoldTimerActive(false); onUpdate({ ...set, value: sec }); }} />}
    </>
  );
}

/* ─── Exercise Card ─── */
function ExerciseCard({ exercise, log, onLogUpdate, onStartTimer, readOnly }: {
  exercise: ExerciseDef; log: ExerciseLog;
  onLogUpdate: (log: ExerciseLog) => void;
  onStartTimer: (seconds: number, name: string) => void;
  readOnly: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const isPrehab = exercise.tag === "prehab";
  const info = getExerciseInfo(exercise.name);
  const completedSets = log.sets.filter((s) => s.value > 0).length;
  const isHold = exercise.type === "hold";
  const isRun = exercise.type === "run";
  const borderColor = borderColors[exercise.tag] || "border-l-[var(--border)]";

  const addSet = () => {
    const newSet: SetLog = { value: 0, weight: 0, rpe: 0, completedAt: new Date().toISOString() };
    onLogUpdate({ ...log, sets: [...log.sets, newSet] });
    if (!expanded) setExpanded(true);
    const restSec = parseRestSeconds(exercise.rest);
    if (restSec > 0) onStartTimer(restSec, exercise.name);
  };

  const updateSet = (index: number, set: SetLog) => {
    const sets = [...log.sets];
    sets[index] = { ...set, completedAt: new Date().toISOString() };
    onLogUpdate({ ...log, sets });
  };

  const removeLastSet = () => {
    if (log.sets.length > 0) onLogUpdate({ ...log, sets: log.sets.slice(0, -1) });
  };

  // Quick-log prehab
  if (isPrehab) {
    const done = completedSets > 0;
    return (
      <div className={`bg-white border border-[var(--border)] border-l-[3px] ${borderColor} rounded-xl p-3 mb-2 shadow-sm flex items-center gap-3`}>
        {!readOnly ? (
          <button onClick={() => {
            if (!done) onLogUpdate({ ...log, sets: [{ value: 1, weight: 0, rpe: 0, completedAt: new Date().toISOString() }] });
            else onLogUpdate({ ...log, sets: [] });
          }} className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
            done ? "bg-[var(--green)] border-[var(--green)] text-white" : "border-[var(--border)] text-transparent"
          }`}>{done && <span className="text-xs">✓</span>}</button>
        ) : done ? (
          <span className="w-7 h-7 rounded-full bg-[var(--green)] text-white flex items-center justify-center text-xs shrink-0">✓</span>
        ) : (
          <span className="w-7 h-7 rounded-full border-2 border-[var(--border)] shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className={`font-medium text-sm ${done ? "line-through text-[var(--text-dim)]" : "text-[var(--foreground)]"}`}>{exercise.name}</div>
          <div className="text-xs text-[var(--text-dim)]">{exercise.prescription}</div>
        </div>
        {info && <button onClick={() => setShowInfo(true)} className="text-[var(--text-dim)] text-lg shrink-0 px-1">ⓘ</button>}
        {showInfo && info && <ExerciseInfoModal info={info} name={exercise.name} onClose={() => setShowInfo(false)} />}
      </div>
    );
  }

  return (
    <div className={`bg-white border border-[var(--border)] border-l-[3px] ${borderColor} rounded-xl p-3 mb-2 shadow-sm`}>
      <button onClick={() => setExpanded(!expanded)} className="w-full text-left">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-[var(--foreground)]">{exercise.name}</div>
            <div className="text-xs text-[var(--text-dim)] mt-0.5">
              {exercise.prescription}{exercise.rest && (isRun ? ` · récup ${exercise.rest} en footing très lent` : ` · ${exercise.rest} repos`)}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-2 shrink-0">
            {completedSets > 0 && (
              <span className="text-xs font-bold text-[var(--green)] bg-[var(--green-bg)] px-2 py-0.5 rounded-md">
                {completedSets} {isHold ? "maintiens" : "séries"}
              </span>
            )}
            {info && <button onClick={(e) => { e.stopPropagation(); setShowInfo(true); }} className="text-[var(--text-dim)] text-sm px-1">ⓘ</button>}
            <span className="text-[var(--text-dim)] text-xs">{expanded ? "▲" : "▼"}</span>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-[var(--border)]">
          {exercise.note && <p className="text-xs text-[var(--text-dim)] italic mb-2">{exercise.note}</p>}

          {!readOnly && log.sets.length > 0 && (
            <div className="flex items-center gap-2 mb-1 text-xs text-[var(--text-dim)] font-medium">
              <span className="w-6" />
              <div className="flex-1 flex gap-2">
                <span className="flex-1 text-center">{isRun ? "Minutes" : isHold ? "Secondes" : "Reps"}</span>
                {exercise.tag !== "prehab" && <span className="w-16 text-center">{isRun ? "km" : "kg"}</span>}
                <span className="w-14 text-center">RPE</span>
              </div>
            </div>
          )}

          {log.sets.map((set, i) => (
            <SetInput key={i} exercise={exercise} setIndex={i} set={set} onUpdate={(s) => updateSet(i, s)} readOnly={readOnly} />
          ))}

          {!readOnly && (
            <div className="flex gap-2 mt-3">
              <button onClick={addSet} className="flex-1 text-xs font-semibold py-2.5 rounded-xl bg-[var(--surface2)] text-[var(--accent)] border border-[var(--border)] active:bg-[var(--border)]">
                {isRun ? "+ Ligne" : "+ Série"}
              </button>
              {log.sets.length > 0 && (
                <button onClick={removeLastSet} className="text-xs font-semibold py-2.5 px-4 rounded-xl text-[var(--red)] bg-red-50 active:bg-red-100">
                  Retirer
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {showInfo && info && <ExerciseInfoModal info={info} name={exercise.name} onClose={() => setShowInfo(false)} />}
    </div>
  );
}


/* ─── Helpers ─── */
function buildFallbackDay(session: SessionLog): DayRoutine {
  const sections: DayRoutine["sections"] = [];
  for (const ex of session.exercises) {
    const def: ExerciseDef = {
      id: ex.exerciseId, name: ex.exerciseName, tag: ex.tag, prescription: "", rest: "",
      type: ex.tag === "run" ? "run" : ex.tag === "fl" || ex.tag === "flag" ? "hold" : "reps",
    };
    const last = sections.at(-1);
    if (last?.tag === ex.tag) last.exercises.push(def);
    else sections.push({ title: sectionTitle(ex.tag), tag: ex.tag, exercises: [def] });
  }
  return { id: session.dayType, label: session.dayLabel, focus: "", tags: [], sections };
}

function sectionTitle(tag: string): string {
  const map: Record<string, string> = { fl: "Front Lever", hspu: "HSPU", flag: "Human Flag", prehab: "Échauffement", acc: "Accessoires", core: "Core", run: "Course" };
  return map[tag] || tag;
}

function emptyLogs(day: DayRoutine): Record<string, ExerciseLog> {
  const logs: Record<string, ExerciseLog> = {};
  for (const section of day.sections) {
    for (const ex of section.exercises) {
      logs[ex.id] = { exerciseId: ex.id, exerciseName: ex.name, tag: ex.tag, sets: [] };
    }
  }
  return logs;
}

/* ─── LocalStorage draft ─── */
interface SessionDraft {
  date: string;
  sessionStarted: string;
  exerciseLogs: Record<string, ExerciseLog>;
  sessionNotes: string;
  sessionRpe: number;
  savedAt: string;
}

const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function readDraft(key: string): SessionDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const draft: SessionDraft = JSON.parse(raw);
    if (Date.now() - new Date(draft.savedAt).getTime() > DRAFT_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

function removeDraft(key: string) {
  try { localStorage.removeItem(key); } catch {}
}

/* ─── Wake Lock (keep screen on during training) ─── */
function useWakeLock(active: boolean) {
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    const request = async () => {
      try {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      } catch {}
    };

    request();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && active) request();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      wakeLockRef.current?.release().catch(() => {});
    };
  }, [active]);
}

/* ─── Session Page ─── */
// ?id=<sessionId> opens a saved session; ?template=<id>&date=<YYYY-MM-DD> starts a new one.
function SessionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("id");
  const templateId = searchParams.get("template") || "";
  const urlDate = searchParams.get("date") || todayStr();
  const draftKey = sessionId ? `draft:edit:${sessionId}` : `draft:new:${templateId}:${urlDate}`;

  const [loaded, setLoaded] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [existing, setExisting] = useState<SessionLog | null>(null);
  const [day, setDay] = useState<DayRoutine | null>(null);
  const [mode, setMode] = useState<"view" | "edit" | "new">(sessionId ? "view" : "new");
  const [date, setDate] = useState(urlDate);
  const [sessionStarted, setSessionStarted] = useState(() => new Date().toISOString());
  const [exerciseLogs, setExerciseLogs] = useState<Record<string, ExerciseLog>>({});
  const [sessionNotes, setSessionNotes] = useState("");
  const [sessionRpe, setSessionRpe] = useState(0);
  const [draftRestored, setDraftRestored] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const isActiveSession = mode !== "view" && !saved;
  useWakeLock(isActiveSession);
  useKeepAlive(isActiveSession);

  const [timerActive, setTimerActive] = useState(false);
  const [timerDuration, setTimerDuration] = useState(0);
  const [timerExercise, setTimerExercise] = useState("");
  const [timerKey, setTimerKey] = useState(0);

  const startTimer = (seconds: number, exerciseName: string) => {
    setTimerDuration(seconds);
    setTimerExercise(exerciseName);
    setTimerActive(true);
    setTimerKey((k) => k + 1);
  };

  const applySession = useCallback((s: SessionLog, snapshot: DayRoutine) => {
    const logs = emptyLogs(snapshot);
    for (const ex of s.exercises) logs[ex.exerciseId] = ex;
    setExerciseLogs(logs);
    setSessionNotes(s.notes || "");
    setSessionRpe(s.sessionRpe || 0);
    setSessionStarted(s.startedAt);
    setDate(sessionDate(s));
  }, []);

  const applyDraft = useCallback((draft: SessionDraft) => {
    setExerciseLogs(draft.exerciseLogs);
    setSessionNotes(draft.sessionNotes);
    setSessionRpe(draft.sessionRpe);
    setSessionStarted(draft.sessionStarted);
    setDate(draft.date);
    setDraftRestored(true);
  }, []);

  useEffect(() => {
    if (sessionId) {
      fetch(`/api/sessions?id=${encodeURIComponent(sessionId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((s: SessionLog | null) => {
          if (!s) { setNotFound(true); return; }
          const snapshot = s.dayRoutine ?? buildFallbackDay(s);
          setExisting(s);
          setDay(snapshot);
          applySession(s, snapshot);
        })
        .catch(() => setNotFound(true))
        .finally(() => setLoaded(true));
      return;
    }

    const template = getTemplate(templateId);
    if (!template) { setNotFound(true); setLoaded(true); return; }
    setDay(template);
    setExerciseLogs(emptyLogs(template));
    const draft = readDraft(draftKey);
    if (draft) applyDraft(draft);
    setLoaded(true);
  }, [sessionId, templateId, draftKey, applySession, applyDraft]);

  const totalSets = Object.values(exerciseLogs).reduce((n, l) => n + l.sets.filter((s) => s.value > 0).length, 0);
  const hasContent = totalSets > 0 || sessionNotes !== "" || sessionRpe > 0;

  useEffect(() => {
    if (!loaded || mode === "view" || saved || !hasContent) return;
    try {
      const draft: SessionDraft = { date, sessionStarted, exerciseLogs, sessionNotes, sessionRpe, savedAt: new Date().toISOString() };
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {}
  }, [loaded, mode, saved, hasContent, draftKey, date, sessionStarted, exerciseLogs, sessionNotes, sessionRpe]);

  const updateExerciseLog = useCallback((exerciseId: string, log: ExerciseLog) => {
    setExerciseLogs((prev) => ({ ...prev, [exerciseId]: log }));
  }, []);

  const startEditing = () => {
    const draft = readDraft(draftKey);
    if (draft) applyDraft(draft);
    setMode("edit");
  };

  const discardChanges = () => {
    removeDraft(draftKey);
    setDraftRestored(false);
    if (existing && day) {
      applySession(existing, day);
      setMode("view");
    } else if (day) {
      setExerciseLogs(emptyLogs(day));
      setSessionNotes("");
      setSessionRpe(0);
      setSessionStarted(new Date().toISOString());
      setDate(urlDate);
    }
  };

  const saveSession = async () => {
    if (!day) return;
    setSaving(true);
    const session: SessionLog = {
      id: existing?.id ?? `${templateId}-${Date.now()}`,
      dayType: existing?.dayType ?? templateId,
      dayLabel: day.label,
      date,
      startedAt: sessionStarted,
      completedAt: existing?.completedAt ?? new Date().toISOString(),
      exercises: Object.values(exerciseLogs).filter((l) => l.sets.length > 0),
      notes: sessionNotes || undefined,
      sessionRpe: sessionRpe || undefined,
      dayRoutine: day,
    };
    try {
      const res = await writeFetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(session) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      removeDraft(draftKey);
      setSaved(true);
      setTimeout(() => router.push("/"), 1200);
    } catch {
      alert("Échec de la sauvegarde. Tes données restent en brouillon sur ce téléphone — réessaie.");
    } finally {
      setSaving(false);
    }
  };

  const deleteSession = async () => {
    if (!existing || !confirm("Supprimer cette séance ?")) return;
    const res = await writeFetch(`/api/sessions?id=${encodeURIComponent(existing.id)}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) { alert("Échec de la suppression."); return; }
    removeDraft(draftKey);
    router.push("/");
  };

  const readOnly = mode === "view";

  if (!loaded) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <p className="text-[var(--text-dim)]">Chargement...</p>
      </main>
    );
  }

  if (notFound || !day) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center gap-4">
        <p className="text-[var(--text-dim)]">Séance introuvable</p>
        <button onClick={() => router.push("/")} className="text-[var(--accent)] underline">Retour</button>
      </main>
    );
  }

  if (saved) {
    return (
      <main className="flex-1 flex items-center justify-center bg-[var(--background)]">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--green-bg)] text-[var(--green)] flex items-center justify-center text-3xl mx-auto mb-4">✓</div>
          <p className="text-[var(--green)] font-bold text-lg">Séance sauvegardée !</p>
        </div>
      </main>
    );
  }

  const routineIds = new Set(day.sections.flatMap((s) => s.exercises.map((e) => e.id)));
  const orphans = readOnly ? Object.values(exerciseLogs).filter((l) => !routineIds.has(l.exerciseId) && l.sets.length > 0) : [];

  let headerStatus: React.ReactNode = <span className="text-xs text-[var(--text-dim)]">{totalSets} séries</span>;
  if (readOnly) {
    headerStatus = (
      <button onClick={startEditing} className="text-xs font-bold text-[var(--accent)] bg-[var(--accent)]/10 px-3 py-1.5 rounded-lg">
        Modifier
      </button>
    );
  } else if (existing) {
    headerStatus = <span className="text-xs text-[var(--text-dim)]">Mode édition</span>;
  }

  return (
    <main className={`flex-1 max-w-lg mx-auto w-full px-4 py-6 ${timerActive ? "pb-36" : "pb-8"}`}>
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => router.push("/")} className="text-[var(--accent)] text-sm font-medium">← Retour</button>
        {headerStatus}
      </div>

      <h1 className="text-xl font-extrabold text-[var(--foreground)] mb-0.5">{day.label}</h1>
      {readOnly ? (
        <p className="text-sm text-[var(--text-dim)] mb-1">{formatLong(date)}</p>
      ) : (
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)}
          className="block text-sm bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-2 py-1 mb-1.5 text-[var(--foreground)]" />
      )}
      {day.focus && <p className="text-sm text-[var(--text-dim)]">{day.focus}</p>}

      {day.brief && (
        <div className="border border-[var(--orange)]/40 bg-[var(--orange-bg)]/50 rounded-2xl p-4 mt-4">
          <h2 className="text-xs font-bold text-[var(--orange)] uppercase tracking-widest mb-2">Déroulé de la séance</h2>
          <ol className="space-y-2">
            {day.brief.map((step, i) => (
              <li key={i} className="flex gap-2 text-sm text-[var(--foreground)] leading-snug">
                <span className="shrink-0 font-bold text-[var(--orange)]">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="mb-6" />

      {draftRestored && !readOnly && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--orange-bg)] px-3 py-2 mb-4">
          <span className="text-xs text-[var(--orange)] font-medium">Brouillon non sauvegardé restauré</span>
          <button onClick={discardChanges} className="text-xs font-bold text-[var(--orange)] underline shrink-0">Jeter</button>
        </div>
      )}

      {day.sections.map((section, si) => (
        <div key={`${si}-${section.title}`} className="mb-6">
          <h2 className="text-xs font-bold text-[var(--text-dim)] uppercase tracking-widest mb-2">{section.title}</h2>
          {section.exercises.map((ex) => {
            const log = exerciseLogs[ex.id] || { exerciseId: ex.id, exerciseName: ex.name, tag: ex.tag, sets: [] };
            return (
              <ExerciseCard key={ex.id} exercise={ex} log={log}
                onLogUpdate={(l) => updateExerciseLog(ex.id, l)} onStartTimer={startTimer} readOnly={readOnly} />
            );
          })}
        </div>
      ))}

      {orphans.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-bold text-[var(--text-dim)] uppercase tracking-widest mb-2">Autres exercices</h2>
          {orphans.map((log) => (
            <div key={log.exerciseId} className="bg-white border border-[var(--border)] border-l-[3px] border-l-[var(--text-dim)] rounded-xl p-3 mb-2 shadow-sm">
              <div className="font-semibold text-sm text-[var(--foreground)]">{log.exerciseName}</div>
              <div className="mt-2 space-y-1">
                {log.sets.map((set, i) => (
                  <div key={i} className="flex items-center gap-2 py-1">
                    <span className="text-xs text-[var(--text-dim)] w-6 shrink-0 font-medium">#{i + 1}</span>
                    <span className="text-sm font-semibold">{log.tag === "run" ? runSetLabel(set) : `${set.value}${log.tag === "fl" || log.tag === "flag" ? "s" : " reps"}`}</span>
                    {set.weight > 0 && <span className="text-sm text-[var(--text-dim)]">+{set.weight}kg</span>}
                    {set.rpe > 0 && <span className="text-xs text-[var(--text-dim)]">@RPE {set.rpe}</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border border-[var(--border)] rounded-2xl p-4 bg-white shadow-sm mt-6">
        <h3 className="font-bold text-sm mb-3 text-[var(--foreground)]">Bilan de la séance</h3>

        {readOnly ? (
          <>
            {sessionRpe > 0 && <p className="text-sm">RPE global : <strong>{sessionRpe}</strong></p>}
            {sessionNotes && <p className="text-sm text-[var(--text-dim)] italic mt-2 whitespace-pre-line">{sessionNotes}</p>}
            {!sessionRpe && !sessionNotes && <p className="text-sm text-[var(--text-dim)]">Aucun bilan enregistré</p>}
          </>
        ) : (
          <>
            <div className="mb-3">
              <label className="text-xs text-[var(--text-dim)] block mb-1.5 font-medium">RPE global</label>
              <div className="flex gap-1.5">
                {[5, 6, 7, 8, 9, 10].map((v) => (
                  <button key={v} onClick={() => setSessionRpe(sessionRpe === v ? 0 : v)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                      sessionRpe === v ? "bg-[var(--accent)] text-white shadow-sm" : "bg-[var(--surface2)] text-[var(--text-dim)] border border-[var(--border)]"
                    }`}>{v}</button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label className="text-xs text-[var(--text-dim)] block mb-1.5 font-medium">Notes</label>
              <textarea value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Comment c'était ? Douleurs ? Progrès ?" rows={3}
                className="w-full bg-[var(--surface2)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm resize-none text-[var(--foreground)]" />
            </div>
            <button onClick={saveSession} disabled={saving || totalSets === 0}
              className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-colors ${
                totalSets === 0 ? "bg-[var(--surface2)] text-[var(--text-dim)] border border-[var(--border)] cursor-not-allowed"
                  : "bg-[var(--accent)] text-white shadow-sm active:opacity-90"
              }`}>
              {saving ? "Sauvegarde..." : `Sauvegarder (${totalSets} séries)`}
            </button>
            {existing && (
              <div className="flex gap-2 mt-3">
                <button onClick={discardChanges} className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-dim)] bg-[var(--surface2)] border border-[var(--border)]">
                  Annuler les modifications
                </button>
                <button onClick={deleteSession} className="py-2.5 px-4 rounded-xl text-xs font-semibold text-[var(--red)] bg-red-50 active:bg-red-100">
                  Supprimer
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {timerActive && <RestTimer key={timerKey} duration={timerDuration} exerciseName={timerExercise} onDismiss={() => setTimerActive(false)} />}
    </main>
  );
}

export default function SessionPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center text-[var(--text-dim)]">Chargement...</div>}>
      <SessionContent />
    </Suspense>
  );
}
