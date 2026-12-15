// Line icons drawn on a 24px grid; they inherit the text colour.
type IconProps = { className?: string };

const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const PlusIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={2.4} className={className} aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);

export const CheckIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={3} className={className} aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

export const DashIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={2.6} className={className} aria-hidden="true"><path d="M7 12h10" /></svg>
);

export const ChevronIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={2.4} className={className} aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
);

export const ChevronDownIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={2.4} className={className} aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
);

export const BackIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={2.4} className={className} aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
);

export const InfoIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={2} className={className} aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>
);

export const CalendarIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={1.9} className={className} aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
);

export const ChartIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={1.9} className={className} aria-hidden="true"><path d="M4 4v16h16" /><path d="M8 15l3.5-4 3 2.5L20 7" /></svg>
);

export const ListIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={1.9} className={className} aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.5M4 12h.5M4 18h.5" strokeWidth={2.6} /></svg>
);

export const TimerIcon = ({ className }: IconProps) => (
  <svg {...base} strokeWidth={1.9} className={className} aria-hidden="true"><circle cx="12" cy="13.5" r="7.5" /><path d="M12 13.5V9.5M9.5 3h5M18.5 6.5l1.5-1.5" /></svg>
);

export const PlayIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" /></svg>
);

export const PauseIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.2" /><rect x="13.5" y="5" width="4.5" height="14" rx="1.2" /></svg>
);
