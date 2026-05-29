"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DentalModel, DentalModelStatus, Paginated } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { LiveStatus } from "@/components/LiveStatus";
import { SkeletonList } from "@/components/Skeleton";
import { usePoll } from "@/lib/use-poll";

const STATUS_OPTIONS: { value: "" | DentalModelStatus; label: string }[] = [
  { value: "", label: "Semua status" },
  { value: "masuk", label: "Masuk" },
  { value: "proses", label: "Proses" },
  { value: "selesai", label: "Selesai" },
  { value: "siap_kirim", label: "Siap Kirim" },
  { value: "dikirim", label: "Dikirim" },
  { value: "terkirim", label: "Terkirim" },
];

export default function DentalModelsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<DentalModel[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | DentalModelStatus>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (status) params.set("status", status);
    const qs = params.toString();
    const res = await api<Paginated<DentalModel>>(
      `/dental-models${qs ? `?${qs}` : ""}`
    );
    setItems(res.data);
    setTotal(res.total);
    setError(null);
  }, [search, status]);

  // initial + filter-triggered fetch (with loading spinner)
  useEffect(() => {
    let cancelled = false;
    const debounce = setTimeout(() => {
      setLoading(true);
      fetchList()
        .catch(() => {
          if (!cancelled) setError("Gagal memuat daftar.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(debounce);
    };
  }, [fetchList]);

  // background polling (silent refresh)
  const { lastTickAt } = usePoll(fetchList);

  const canCreate = user && user.role !== "kurir";

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Model Gigi</h1>
          <p className="text-sm text-slate-500">
            {loading ? "Memuat…" : `${total} pesanan ditemukan.`}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {canCreate && (
            <Link
              href="/dashboard/dental-models/new"
              className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
            >
              + Catat baru
            </Link>
          )}
          <LiveStatus lastTickAt={lastTickAt} />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari klinik, dokter, atau kode pesanan…"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as "" | DentalModelStatus)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {loading && items.length === 0 ? (
        <SkeletonList rows={5} />
      ) : (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {items.length === 0 && !loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Tidak ada data yang cocok.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/dashboard/dental-models/${m.id}`}
                  className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {m.kode_pesanan}
                      </p>
                      <StatusBadge status={m.status} />
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-700">
                      {m.asal_klinik} — Dr. {m.nama_dokter}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {m.deskripsi_pekerjaan}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-slate-500">
                    <p>Masuk</p>
                    <p>{formatDate(m.tanggal_masuk)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      )}
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
