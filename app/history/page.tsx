"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { SessionLog, SetLog } from "@/lib/types";
import { parseDateStr, sessionDate } from "@/lib/dates";
import { ChevronDownIcon } from "@/app/components/icons";

const months = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
import { runSetLabel } from "@/lib/format";

/** Span between first and last logged set: startedAt/completedAt are unreliable when a session is saved later */
function formatDuration(session: SessionLog): string {
  const times = session.exercises.flatMap((e) => e.sets.map((s) => new Date(s.completedAt).getTime()));
  if (times.length < 2) return "";
  const min = Math.round((Math.max(...times) - Math.min(...times)) / 60000);
  return min >= 5 && min <= 240 ? `${min} min` : "";
}

function rpeTone(rpe: number): string {
  if (rpe <= 7) return "text-paper";
  if (rpe <= 8) return "text-bolt";
  return "text-danger";
}

function setText(tag: string, set: SetLog): string {
  if (tag === "run") return runSetLabel(set);
  if (tag === "climb") return `${set.value} min`;
  const unit = tag === "fl" || tag === "flag" ? " s" : "";
  return `${set.value}${unit}${set.weight > 0 ? ` +${set.weight} kg` : ""}`;
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((data) => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="flex-1 max-w-lg mx-auto w-full px-5 pt-5 pb-6">
      <h1 className="display text-4xl">Historique</h1>
      <p className="text-sm text-dim mt-1 mb-6 min-h-5">
        {loading && "Chargement des séances…"}
        {!loading && !failed && `${sessions.length} séance${sessions.length === 1 ? "" : "s"} enregistrée${sessions.length === 1 ? "" : "s"}`}
      </p>

      {failed && <p className="text-sm text-danger">Les séances n&apos;ont pas pu être chargées. Vérifie ta connexion, puis recharge la page.</p>}
      {!loading && !failed && sessions.length === 0 && (
        <p className="text-sm text-dim">Aucune séance pour l&apos;instant. Lance la première depuis l&apos;onglet Semaines.</p>
      )}

      <div className={sessions.length > 0 ? "border-b border-line" : ""}>
        {sessions.map((session) => {
          const isExpanded = expanded === session.id;
          const logged = session.exercises.filter((e) => e.tag !== "prehab" && e.sets.length > 0);
          const totalSets = logged.reduce((n, e) => n + e.sets.length, 0);
          const d = parseDateStr(sessionDate(session));
          const meta = totalSets === 0 ? "Non faite" : [`${totalSets} série${totalSets === 1 ? "" : "s"}`, formatDuration(session)].filter(Boolean).join(", ");

          return (
            <div key={session.id} className="border-t border-line">
              <button onClick={() => setExpanded(isExpanded ? null : session.id)} aria-expanded={isExpanded}
                className="w-full text-left flex items-center gap-3 py-3 active:opacity-60">
                <span className="w-10 shrink-0 text-center">
                  <span className="display block text-[1.9rem]">{String(d.getDate()).padStart(2, "0")}</span>
                  <span className="block text-[0.7rem] text-faint">{months[d.getMonth()]}</span>
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[0.95rem] font-semibold leading-snug">{session.dayLabel}</span>
                  <span className="block text-xs text-dim">{meta}</span>
                </span>
                {session.sessionRpe ? (
                  <span className={`shrink-0 text-right ${rpeTone(session.sessionRpe)}`}>
                    <span className="display block text-xl">{session.sessionRpe}</span>
                    <span className="block text-[0.65rem] text-faint">RPE</span>
                  </span>
                ) : null}
                <ChevronDownIcon className={`w-4 h-4 shrink-0 text-faint transition-transform ${isExpanded ? "rotate-180" : ""}`} />
              </button>

              {isExpanded && (
                <div className="pl-[3.25rem] pb-4 space-y-3">
                  {logged.map((ex) => (
                    <div key={ex.exerciseId}>
                      <div className="text-sm font-semibold">{ex.exerciseName}</div>
                      <div className="text-sm text-dim">{ex.sets.map((set) => setText(ex.tag, set)).join(",  ")}</div>
                    </div>
                  ))}
                  {session.notes && <p className="text-sm text-paper leading-relaxed whitespace-pre-line pt-1">{session.notes}</p>}
                  <Link href={`/session?id=${encodeURIComponent(session.id)}`} className="inline-flex items-center h-11 px-4 rounded-xl bg-raised-2 text-sm font-semibold">
                    Ouvrir la séance
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
