"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SessionLog, SkillTag } from "@/lib/types";
import { getTemplate, pickerTemplates } from "@/lib/templates";
import { RUN_PLAN_NAME, runWeekOf } from "@/lib/run-plan";
import { blockFor, blockWeekLabel, plannedFor, PlannedSession, PROGRAM_END, PROGRAM_START } from "@/lib/program";
import { addDays, formatLong, formatShort, mondayOf, parseDateStr, sessionDate, todayStr } from "@/lib/dates";
import { CheckIcon, ChevronIcon, DashIcon, PlusIcon } from "@/app/components/icons";
import { isSkipped } from "@/lib/format";

const tagWord: Partial<Record<SkillTag, string>> = { fl: "Front lever", hspu: "HSPU", flag: "Drapeau", acc: "Force", run: "Course", climb: "Escalade" };
const weekdays = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];

function rpeTone(rpe: number): string {
  if (rpe <= 7) return "text-paper";
  if (rpe <= 8) return "text-bolt";
  return "text-danger";
}

function shortLabel(label: string): string {
  return label.startsWith("Jour ") && label.includes(" — ") ? label.split(" — ")[1] : label;
}

function sessionTags(s: SessionLog): SkillTag[] {
  if (s.dayRoutine) return s.dayRoutine.tags;
  const skills = [...new Set(s.exercises.map((e) => e.tag))].filter((t) => t === "fl" || t === "hspu" || t === "flag" || t === "run" || t === "climb");
  return skills.length > 0 ? skills : ["acc"];
}

const words = (tags: SkillTag[]) => tags.map((t) => tagWord[t]).filter(Boolean).join(", ");

function DoneRow({ session }: { session: SessionLog }) {
  const skipped = isSkipped(session);
  return (
    <Link href={`/session?id=${encodeURIComponent(session.id)}`} className="flex items-center gap-3 py-1.5 active:opacity-60">
      {skipped ? (
        <span className="shrink-0 w-6 h-6 rounded-full border border-line text-faint flex items-center justify-center"><DashIcon className="w-3.5 h-3.5" /></span>
      ) : (
        <span className="shrink-0 w-6 h-6 rounded-full bg-paper text-ink flex items-center justify-center"><CheckIcon className="w-3.5 h-3.5" /></span>
      )}
      <span className="flex-1 min-w-0">
        <span className={`block text-[0.95rem] font-semibold leading-snug ${skipped ? "text-dim" : ""}`}>{shortLabel(session.dayLabel)}</span>
        <span className="block text-xs text-dim truncate">{skipped ? `Non faite${session.notes ? ` : ${session.notes}` : ""}` : words(sessionTags(session))}</span>
      </span>
      {session.sessionRpe ? (
        <span className={`shrink-0 text-right ${rpeTone(session.sessionRpe)}`}>
          <span className="display block text-xl">{session.sessionRpe}</span>
          <span className="block text-[0.65rem] text-faint">RPE</span>
        </span>
      ) : null}
    </Link>
  );
}

function PlannedRow({ planned, date, isToday, isPast }: { planned: PlannedSession; date: string; isToday: boolean; isPast: boolean }) {
  const startable = !!planned.template && !!getTemplate(planned.template);
  const href = `/session?template=${planned.template}&date=${date}`;

  if (isToday && startable) {
    return (
      <Link href={href} className="flex items-center gap-3 rounded-2xl bg-bolt text-ink px-4 py-3.5 active:opacity-90">
        <span className="flex-1 min-w-0">
          <span className="block text-base font-bold leading-snug">{planned.label}</span>
          <span className="block text-xs font-medium opacity-70">À faire aujourd&apos;hui</span>
        </span>
        <ChevronIcon className="w-5 h-5 shrink-0" />
      </Link>
    );
  }

  const body = (
    <>
      <span className={`shrink-0 w-6 h-6 rounded-full border ${isPast ? "border-line" : "border-faint border-dashed"}`} />
      <span className="flex-1 min-w-0">
        <span className={`block text-[0.95rem] font-medium leading-snug ${isPast ? "text-faint" : "text-dim"}`}>{planned.label}</span>
        <span className="block text-xs text-faint">{isPast ? "Non faite" : words(planned.tags)}</span>
      </span>
    </>
  );
  if (!startable) return <div className="flex items-center gap-3 py-1.5">{body}</div>;
  return <Link href={href} className="flex items-center gap-3 py-1.5 active:opacity-60">{body}</Link>;
}

/** Runs have one template per plan week, so one logged on another day still counts as done */
function isDone(planned: PlannedSession, sessions: SessionLog[], loggedTypes: Set<string>): boolean {
  if (!planned.template) return sessions.length > 0;
  if (planned.template.startsWith("run-")) return loggedTypes.has(planned.template);
  return sessions.some((s) => s.dayType === planned.template);
}

function DayRow({ date, sessions, loggedTypes, onAdd }: {
  date: string; sessions: SessionLog[]; loggedTypes: Set<string>; onAdd: (date: string) => void;
}) {
  const today = todayStr();
  const isToday = date === today;
  const planned = plannedFor(date).filter((p) => !isDone(p, sessions, loggedTypes));
  const empty = sessions.length === 0 && planned.length === 0;
  const d = parseDateStr(date);
  let numeralTone = "text-paper";
  if (isToday) numeralTone = "text-bolt";
  else if (empty) numeralTone = "text-faint";

  return (
    <div className="flex items-start gap-3 py-2.5 border-t border-line">
      <div className="w-10 shrink-0 text-center pt-0.5">
        <div className={`display text-[1.9rem] ${numeralTone}`}>{String(d.getDate()).padStart(2, "0")}</div>
        <div className={`text-[0.7rem] ${isToday ? "text-bolt font-semibold" : "text-faint"}`}>{weekdays[d.getDay()]}</div>
      </div>
      <div className="flex-1 min-w-0 space-y-1.5 pt-0.5">
        {sessions.map((s) => <DoneRow key={s.id} session={s} />)}
        {planned.map((p) => <PlannedRow key={p.label} planned={p} date={date} isToday={isToday} isPast={date < today} />)}
      </div>
      <button onClick={() => onAdd(date)} aria-label={`Ajouter une séance le ${formatLong(date)}`}
        className="w-11 h-11 -mr-2 shrink-0 flex items-center justify-center text-faint active:text-paper">
        <PlusIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

function WeekBlock({ monday, sessionsByDate, loggedTypes, onAdd }: {
  monday: string;
  sessionsByDate: Map<string, SessionLog[]>;
  loggedTypes: Set<string>;
  onAdd: (date: string) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const isCurrentWeek = monday === mondayOf(todayStr());
  const weekBlocks = [...new Set(days.map((d) => blockFor(d)).filter((b) => b !== undefined))];
  const runWeek = runWeekOf(monday);
  const labels = [
    ...weekBlocks.map((b) => [b.short, blockWeekLabel(b, monday)].filter(Boolean).join(" ")),
    ...(runWeek ? [`Run S${runWeek}`] : []),
  ];

  return (
    <section className="mb-8">
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <h2 className={`display text-2xl ${isCurrentWeek ? "text-paper" : "text-dim"}`}>
          {formatShort(days[0])} – {formatShort(days[6])}
        </h2>
        <p className="text-xs text-faint text-right">{labels.join(", ")}</p>
      </div>
      <div className="border-b border-line">
        {days.map((d) => <DayRow key={d} date={d} sessions={sessionsByDate.get(d) ?? []} loggedTypes={loggedTypes} onAdd={onAdd} />)}
      </div>
    </section>
  );
}

function TemplatePicker({ date, onClose }: { date: string; onClose: () => void }) {
  const router = useRouter();
  const all = pickerTemplates(date);
  const groups = [
    { title: "Salle", items: all.filter((t) => !t.tags.includes("run") && !t.tags.includes("climb")) },
    { title: "Autre", items: all.filter((t) => t.tags.includes("climb")) },
    { title: "Course", items: all.filter((t) => t.tags.includes("run")) },
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative bg-raised rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto px-5 pt-3 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full bg-line mx-auto mb-4" />
        <h3 className="display text-3xl">Nouvelle séance</h3>
        <p className="text-sm text-dim mb-4">{formatLong(date)}</p>
        {groups.map((g) => (
          <div key={g.title} className="mb-4">
            <h4 className="text-xs font-semibold text-faint mb-1">{g.title}</h4>
            <div className="border-b border-line">
              {g.items.map((t) => (
                <button key={t.id} onClick={() => router.push(`/session?template=${t.id}&date=${date}`)}
                  className="w-full text-left flex items-center gap-3 py-3 border-t border-line active:opacity-60">
                  <span className="flex-1 min-w-0">
                    <span className="block text-[0.95rem] font-semibold leading-snug">{t.label}</span>
                    <span className="block text-xs text-dim">{t.focus}</span>
                  </span>
                  <ChevronIcon className="w-4 h-4 shrink-0 text-faint" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [sessions, setSessions] = useState<SessionLog[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [pickerDate, setPickerDate] = useState<string | null>(null);
  const currentWeekRef = useRef<HTMLDivElement>(null);

  const today = todayStr();
  const currentMonday = mondayOf(today);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((data) => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setError(true))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) currentWeekRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [loaded]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, SessionLog[]>();
    for (const s of [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
      const d = sessionDate(s);
      map.set(d, [...(map.get(d) ?? []), s]);
    }
    return map;
  }, [sessions]);

  const loggedTypes = useMemo(() => new Set(sessions.map((s) => s.dayType)), [sessions]);

  const lastPlanned = mondayOf(PROGRAM_END);
  const ahead = addDays(currentMonday, 14);
  const lastMonday = lastPlanned > ahead ? lastPlanned : ahead;
  const mondays: string[] = [];
  for (let m = mondayOf(PROGRAM_START); m <= lastMonday; m = addDays(m, 7)) mondays.push(m);

  // Date-dependent text waits for the client: the page is prerendered at build time
  const currentBlock = loaded ? blockFor(today) : undefined;

  return (
    <main className="flex-1 max-w-lg mx-auto w-full px-5">
      <header className="sticky top-0 z-20 bg-ink pt-5 pb-3 mb-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="display text-4xl min-w-0 pt-1">Entraînement</h1>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={() => currentWeekRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="h-11 px-3 text-sm font-semibold text-dim active:text-paper">
              Aujourd&apos;hui
            </button>
            <button onClick={() => setPickerDate(today)} aria-label="Nouvelle séance aujourd'hui"
              className="w-11 h-11 rounded-full bg-bolt text-ink flex items-center justify-center active:opacity-90">
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
        <p className="text-sm text-dim min-h-5 mt-1">{loaded && (currentBlock?.name ?? (runWeekOf(today) ? RUN_PLAN_NAME : "Hors bloc"))}</p>
      </header>

      {!loaded && <p className="text-sm text-dim py-12">Chargement des séances…</p>}
      {error && <p className="text-sm text-danger mb-4">Les séances n&apos;ont pas pu être chargées. Vérifie ta connexion, puis recharge la page.</p>}

      {loaded && mondays.map((m) => (
        <div key={m} ref={m === currentMonday ? currentWeekRef : undefined} className="scroll-mt-28">
          <WeekBlock monday={m} sessionsByDate={sessionsByDate} loggedTypes={loggedTypes} onAdd={setPickerDate} />
        </div>
      ))}

      {pickerDate && <TemplatePicker date={pickerDate} onClose={() => setPickerDate(null)} />}
    </main>
  );
}
