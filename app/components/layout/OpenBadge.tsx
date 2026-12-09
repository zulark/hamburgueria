"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/app/lib/cn";
import { getOpenStatus } from "@/app/lib/hours";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

function snapshot() {
  const status = getOpenStatus();
  return `${status.open ? 1 : 0}|${status.short}`;
}

export function OpenBadge() {
  const value = useSyncExternalStore(subscribe, snapshot, () => null);
  if (!value) return null;
  const [open, label] = value.split("|");

  return (
    <p className="flex animate-fade-in items-center gap-1.5 whitespace-nowrap rounded-full border border-paper/15 px-2.5 py-1 text-xs font-semibold">
      <span aria-hidden className={cn("size-2 rounded-full", open === "1" ? "bg-pickle shadow-[0_0_6px_2px_rgb(110_139_61/0.7)]" : "bg-paper/40")} />
      {label}
    </p>
  );
}
