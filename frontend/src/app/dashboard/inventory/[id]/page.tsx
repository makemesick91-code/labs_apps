"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/lib/toast-context";
import type { InventoryItem } from "@/lib/types";
import { InventoryForm } from "@/components/InventoryForm";

export default function InventoryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState<InventoryItem | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingConfirm, setDeletingConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    let cancelled = false;
    api<InventoryItem>(`/inventories/${params.id}`)
      .then((it) => {
        if (!cancelled) setItem(it);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError && err.status === 404
            ? "Barang tidak ditemukan."
            : "Gagal memuat barang."
        );
      });
    return () => {
      cancelled = true;
    };
  }, [params?.id]);

  async function destroy() {
    if (!item) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api(`/inventories/${item.id}`, { method: "DELETE" });
      toast.success(`${item.nama_barang} dihapus.`);
      router.push("/dashboard/inventory");
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Gagal menghapus barang.";
      setDeleteError(msg);
      toast.error(msg);
      setDeleting(false);
      setDeletingConfirm(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
        <Link
          href="/dashboard/inventory"
          className="text-sm font-medium text-sky-700 hover:underline"
        >
          ← Inventori
        </Link>
      </div>
    );
  }

  if (!item) {
    return <p className="text-sm text-slate-500">Memuat barang…</p>;
  }

  const canEdit = user?.role === "kepala";

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/inventory"
          className="text-sm font-medium text-sky-700 hover:underline"
        >
          ← Inventori
        </Link>
        {canEdit && (
          <button
            onClick={() => setDeletingConfirm(true)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Hapus barang
          </button>
        )}
      </div>

      <div>
        <h1 className="text-xl font-bold text-slate-900">{item.nama_barang}</h1>
        <p className="text-sm text-slate-500">
          Terakhir diperbarui {formatDateTime(item.updated_at)}
        </p>
      </div>

      {canEdit ? (
        <InventoryForm
          initial={item}
          submitLabel="Simpan perubahan"
          onSubmit={async (data) => {
            const updated = await api<InventoryItem>(`/inventories/${item.id}`, {
              method: "PUT",
              body: data,
            });
            setItem(updated);
            toast.success("Perubahan disimpan.");
          }}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs uppercase text-slate-400">Stok aktual</dt>
              <dd className="text-lg font-semibold text-slate-900">
                {item.stok_aktual} {item.satuan ?? ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-400">Satuan</dt>
              <dd>{item.satuan ?? "—"}</dd>
            </div>
            {item.keterangan && (
              <div className="col-span-2">
                <dt className="text-xs uppercase text-slate-400">Keterangan</dt>
                <dd className="whitespace-pre-line">{item.keterangan}</dd>
              </div>
            )}
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            Hanya kepala lab yang dapat mengubah data inventori.
          </p>
        </div>
      )}

      {deletingConfirm && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">
            Yakin hapus <strong>{item.nama_barang}</strong>? Tindakan ini tidak bisa
            dibatalkan.
          </p>
          {deleteError && (
            <p className="mt-2 rounded-md bg-red-100 px-3 py-2 text-sm text-red-800">
              {deleteError}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <button
              onClick={destroy}
              disabled={deleting}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleting ? "Menghapus…" : "Ya, hapus"}
            </button>
            <button
              onClick={() => setDeletingConfirm(false)}
              disabled={deleting}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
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
