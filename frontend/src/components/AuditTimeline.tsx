"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { DentalModelAudit, DentalModelStatus } from "@/lib/types";

const STATUS_LABEL: Record<DentalModelStatus, string> = {
  masuk: "Masuk",
  proses: "Proses",
  selesai: "Selesai",
  siap_kirim: "Siap Kirim",
  dikirim: "Dikirim",
  terkirim: "Terkirim",
};

const STATUS_DOT: Record<DentalModelStatus, string> = {
  masuk: "bg-sky-500",
  proses: "bg-amber-500",
  selesai: "bg-violet-500",
  siap_kirim: "bg-emerald-500",
  dikirim: "bg-indigo-500",
  terkirim: "bg-slate-600",
};

type Props = {
  dentalModelId: number;
  /** Bump this to force a refetch (e.g., after status change) */
  refreshKey?: number;
};

export function AuditTimeline({ dentalModelId, refreshKey = 0 }: Props) {
  const [audits, setAudits] = useState<DentalModelAudit[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<DentalModelAudit[]>(`/dental-models/${dentalModelId}/audits`)
      .then((data) => {
        if (!cancelled) setAudits(data);
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat riwayat.");
      });
    return () => {
      cancelled = true;
    };
  }, [dentalModelId, refreshKey]);

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
    );
  }

  if (audits === null) {
    return <p className="text-xs text-slate-500">Memuat riwayat…</p>;
  }

  if (audits.length === 0) {
    return <p className="text-xs text-slate-500">Belum ada riwayat status.</p>;
  }

  return (
    <ol className="space-y-3">
      {audits.map((a) => (
        <li key={a.id} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={`mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[a.to_status]}`}
              aria-hidden
            />
            <span className="my-0.5 inline-block w-px flex-1 bg-slate-200" />
          </div>
          <div className="min-w-0 flex-1 pb-2">
            <p className="text-sm text-slate-900">
              {a.from_status ? (
                <>
                  <span className="text-slate-500">
                    {STATUS_LABEL[a.from_status]}
                  </span>
                  {" → "}
                  <span className="font-medium">{STATUS_LABEL[a.to_status]}</span>
                </>
              ) : (
                <span className="font-medium">{STATUS_LABEL[a.to_status]}</span>
              )}
            </p>
            <p className="text-xs text-slate-500">
              {a.user?.name ?? "Sistem"} · {formatDateTime(a.created_at)}
              {a.note && (
                <>
                  <span className="mx-1">·</span>
                  <span className="italic">{a.note}</span>
                </>
              )}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
