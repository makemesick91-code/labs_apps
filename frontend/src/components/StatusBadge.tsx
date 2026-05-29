import type { DentalModelStatus } from "@/lib/types";

const MAP: Record<DentalModelStatus, { label: string; cls: string }> = {
  masuk: { label: "Masuk", cls: "bg-sky-100 text-sky-800" },
  proses: { label: "Proses", cls: "bg-amber-100 text-amber-800" },
  selesai: { label: "Selesai", cls: "bg-violet-100 text-violet-800" },
  siap_kirim: { label: "Siap Kirim", cls: "bg-emerald-100 text-emerald-800" },
  dikirim: { label: "Dikirim", cls: "bg-indigo-100 text-indigo-800" },
  terkirim: { label: "Terkirim", cls: "bg-slate-200 text-slate-800" },
};

export function StatusBadge({ status }: { status: DentalModelStatus }) {
  const s = MAP[status];
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
