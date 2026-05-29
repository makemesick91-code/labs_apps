"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { InventoryItem, Paginated } from "@/lib/types";
import { SkeletonList } from "@/components/Skeleton";

export default function InventoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const debounce = setTimeout(() => {
      const qs = search ? `?q=${encodeURIComponent(search)}` : "";
      setLoading(true);
      api<Paginated<InventoryItem>>(`/inventories${qs}`)
        .then((res) => {
          if (cancelled) return;
          setItems(res.data);
          setError(null);
        })
        .catch(() => {
          if (!cancelled) setError("Gagal memuat inventori.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(debounce);
    };
  }, [search]);

  const canManage = user?.role === "kepala";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Inventori Alat & Bahan</h1>
          <p className="text-sm text-slate-500">
            {loading ? "Memuat…" : `${items.length} item terdaftar.`}
          </p>
        </div>
        {canManage && (
          <Link
            href="/dashboard/inventory/new"
            className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
          >
            + Tambah
          </Link>
        )}
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cari nama barang…"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 sm:max-w-xs"
      />

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {loading && items.length === 0 ? (
        <SkeletonList rows={4} />
      ) : (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {items.length === 0 && !loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Belum ada item.
            {canManage && (
              <>
                {" "}
                <Link
                  href="/dashboard/inventory/new"
                  className="text-sky-700 hover:underline"
                >
                  Tambah barang pertama
                </Link>
                .
              </>
            )}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/dashboard/inventory/${item.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {item.nama_barang}
                    </p>
                    {item.keterangan && (
                      <p className="truncate text-xs text-slate-500">
                        {item.keterangan}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-base font-semibold ${
                        item.stok_aktual === 0
                          ? "text-red-600"
                          : item.stok_aktual < 5
                            ? "text-amber-600"
                            : "text-slate-900"
                      }`}
                    >
                      {item.stok_aktual}
                    </p>
                    {item.satuan && (
                      <p className="text-xs text-slate-500">{item.satuan}</p>
                    )}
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
