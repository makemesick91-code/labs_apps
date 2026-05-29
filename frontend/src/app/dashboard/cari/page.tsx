"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { DentalModel, Delivery, Paginated } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { DeliveryStatusBadge } from "@/components/DeliveryStatusBadge";

type SearchState = {
  models: DentalModel[];
  deliveries: Delivery[];
  loading: boolean;
  error: string | null;
};

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [state, setState] = useState<SearchState>({
    models: [],
    deliveries: [],
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (q.trim().length < 2) {
      setState({ models: [], deliveries: [], loading: false, error: null });
      return;
    }

    let cancelled = false;
    const debounce = setTimeout(async () => {
      const qs = `?q=${encodeURIComponent(q.trim())}`;
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const [models, deliveries] = await Promise.all([
          api<Paginated<DentalModel>>(`/dental-models${qs}`),
          api<Paginated<Delivery>>(`/deliveries${qs}`),
        ]);
        if (cancelled) return;
        setState({
          models: models.data,
          deliveries: deliveries.data,
          loading: false,
          error: null,
        });
      } catch {
        if (cancelled) return;
        setState((s) => ({ ...s, loading: false, error: "Gagal melakukan pencarian." }));
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(debounce);
    };
  }, [q]);

  const empty =
    q.trim().length >= 2 &&
    !state.loading &&
    state.models.length === 0 &&
    state.deliveries.length === 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Cari Riwayat & Bukti</h1>
        <p className="text-sm text-slate-500">
          Cari pesanan dan bukti pengiriman lewat kode, nama klinik, dokter, atau
          penerima. Gunakan untuk verifikasi serah-terima.
        </p>
      </div>

      <input
        type="search"
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="mis. ADL-XXX, nama klinik, dokter, atau penerima…"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
      />

      {q.trim().length > 0 && q.trim().length < 2 && (
        <p className="text-xs text-slate-500">Ketik minimal 2 karakter untuk mulai mencari.</p>
      )}

      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      {state.loading && q.trim().length >= 2 && (
        <p className="text-sm text-slate-500">Mencari…</p>
      )}

      {empty && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          Tidak ada hasil untuk <strong>{q.trim()}</strong>.
        </div>
      )}

      {state.models.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Model Gigi ({state.models.length})
          </h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {state.models.map((m) => (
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
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {state.deliveries.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Bukti Pengiriman ({state.deliveries.length})
          </h2>
          <ul className="space-y-3">
            {state.deliveries.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/dashboard/deliveries/${d.id}`}
                  className="block rounded-2xl border border-slate-200 bg-white p-4 hover:bg-slate-50"
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {d.dental_model?.kode_pesanan ?? `Delivery #${d.id}`}
                      </p>
                      <p className="mt-0.5 truncate text-sm text-slate-700">
                        {d.dental_model?.asal_klinik} — Dr.{" "}
                        {d.dental_model?.nama_dokter}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Kurir: {d.kurir?.name ?? `#${d.kurir_id}`}
                        {d.nama_penerima && ` · Penerima: ${d.nama_penerima}`}
                      </p>
                    </div>
                    <DeliveryStatusBadge status={d.status} />
                  </div>

                  {(d.foto_bukti_url || d.ttd_bukti_url) && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {d.foto_bukti_url && (
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase text-slate-400">
                            Foto bukti
                          </p>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={d.foto_bukti_url}
                            alt="Foto bukti"
                            className="h-28 w-full rounded-lg object-cover ring-1 ring-slate-200"
                          />
                        </div>
                      )}
                      {d.ttd_bukti_url && (
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase text-slate-400">
                            Tanda tangan
                          </p>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={d.ttd_bukti_url}
                            alt="Tanda tangan"
                            className="h-28 w-full rounded-lg bg-white object-contain ring-1 ring-slate-200"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

