"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DentalModel, Paginated } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { LiveStatus } from "@/components/LiveStatus";
import { SkeletonRow, SkeletonStatCard } from "@/components/Skeleton";
import { usePoll } from "@/lib/use-poll";

type Counts = {
  total: number;
  masuk: number;
  proses: number;
  siapKirim: number;
};

export default function DashboardHome() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [recent, setRecent] = useState<DentalModel[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [all, masuk, proses, siap] = await Promise.all([
      api<Paginated<DentalModel>>("/dental-models"),
      api<Paginated<DentalModel>>("/dental-models?status=masuk"),
      api<Paginated<DentalModel>>("/dental-models?status=proses"),
      api<Paginated<DentalModel>>("/dental-models?status=siap_kirim"),
    ]);
    setCounts({
      total: all.total,
      masuk: masuk.total,
      proses: proses.total,
      siapKirim: siap.total,
    });
    setRecent(all.data.slice(0, 5));
    setError(null);
  }, []);

  useEffect(() => {
    load().catch(() => setError("Gagal memuat data dashboard."));
  }, [load]);

  const { lastTickAt } = usePoll(load);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Halo, {user?.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500">Ringkasan operasional lab hari ini.</p>
        </div>
        <LiveStatus lastTickAt={lastTickAt} />
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts === null && !error ? (
          <>
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
          </>
        ) : (
          <>
            <StatCard label="Total pesanan" value={counts?.total} tone="slate" />
            <StatCard label="Baru masuk" value={counts?.masuk} tone="sky" />
            <StatCard label="Dalam proses" value={counts?.proses} tone="amber" />
            <StatCard label="Siap kirim" value={counts?.siapKirim} tone="emerald" />
          </>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-700">Pesanan terbaru</h2>
          <Link
            href="/dashboard/dental-models"
            className="text-xs font-medium text-sky-700 hover:underline"
          >
            Lihat semua →
          </Link>
        </div>
        {counts === null && !error ? (
          <ul className="divide-y divide-slate-100">
            {[0, 1, 2].map((i) => (
              <li key={i}>
                <SkeletonRow />
              </li>
            ))}
          </ul>
        ) : recent.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            Belum ada pesanan. Catat model gigi pertama dari menu di atas.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/dashboard/dental-models/${m.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {m.kode_pesanan} · {m.asal_klinik}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Dr. {m.nama_dokter} — {m.deskripsi_pekerjaan}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

type Tone = "slate" | "sky" | "amber" | "emerald";

const TONE: Record<Tone, string> = {
  slate: "bg-slate-50 text-slate-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
  emerald: "bg-emerald-50 text-emerald-700",
};

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | undefined;
  tone: Tone;
}) {
  return (
    <div className={`rounded-2xl px-4 py-3 ${TONE[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value ?? "—"}</p>
    </div>
  );
}
