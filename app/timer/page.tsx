"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useKeepAlive } from "@/app/components/use-keep-alive";
import { PauseIcon, PlayIcon } from "@/app/components/icons";

const presets = [
  { label: "30s", seconds: 30 },
  { label: "1:00", seconds: 60 },
  { label: "1:30", seconds: 90 },
  { label: "2:00", seconds: 120 },
  { label: "2:30", seconds: 150 },
  { label: "3:00", seconds: 180 },
  { label: "5:00", seconds: 300 },
];

type Mode = "countdown" | "stopwatch";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TimerPage() {
  const [mode, setMode] = useState<Mode>("countdown");
  const [duration, setDuration] = useState(150); // 2:30 default
  const [remaining, setRemaining] = useState(150);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);

  // Keep iOS tab alive while timer is running
  useKeepAlive(running);
  // Real-time refs — survive background throttling
  const endTimeRef = useRef(0); // countdown: when it ends
  const startTimeRef = useRef(0); // stopwatch: when it started
  const pausedElapsedRef = useRef(0); // stopwatch: elapsed at pause

  const clear = useCallback(() => {}, []);

  // Countdown — real-time based
  useEffect(() => {
    if (!running || mode !== "countdown") return;
    endTimeRef.current = Date.now() + remaining * 1000;

    const tick = () => {
      const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setRunning(false);
        if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 200]);
      }
    };

    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  // `remaining` is only read when the countdown starts or resumes; depending on it would restart the interval every tick
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  // Stopwatch — real-time based
  useEffect(() => {
    if (!running || mode !== "stopwatch") return;
    startTimeRef.current = Date.now() - pausedElapsedRef.current * 1000;

    const tick = () => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    };

    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [running, mode]);

  const handleStart = () => {
    if (mode === "countdown" && remaining === 0) setRemaining(duration);
    if (mode === "stopwatch") pausedElapsedRef.current = elapsed;
    setRunning(true);
  };

  const handlePause = () => {
    setRunning(false);
    if (mode === "stopwatch") pausedElapsedRef.current = elapsed;
  };

  const handleReset = () => {
    setRunning(false);
    if (mode === "countdown") setRemaining(duration);
    else { setElapsed(0); pausedElapsedRef.current = 0; }
  };

  const selectPreset = (seconds: number) => {
    setDuration(seconds);
    setRemaining(seconds);
    setRunning(false);
    clear();
  };

  const switchMode = (m: Mode) => {
    clear();
    setRunning(false);
    setMode(m);
    if (m === "countdown") setRemaining(duration);
    else setElapsed(0);
  };

  const progress = mode === "countdown" && duration > 0
    ? (duration - remaining) / duration
    : 0;

  const displayTime = mode === "countdown" ? remaining : elapsed;
  const done = mode === "countdown" && remaining === 0 && !running;

  return (
    <main className="flex-1 max-w-lg mx-auto w-full px-5 pt-5 pb-6 flex flex-col">
      <h1 className="display text-4xl mb-4">Chrono</h1>

      <div className="flex gap-1 bg-raised rounded-xl p-1 mb-6" role="tablist">
        {([["countdown", "Minuteur"], ["stopwatch", "Chrono"]] as const).map(([key, label]) => (
          <button key={key} role="tab" aria-selected={mode === key} onClick={() => switchMode(key)}
            className={`flex-1 h-10 rounded-lg text-sm font-semibold ${mode === key ? "bg-raised-2 text-paper" : "text-dim"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className={`display text-[7.5rem] ${done || running ? "text-bolt" : "text-paper"}`}>
          {done ? "GO" : formatTime(displayTime)}
        </div>
        <p className="text-sm text-dim h-5 mt-2">
          {done && "Temps écoulé"}
          {mode === "countdown" && !running && !done && `Durée réglée : ${formatTime(duration)}`}
        </p>

        <div className="w-full h-1.5 rounded-full bg-raised-2 mt-6 mb-8 overflow-hidden">
          {mode === "countdown" && <div className="h-full bg-bolt rounded-full" style={{ width: `${progress * 100}%` }} />}
        </div>

        <div className="flex items-center gap-6 mb-8">
          <button onClick={running ? handlePause : handleStart} aria-label={running ? "Mettre en pause" : "Démarrer"}
            className={`w-20 h-20 rounded-full flex items-center justify-center active:opacity-90 ${running ? "bg-raised-2 text-bolt" : "bg-bolt text-ink"}`}>
            {running ? <PauseIcon className="w-8 h-8" /> : <PlayIcon className="w-8 h-8" />}
          </button>
          <button onClick={handleReset} className="h-11 px-2 text-sm font-semibold text-dim active:text-paper">
            Remettre à zéro
          </button>
        </div>

        {mode === "countdown" && (
          <div className="flex flex-wrap gap-2 justify-center">
            {presets.map((p) => (
              <button key={p.seconds} onClick={() => selectPreset(p.seconds)}
                className={`h-11 px-4 rounded-xl text-sm font-semibold ${duration === p.seconds && !running ? "bg-paper text-ink" : "bg-raised-2 text-paper"}`}>
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
