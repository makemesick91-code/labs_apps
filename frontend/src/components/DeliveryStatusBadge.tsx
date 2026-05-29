import type { DeliveryStatus } from "@/lib/types";

const MAP: Record<DeliveryStatus, { label: string; cls: string }> = {
  siap_kirim: { label: "Siap Kirim", cls: "bg-amber-100 text-amber-800" },
  dalam_perjalanan: { label: "Dalam Perjalanan", cls: "bg-sky-100 text-sky-800" },
  terkirim: { label: "Terkirim", cls: "bg-emerald-100 text-emerald-800" },
  gagal: { label: "Gagal", cls: "bg-red-100 text-red-800" },
};

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const s = MAP[status];
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
