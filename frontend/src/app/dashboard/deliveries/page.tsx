"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Delivery, DeliveryStatus, Paginated } from "@/lib/types";
import { LiveStatus } from "@/components/LiveStatus";
import { DeliveryStatusBadge } from "@/components/DeliveryStatusBadge";
import { SkeletonList } from "@/components/Skeleton";
import { usePoll } from "@/lib/use-poll";

const FILTERS: { value: "" | "mine" | DeliveryStatus; label: string }[] = [
  { value: "", label: "Semua" },
  { value: "mine", label: "Tugas saya" },
  { value: "dalam_perjalanan", label: "Dalam perjalanan" },
  { value: "terkirim", label: "Terkirim" },
];

export default function DeliveriesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Delivery[]>([]);
  const [filter, setFilter] = useState<"" | "mine" | DeliveryStatus>(
    user?.role === "kurir" ? "mine" : ""
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    const qs = filter === "mine" ? "?mine=1" : filter ? `?status=${filter}` : "";
    const res = await api<Paginated<Delivery>>(`/deliveries${qs}`);
    setItems(res.data);
    setError(null);
  }, [filter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchList()
      .catch(() => {
        if (!cancelled) setError("Gagal memuat daftar pengiriman.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchList]);

  const { lastTickAt } = usePoll(fetchList);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pengiriman</h1>
          <p className="text-sm text-slate-500">
            {loading ? "Memuat…" : `${items.length} pengiriman.`}
          </p>
        </div>
        <LiveStatus lastTickAt={lastTickAt} />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === f.value
                ? "bg-sky-600 text-white"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {loading && items.length === 0 ? (
        <SkeletonList rows={4} />
      ) : (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {items.length === 0 && !loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Belum ada pengiriman.
            {user?.role === "kurir" && (
              <>
                {" "}
                Buka{" "}
                <Link
                  href="/dashboard/dental-models?status=siap_kirim"
                  className="text-sky-700 hover:underline"
                >
                  daftar pesanan siap kirim
                </Link>{" "}
                untuk mulai mengantar.
              </>
            )}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/dashboard/deliveries/${d.id}`}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  {d.foto_bukti_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={d.foto_bukti_url}
                      alt="Bukti serah-terima"
                      className="h-16 w-16 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                      Belum foto
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {d.dental_model?.kode_pesanan ?? `Delivery #${d.id}`}
                      </p>
                      <DeliveryStatusBadge status={d.status} />
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-700">
                      {d.dental_model?.asal_klinik} — Dr.{" "}
                      {d.dental_model?.nama_dokter}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Kurir: {d.kurir?.name ?? `User #${d.kurir_id}`} ·{" "}
                      {d.status === "terkirim" && d.nama_penerima
                        ? `Diterima oleh ${d.nama_penerima}`
                        : `Kirim ${formatDate(d.tanggal_kirim)}`}
                    </p>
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
