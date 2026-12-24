"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useState, useCallback, useEffect, useRef } from "react";
import { getTemplate } from "@/lib/templates";
import { formatLong, sessionDate, todayStr } from "@/lib/dates";
import { writeFetch } from "@/lib/write-client";
import { distanceAtPace, formatPace, parseNumber, parsePace, runSetLabel } from "@/lib/format";
import { DayRoutine, ExerciseDef, SetLog, ExerciseLog, SessionLog } from "@/lib/types";
import { getExerciseInfo, ExerciseInfo } from "@/lib/exercise-info";
import { useKeepAlive } from "@/app/components/use-keep-alive";
import { BackIcon, CheckIcon, ChevronDownIcon, InfoIcon, TimerIcon } from "@/app/components/icons";

const fieldBox = "w-full h-12 bg-raised-2 rounded-xl px-2 text-center";
const field = `${fieldBox} text-lg font-semibold text-paper placeholder:text-faint placeholder:font-normal placeholder:text-sm`;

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

function setLabel(tag: string, type: string | undefined, set: SetLog): string {
  if (tag === "run" || type === "run") return runSetLabel(set);
  if (type === "time") return `${set.value} min`;
  const isHold = type ? type === "hold" : tag === "fl" || tag === "flag";
  return `${set.value}${isHold ? " s" : " reps"}`;
}

/* ─── Exercise Info Sheet ─── */
function ExerciseInfoModal({ info, name, onClose }: { info: ExerciseInfo; name: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative bg-raised rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto px-5 pt-3 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full bg-line mx-auto mb-4" />
        <h3 className="display text-3xl mb-3">{name}</h3>
        <p className="text-sm text-paper mb-5 leading-relaxed">{info.description}</p>
        <h4 className="text-sm font-semibold mb-2">Points clés</h4>
        <ul className="space-y-2 mb-5">
          {info.cues.map((cue, i) => (
            <li key={i} className="text-sm text-paper flex gap-2.5 leading-snug">
              <CheckIcon className="w-4 h-4 shrink-0 mt-0.5 text-bolt" />{cue}
            </li>
          ))}
        </ul>
        <h4 className="text-sm font-semibold mb-2">Erreurs courantes</h4>
        <ul className="space-y-2 mb-6">
          {info.mistakes.map((m, i) => (
            <li key={i} className="text-sm text-dim flex gap-2.5 leading-snug">
              <span className="w-4 shrink-0 text-center text-danger font-bold">×</span>{m}
            </li>
          ))}
        </ul>
        <button onClick={onClose} className="w-full h-12 rounded-xl bg-raised-2 text-sm font-semibold">Fermer</button>
      </div>
    </div>
  );
}

/* ─── Rest Timer (real-time based, survives background) ─── */
function RestTimer({ duration, exerciseName, onDismiss }: { duration: number; exerciseName: string; onDismiss: () => void }) {
  const endTimeRef = useRef(0); // set when the effect starts the countdown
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
    <div className={`fixed bottom-0 left-0 right-0 z-40 safe-area-bottom ${done ? "bg-bolt text-ink" : "bg-raised text-paper"}`}>
      {!done && <div className="h-1 bg-line"><div className="h-full bg-bolt" style={{ width: `${progress * 100}%` }} /></div>}
      <div className="max-w-lg mx-auto px-5 py-3 flex items-center gap-4">
        <button onClick={tick} aria-label="Resynchroniser le chrono" className="display text-5xl shrink-0 min-w-24 text-left active:opacity-70">
          {done ? "GO" : formatTime(remaining)}
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold">{done ? "Repos terminé" : "Repos"}</div>
          <div className={`text-xs ${done ? "opacity-70" : "text-dim"}`}>{exerciseName}</div>
          {!done && <div className="text-[0.7rem] text-faint">Touche le chrono pour le resynchroniser</div>}
        </div>
        <button onClick={onDismiss} className={`h-11 px-4 rounded-xl text-sm font-bold ${done ? "bg-ink text-paper" : "bg-raised-2 text-dim"}`}>
          {done ? "OK" : "Passer"}
        </button>
      </div>
    </div>
  );
}

/* ─── Hold Timer (real-time based) ─── */
function HoldTimer({ onStop }: { onStop: (seconds: number) => void }) {
  const startRef = useRef(0); // set when the effect starts the clock
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    startRef.current = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
    }, 100);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/95" onClick={() => onStop(elapsed)}>
      <div className="text-sm text-dim mb-2">Maintien en cours</div>
      <div className="display text-[9rem] text-bolt mb-8">{elapsed}<span className="text-5xl text-dim"> s</span></div>
      <button onClick={(e) => { e.stopPropagation(); onStop(elapsed); }} className="h-14 px-12 rounded-2xl bg-bolt text-ink font-bold">
        Arrêter
      </button>
      <div className="text-xs text-faint mt-4">Ou touche n&apos;importe où</div>
    </div>
  );
}

/* ─── Number field: keeps what was typed, so "10," or "10.5" survive ─── */
function NumField({ value, onChange, placeholder, label }: {
  value: number; onChange: (n: number) => void; placeholder: string; label: string;
}) {
  const [text, setText] = useState(value ? String(value) : "");
  const [seen, setSeen] = useState(value);
  // The value changed from outside (hold timer, restored draft): show it
  if (value !== seen) {
    setSeen(value);
    if (parseNumber(text) !== value) setText(value ? String(value) : "");
  }
  return (
    <input type="text" inputMode="decimal" placeholder={placeholder} aria-label={label} value={text}
      onChange={(e) => {
        const next = e.target.value.replace(/[^0-9.,:]/g, "");
        const n = parseNumber(next);
        setText(next);
        setSeen(n);
        onChange(n);
      }}
      className={field} />
  );
}

/* ─── Set Input Row ─── */
function SetInput({ exercise, setIndex, set, onUpdate, readOnly }: {
  exercise: ExerciseDef; setIndex: number; set: SetLog; onUpdate: (set: SetLog) => void; readOnly: boolean;
}) {
  const isHold = exercise.type === "hold";
  const isRun = exercise.type === "run";
  const isMinutes = isRun || exercise.type === "time";
  const [holdTimerActive, setHoldTimerActive] = useState(false);
  const [paceText, setPaceText] = useState(set.distanceKm && set.value ? formatPace((set.value * 60) / set.distanceKm) : "");
  const pace = parsePace(paceText);
  let placeholder = "reps";
  if (isMinutes) placeholder = "min";
  else if (isHold) placeholder = "sec";

  if (readOnly) {
    return (
      <div className="flex items-baseline gap-3 py-1">
        <span className="display text-lg text-faint w-5 shrink-0">{setIndex + 1}</span>
        <span className="text-[0.95rem] font-semibold">{setLabel(exercise.tag, exercise.type, set)}</span>
        {set.weight > 0 && <span className="text-sm text-dim">+{set.weight} kg</span>}
        {set.rpe > 0 && <span className="text-sm text-dim ml-auto">RPE {set.rpe}</span>}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 py-1">
        <span className="display text-xl text-faint w-5 shrink-0">{setIndex + 1}</span>
        <div className="flex-1 flex gap-2">
          <div className="flex-1 flex gap-2">
            <NumField value={set.value} placeholder={placeholder} label={placeholder}
              onChange={(n) => onUpdate(isRun ? { ...set, value: n, distanceKm: pace && n ? distanceAtPace(n, pace) : undefined } : { ...set, value: n })} />
            {isHold && (
              <button onClick={() => setHoldTimerActive(true)} aria-label="Chronométrer le maintien"
                className="shrink-0 w-12 h-12 bg-raised-2 rounded-xl text-bolt flex items-center justify-center">
                <TimerIcon className="w-5 h-5" />
              </button>
            )}
          </div>
          {isRun && (
            <div className="w-24">
              <input type="text" inputMode="decimal" placeholder="min/km" aria-label="Allure en minutes par kilomètre" value={paceText}
                onChange={(e) => {
                  const next = e.target.value.replace(/[^0-9.,:'’]/g, "");
                  const p = parsePace(next);
                  setPaceText(next);
                  onUpdate({ ...set, distanceKm: p && set.value ? distanceAtPace(set.value, p) : undefined });
                }}
                onBlur={() => { if (pace) setPaceText(formatPace(pace)); }}
                className={field} />
            </div>
          )}
          {!isMinutes && exercise.tag !== "prehab" && (
            <div className="w-20">
              <NumField value={set.weight} placeholder="kg" label="kg" onChange={(n) => onUpdate({ ...set, weight: n })} />
            </div>
          )}
          <div className="w-16">
            <select value={set.rpe || ""} onChange={(e) => onUpdate({ ...set, rpe: Number.parseInt(e.target.value) || 0 })}
              aria-label="RPE de la série"
              className={`${fieldBox} appearance-none ${set.rpe ? "text-lg font-semibold text-paper" : "text-sm text-faint"}`}>
              <option value="">RPE</option>
              {[5, 6, 7, 8, 9, 10].map((v) => (<option key={v} value={v}>{v}</option>))}
            </select>
          </div>
        </div>
      </div>
      {isRun && set.value > 0 && set.distanceKm ? (
        <p className="text-xs text-faint pl-7 pb-1">{runSetLabel(set)}</p>
      ) : null}
      {holdTimerActive && <HoldTimer onStop={(sec) => { setHoldTimerActive(false); onUpdate({ ...set, value: sec }); }} />}
    </>
  );
}

/* ─── Exercise Row ─── */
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

  const infoButton = info && (
    <button onClick={(e) => { e.stopPropagation(); setShowInfo(true); }} aria-label={`Conseils pour ${exercise.name}`}
      className="w-11 h-11 -my-2 shrink-0 flex items-center justify-center text-faint active:text-paper">
      <InfoIcon className="w-5 h-5" />
    </button>
  );
  const infoSheet = showInfo && info && <ExerciseInfoModal info={info} name={exercise.name} onClose={() => setShowInfo(false)} />;

  // Warm-up items are ticked off, not logged set by set
  if (isPrehab) {
    const done = completedSets > 0;
    const toggle = () => {
      if (done) onLogUpdate({ ...log, sets: [] });
      else onLogUpdate({ ...log, sets: [{ value: 1, weight: 0, rpe: 0, completedAt: new Date().toISOString() }] });
    };
    const mark = (
      <span className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center ${done ? "bg-paper text-ink" : "border border-faint"}`}>
        {done && <CheckIcon className="w-4 h-4" />}
      </span>
    );
    const text = (
      <span className="flex-1 min-w-0 text-left">
        <span className={`block text-[0.95rem] font-medium leading-snug ${done ? "text-faint line-through" : "text-paper"}`}>{exercise.name}</span>
        <span className="block text-xs text-dim">{exercise.prescription}</span>
      </span>
    );
    return (
      <div className="flex items-center gap-1 border-t border-line">
        {readOnly
          ? <div className="flex-1 flex items-center gap-3 py-3">{mark}{text}</div>
          : <button onClick={toggle} aria-pressed={done} className="flex-1 flex items-center gap-3 py-3 active:opacity-60">{mark}{text}</button>}
        {infoButton}
        {infoSheet}
      </div>
    );
  }

  let unit = "série";
  if (isRun) unit = "ligne";
  else if (isHold) unit = "maintien";
  if (completedSets > 1) unit += "s";

  return (
    <div className="border-t border-line">
      <div className="flex items-center gap-1">
        <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="flex-1 min-w-0 flex items-center gap-3 py-3.5 text-left active:opacity-60">
          <span className="flex-1 min-w-0">
            <span className="block text-base font-semibold leading-snug">{exercise.name}</span>
            <span className="block text-sm text-dim mt-0.5">
              {exercise.prescription}{exercise.rest && (isRun ? `, récup ${exercise.rest} en footing très lent` : `, ${exercise.rest} de repos`)}
            </span>
          </span>
          {completedSets > 0 && (
            <span className="shrink-0 text-right">
              <span className="display block text-2xl text-bolt">{completedSets}</span>
              <span className="block text-[0.65rem] text-faint">{unit}</span>
            </span>
          )}
          <ChevronDownIcon className={`w-4 h-4 shrink-0 text-faint transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
        {infoButton}
      </div>

      {expanded && (
        <div className="pb-4">
          {exercise.note && <p className="text-sm text-dim leading-snug mb-3">{exercise.note}</p>}

          {!readOnly && log.sets.length > 0 && (
            <div className="flex items-center gap-2 mb-0.5 text-[0.7rem] text-faint">
              <span className="w-5" />
              <div className="flex-1 flex gap-2">
                <span className="flex-1 text-center">{isRun ? "Minutes" : isHold ? "Secondes" : "Reps"}</span>
                {isHold && <span className="w-12" />}
                <span className={`${isRun ? "w-24" : "w-20"} text-center`}>{isRun ? "Allure" : "Kg"}</span>
                <span className="w-16 text-center">RPE</span>
              </div>
            </div>
          )}

          {log.sets.map((set, i) => (
            <SetInput key={i} exercise={exercise} setIndex={i} set={set} onUpdate={(s) => updateSet(i, s)} readOnly={readOnly} />
          ))}
          {readOnly && log.sets.length === 0 && <p className="text-sm text-faint">Rien d&apos;enregistré pour cet exercice.</p>}

          {!readOnly && (
            <div className="flex gap-2 mt-3">
              <button onClick={addSet} className="flex-1 h-12 rounded-xl border border-bolt text-bolt text-sm font-bold active:bg-bolt-soft">
                {isRun ? "+ Ligne" : "+ Série"}
              </button>
              {log.sets.length > 0 && (
                <button onClick={removeLastSet} className="h-12 px-4 rounded-xl text-sm font-semibold text-danger active:opacity-60">
                  Retirer
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {infoSheet}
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
  const map: Record<string, string> = { fl: "Front Lever", hspu: "HSPU", flag: "Human Flag", prehab: "Échauffement", acc: "Accessoires", core: "Core", run: "Course", climb: "Escalade" };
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

    // The draft lives in localStorage, which only exists in the browser: read it after mount
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const template = getTemplate(templateId);
      if (!template) { setNotFound(true); setLoaded(true); return; }
      setDay(template);
      setExerciseLogs(emptyLogs(template));
      const draft = readDraft(draftKey);
      if (draft) applyDraft(draft);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [sessionId, templateId, draftKey, applySession, applyDraft]);

  const totalSets = Object.values(exerciseLogs).reduce((n, l) => n + l.sets.filter((s) => s.value > 0).length, 0);
  const hasContent = totalSets > 0 || sessionNotes !== "" || sessionRpe > 0;
  const canSave = totalSets > 0 || sessionNotes.trim() !== "" || sessionRpe > 0;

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
        <p className="text-sm text-dim">Chargement de la séance…</p>
      </main>
    );
  }

  if (notFound || !day) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="display text-3xl">Séance introuvable</p>
        <p className="text-sm text-dim">Elle a peut-être été supprimée, ou le lien n&apos;est plus bon.</p>
        <button onClick={() => router.push("/")} className="h-12 px-6 rounded-xl bg-bolt text-ink text-sm font-bold">Retour aux semaines</button>
      </main>
    );
  }

  if (saved) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-bolt text-ink flex items-center justify-center mx-auto mb-5"><CheckIcon className="w-9 h-9" /></div>
          <p className="display text-3xl">Séance sauvegardée</p>
        </div>
      </main>
    );
  }

  const routineIds = new Set(day.sections.flatMap((s) => s.exercises.map((e) => e.id)));
  const orphans = readOnly ? Object.values(exerciseLogs).filter((l) => !routineIds.has(l.exerciseId) && l.sets.length > 0) : [];

  let headerStatus: React.ReactNode = <span className="text-sm text-dim">{totalSets} série{totalSets > 1 ? "s" : ""}</span>;
  if (readOnly) {
    headerStatus = (
      <button onClick={startEditing} className="h-11 px-4 rounded-xl bg-raised-2 text-sm font-semibold">Modifier</button>
    );
  } else if (existing) {
    headerStatus = <span className="text-sm text-bolt font-semibold">Modification</span>;
  }

  return (
    <main className={`flex-1 max-w-lg mx-auto w-full px-5 pt-3 ${timerActive ? "pb-40" : "pb-10"}`}>
      <div className="flex items-center justify-between mb-5">
        <button onClick={() => router.push("/")} className="h-11 -ml-2 pr-3 flex items-center gap-1 text-sm font-semibold text-dim active:text-paper">
          <BackIcon className="w-5 h-5" />Semaines
        </button>
        {headerStatus}
      </div>

      <h1 className="display text-4xl mb-2">{day.label}</h1>
      {readOnly ? (
        <p className="text-sm text-paper">{formatLong(date)}</p>
      ) : (
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date de la séance"
          className="block h-11 bg-raised-2 rounded-xl px-3 text-paper" />
      )}
      {day.focus && <p className="text-sm text-dim mt-1.5">{day.focus}</p>}

      {draftRestored && !readOnly && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-bolt-soft px-4 py-3 mt-4">
          <span className="text-sm text-bolt">Brouillon non sauvegardé restauré</span>
          <button onClick={discardChanges} className="text-sm font-bold text-bolt underline underline-offset-2 shrink-0">Jeter</button>
        </div>
      )}

      {day.brief && (
        <section className="bg-raised rounded-2xl px-4 py-4 mt-5">
          <h2 className="text-sm font-semibold mb-3">Déroulé de la séance</h2>
          <ol className="space-y-3">
            {day.brief.map((step, i) => (
              <li key={i} className="flex gap-3 text-[0.95rem] leading-snug">
                <span className="display text-2xl text-bolt w-5 shrink-0">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {day.briefNotes?.map((note) => (
            <p key={note} className="text-sm text-dim leading-snug mt-3 first-of-type:border-t first-of-type:border-line first-of-type:pt-3">{note}</p>
          ))}
        </section>
      )}

      {day.sections.map((section, si) => (
        <section key={`${si}-${section.title}`} className="mt-8">
          <h2 className="text-sm font-semibold text-dim mb-2">{section.title}</h2>
          <div className="border-b border-line">
            {section.exercises.map((ex) => {
              const log = exerciseLogs[ex.id] || { exerciseId: ex.id, exerciseName: ex.name, tag: ex.tag, sets: [] };
              return (
                <ExerciseCard key={ex.id} exercise={ex} log={log}
                  onLogUpdate={(l) => updateExerciseLog(ex.id, l)} onStartTimer={startTimer} readOnly={readOnly} />
              );
            })}
          </div>
        </section>
      ))}

      {orphans.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-dim mb-2">Autres exercices</h2>
          <div className="border-b border-line">
            {orphans.map((log) => (
              <div key={log.exerciseId} className="border-t border-line py-3">
                <div className="text-base font-semibold">{log.exerciseName}</div>
                {log.sets.map((set, i) => (
                  <div key={i} className="flex items-baseline gap-3 py-1">
                    <span className="display text-lg text-faint w-5 shrink-0">{i + 1}</span>
                    <span className="text-[0.95rem] font-semibold">{setLabel(log.tag, undefined, set)}</span>
                    {set.weight > 0 && <span className="text-sm text-dim">+{set.weight} kg</span>}
                    {set.rpe > 0 && <span className="text-sm text-dim ml-auto">RPE {set.rpe}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="display text-3xl mb-4">Bilan de la séance</h2>

        {readOnly ? (
          <>
            {sessionRpe > 0 && (
              <p className="flex items-baseline gap-2 mb-3"><span className="display text-5xl text-bolt">{sessionRpe}</span><span className="text-sm text-dim">RPE global</span></p>
            )}
            {sessionNotes && <p className="text-[0.95rem] text-paper leading-relaxed whitespace-pre-line">{sessionNotes}</p>}
            {!sessionRpe && !sessionNotes && <p className="text-sm text-dim">Aucun bilan enregistré pour cette séance.</p>}
          </>
        ) : (
          <>
            <div className="mb-5">
              <label className="text-sm text-dim block mb-2">RPE global</label>
              <div className="flex gap-2">
                {[5, 6, 7, 8, 9, 10].map((v) => (
                  <button key={v} onClick={() => setSessionRpe(sessionRpe === v ? 0 : v)} aria-pressed={sessionRpe === v}
                    className={`display flex-1 h-12 rounded-xl text-2xl ${sessionRpe === v ? "bg-bolt text-ink" : "bg-raised-2 text-dim"}`}>{v}</button>
                ))}
              </div>
            </div>
            <div className="mb-6">
              <label htmlFor="session-notes" className="text-sm text-dim block mb-2">Notes</label>
              <textarea id="session-notes" value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Sensations, douleurs, progrès" rows={4}
                className="w-full bg-raised-2 rounded-xl px-4 py-3 resize-none text-paper placeholder:text-faint" />
            </div>
            <button onClick={saveSession} disabled={saving || !canSave}
              className={`w-full h-14 rounded-2xl font-bold ${!canSave ? "bg-raised-2 text-faint" : "bg-bolt text-ink active:opacity-90"}`}>
              {saving ? "Sauvegarde…" : totalSets > 0 ? `Sauvegarder (${totalSets} séries)` : "Sauvegarder comme non faite"}
            </button>
            {!canSave && <p className="text-xs text-faint text-center mt-2">Enregistre une série, ou explique en note pourquoi la séance n&apos;a pas eu lieu.</p>}
            {canSave && totalSets === 0 && <p className="text-xs text-faint text-center mt-2">Aucune série : la séance apparaîtra comme non faite, avec ta note.</p>}
            {existing && (
              <div className="flex items-center justify-between mt-4">
                <button onClick={discardChanges} className="h-11 text-sm font-semibold text-dim active:text-paper">Annuler les modifications</button>
                <button onClick={deleteSession} className="h-11 text-sm font-semibold text-danger active:opacity-60">Supprimer</button>
              </div>
            )}
          </>
        )}
      </section>

      {timerActive && <RestTimer key={timerKey} duration={timerDuration} exerciseName={timerExercise} onDismiss={() => setTimerActive(false)} />}
    </main>
  );
}

export default function SessionPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center text-sm text-dim">Chargement de la séance…</div>}>
      <SessionContent />
    </Suspense>
  );
}
