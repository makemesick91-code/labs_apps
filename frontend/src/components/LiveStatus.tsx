"use client";

import { useEffect, useState } from "react";

type Props = {
  lastTickAt: Date | null;
};

export function LiveStatus({ lastTickAt }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 5000);
    return () => window.clearInterval(interval);
  }, []);

  const label = lastTickAt ? formatRelative(now, lastTickAt) : "Menunggu pembaruan…";

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] text-slate-500"
      title="Halaman otomatis diperbarui dari server"
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      {label}
    </span>
  );
}

function formatRelative(now: Date, then: Date): string {
  const seconds = Math.max(0, Math.floor((now.getTime() - then.getTime()) / 1000));
  if (seconds < 5) return "Baru saja diperbarui";
  if (seconds < 60) return `Diperbarui ${seconds} detik lalu`;
  const minutes = Math.floor(seconds / 60);
  return `Diperbarui ${minutes} menit lalu`;
}
