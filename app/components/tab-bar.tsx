"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, ChartIcon, ListIcon, TimerIcon } from "./icons";

const tabs = [
  { href: "/", label: "Semaines", Icon: CalendarIcon },
  { href: "/history", label: "Historique", Icon: ChartIcon },
  { href: "/plan", label: "Programme", Icon: ListIcon },
  { href: "/timer", label: "Chrono", Icon: TimerIcon },
];

export default function TabBar() {
  const pathname = usePathname();

  if (pathname.startsWith("/session")) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-ink border-t border-line safe-area-bottom">
      <div className="max-w-lg mx-auto flex">
        {tabs.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`flex-1 flex flex-col items-center gap-1 pt-2.5 pb-2 text-[0.7rem] font-semibold ${active ? "text-bolt" : "text-faint"}`}>
              <Icon className="w-6 h-6" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
