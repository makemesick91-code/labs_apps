"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/lib/toast-context";
import type { DentalModel, DentalModelStatus, Delivery } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { LiveStatus } from "@/components/LiveStatus";
import { SkeletonCard } from "@/components/Skeleton";
import { AuditTimeline } from "@/components/AuditTimeline";
import { usePoll } from "@/lib/use-poll";

const STATUS_FLOW: DentalModelStatus[] = [
  "masuk",
  "proses",
  "selesai",
  "siap_kirim",
  "dikirim",
  "terkirim",
];

const STATUS_LABEL: Record<DentalModelStatus, string> = {
  masuk: "Masuk",
  proses: "Proses",
  selesai: "Selesai",
  siap_kirim: "Siap Kirim",
  dikirim: "Dikirim",
  terkirim: "Terkirim",
};

export default function DentalModelDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();

  const [model, setModel] = useState<DentalModel | null>(null);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [deletingConfirm, setDeletingConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchModel = useCallback(async () => {
    if (!params?.id) return;
    const m = await api<DentalModel>(`/dental-models/${params.id}`);
    setModel(m);
  }, [params?.id]);

  useEffect(() => {
    fetchModel().catch((err) => {
      setLoadingError(
        err instanceof ApiError && err.status === 404
          ? "Pesanan tidak ditemukan."
          : "Gagal memuat detail pesanan."
      );
    });
  }, [fetchModel]);

  const { lastTickAt } = usePoll(fetchModel, { enabled: !!params?.id && !loadingError });

  async function updateStatus(next: DentalModelStatus) {
    if (!model) return;
    setUpdating(true);
    setUpdateError(null);
    try {
      const updated = await api<DentalModel>(`/dental-models/${model.id}`, {
        method: "PUT",
        body: { status: next },
      });
      setModel(updated);
      toast.success(`Status diperbarui ke ${STATUS_LABEL[next]}.`);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Gagal memperbarui status.";
      setUpdateError(msg);
      toast.error(msg);
    } finally {
      setUpdating(false);
    }
  }

  async function destroy() {
    if (!model) return;
    setDeleting(true);
    try {
      await api(`/dental-models/${model.id}`, { method: "DELETE" });
      toast.success(`Pesanan ${model.kode_pesanan} dihapus.`);
      router.push("/dashboard/dental-models");
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Gagal menghapus pesanan.";
      setUpdateError(msg);
      toast.error(msg);
      setDeleting(false);
      setDeletingConfirm(false);
    }
  }

  async function pickup() {
    if (!model) return;
    setUpdating(true);
    setUpdateError(null);
    try {
      const delivery = await api<Delivery>("/deliveries", {
        method: "POST",
        body: { dental_model_id: model.id },
      });
      toast.success(`Pengiriman ${model.kode_pesanan} dimulai.`);
      router.push(`/dashboard/deliveries/${delivery.id}`);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Gagal memulai pengiriman.";
      setUpdateError(msg);
      toast.error(msg);
      setUpdating(false);
    }
  }

  if (loadingError) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadingError}
        </p>
        <Link
          href="/dashboard/dental-models"
          className="text-sm font-medium text-sky-700 hover:underline"
        >
          ← Kembali ke daftar
        </Link>
      </div>
    );
  }

  if (!model) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <SkeletonCard rows={4} />
        <SkeletonCard rows={2} />
      </div>
    );
  }

  const canEdit = user && user.role !== "kurir";
  const isKurir = user?.role === "kurir";
  const canPickup =
    isKurir && model.status === "siap_kirim" && !model.delivery;
  const linkedDelivery = model.delivery ?? null;
  const currentIdx = STATUS_FLOW.indexOf(model.status);
  const nextStatuses = STATUS_FLOW.slice(currentIdx + 1, currentIdx + 3);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/dental-models"
          className="text-sm font-medium text-sky-700 hover:underline"
        >
          ← Daftar
        </Link>
        <div className="flex items-center gap-3">
          <LiveStatus lastTickAt={lastTickAt} />
          {canEdit && (
            <button
              onClick={() => setDeletingConfirm(true)}
              className="text-xs font-medium text-red-600 hover:underline"
            >
              Hapus pesanan
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Kode pesanan
            </p>
            <h1 className="mt-0.5 text-2xl font-bold text-slate-900">
              {model.kode_pesanan}
            </h1>
          </div>
          <StatusBadge status={model.status} />
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <Detail label="Asal klinik" value={model.asal_klinik} />
          <Detail label="Nama dokter" value={`Dr. ${model.nama_dokter}`} />
          <Detail
            label="Tanggal masuk"
            value={formatDate(model.tanggal_masuk)}
          />
          <Detail
            label="Target selesai"
            value={model.target_selesai ? formatDate(model.target_selesai) : "—"}
          />
          <Detail
            label="Dicatat oleh"
            value={model.pencatat?.name ?? `User #${model.user_id}`}
            full
          />
          <Detail
            label="Deskripsi pekerjaan"
            value={model.deskripsi_pekerjaan}
            full
          />
        </dl>
      </div>

      {canPickup && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5">
          <h2 className="text-sm font-semibold text-sky-900">Antar pesanan ini</h2>
          <p className="mt-0.5 text-xs text-sky-800">
            Klik tombol di bawah untuk mulai membawa pesanan ke klinik. Status akan
            berubah ke <strong>Dikirim</strong> dan kamu akan diarahkan ke halaman
            pengiriman.
          </p>
          {updateError && (
            <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {updateError}
            </p>
          )}
          <button
            disabled={updating}
            onClick={pickup}
            className="mt-3 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {updating ? "Memproses…" : "Ambil & antar"}
          </button>
        </div>
      )}

      {linkedDelivery && (
        <Link
          href={`/dashboard/deliveries/${linkedDelivery.id}`}
          className="block rounded-2xl border border-slate-200 bg-white p-4 hover:bg-slate-50"
        >
          <p className="text-xs font-medium uppercase text-slate-400">
            Pengiriman terkait
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            #{linkedDelivery.id} ·{" "}
            {linkedDelivery.status === "terkirim"
              ? `Terkirim ke ${linkedDelivery.nama_penerima ?? "—"}`
              : "Dalam perjalanan"}
          </p>
          <p className="text-xs text-sky-700">Lihat bukti pengiriman →</p>
        </Link>
      )}

      {canEdit && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-700">
            Perbarui status
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Status saat ini:{" "}
            <span className="font-medium text-slate-800">
              {STATUS_LABEL[model.status]}
            </span>
          </p>

          {nextStatuses.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {nextStatuses.map((s) => (
                <button
                  key={s}
                  disabled={updating}
                  onClick={() => updateStatus(s)}
                  className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  → {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 border-t border-slate-100 pt-4">
            <label className="text-xs font-medium text-slate-500">
              Atau ubah ke status lain:
            </label>
            <select
              value={model.status}
              disabled={updating}
              onChange={(e) => updateStatus(e.target.value as DentalModelStatus)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              {STATUS_FLOW.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>

          {updateError && (
            <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {updateError}
            </p>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-700">Riwayat status</h2>
        <p className="mb-3 text-xs text-slate-500">
          Audit trail tiap perubahan status untuk verifikasi serah-terima.
        </p>
        <AuditTimeline
          dentalModelId={model.id}
          refreshKey={new Date(model.updated_at).getTime()}
        />
      </div>

      {deletingConfirm && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">
            Yakin hapus pesanan <strong>{model.kode_pesanan}</strong>? Tindakan ini
            tidak bisa dibatalkan.
          </p>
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

function Detail({
  label,
  value,
  full,
}: {
  label: string;
  value: ReactNode;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-pre-line text-slate-800">{value}</dd>
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
