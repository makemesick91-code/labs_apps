"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Delivery } from "@/lib/types";
import { SignaturePad, type SignaturePadHandle } from "@/components/SignaturePad";
import { LiveStatus } from "@/components/LiveStatus";
import { SkeletonCard } from "@/components/Skeleton";
import { usePoll } from "@/lib/use-poll";

const MAX_PHOTO_BYTES = 2_500_000;

export default function DeliveryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [namaPenerima, setNamaPenerima] = useState("");
  const [catatan, setCatatan] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sigRef = useRef<SignaturePadHandle>(null);

  const fetchDelivery = useCallback(async () => {
    if (!params?.id) return;
    const d = await api<Delivery>(`/deliveries/${params.id}`);
    setDelivery(d);
  }, [params?.id]);

  useEffect(() => {
    fetchDelivery().catch((err) => {
      setLoadError(
        err instanceof ApiError && err.status === 404
          ? "Pengiriman tidak ditemukan."
          : "Gagal memuat pengiriman."
      );
    });
  }, [fetchDelivery]);

  // Poll while the delivery is still in-flight; stop once finalized
  // and during submission so we don't clobber the user's form view.
  const { lastTickAt } = usePoll(fetchDelivery, {
    enabled:
      !!params?.id &&
      !loadError &&
      !submitting &&
      delivery?.status !== "terkirim",
  });

  async function onPhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(
        `Ukuran foto maksimal ${Math.round(MAX_PHOTO_BYTES / 1_000_000)} MB. Foto saat ini: ${(file.size / 1_000_000).toFixed(1)} MB.`
      );
      return;
    }

    const dataUrl = await readFileAsDataURL(file);
    const resized = await resizeImage(dataUrl, 1280);
    setPhotoDataUrl(resized);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (!delivery) return;
    if (!photoDataUrl) {
      setSubmitError("Foto bukti serah-terima wajib diisi.");
      return;
    }
    if (sigRef.current?.isEmpty()) {
      setSubmitError("Tanda tangan penerima wajib diisi.");
      return;
    }
    const ttdBlob = await sigRef.current?.toBlob();
    if (!ttdBlob) {
      setSubmitError("Gagal membaca tanda tangan.");
      return;
    }

    const fotoBlob = dataURLToBlob(photoDataUrl);
    const fotoExt = mimeToExt(fotoBlob.type);

    const form = new FormData();
    form.append("nama_penerima", namaPenerima);
    form.append("foto_bukti", fotoBlob, `foto.${fotoExt}`);
    form.append("ttd_bukti", ttdBlob, "ttd.png");
    if (catatan) form.append("catatan", catatan);

    setSubmitting(true);
    try {
      const completed = await api<Delivery>(`/deliveries/${delivery.id}/complete`, {
        method: "POST",
        body: form,
      });
      setDelivery(completed);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : "Gagal menyimpan bukti pengiriman."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
        <Link
          href="/dashboard/deliveries"
          className="text-sm font-medium text-sky-700 hover:underline"
        >
          ← Kembali ke daftar pengiriman
        </Link>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <SkeletonCard rows={3} />
        <SkeletonCard rows={4} />
      </div>
    );
  }

  const isCompleted = delivery.status === "terkirim";
  const isAssignedKurir = user?.id === delivery.kurir_id;
  const canComplete = !isCompleted && (isAssignedKurir || user?.role === "kepala");

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/deliveries"
          className="text-sm font-medium text-sky-700 hover:underline"
        >
          ← Daftar pengiriman
        </Link>
        <div className="flex items-center gap-3">
          {!isCompleted && <LiveStatus lastTickAt={lastTickAt} />}
          <Link
            href={`/dashboard/dental-models/${delivery.dental_model_id}`}
            className="text-xs font-medium text-slate-500 hover:underline"
          >
            Lihat pesanan terkait →
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Pengiriman #{delivery.id}
            </p>
            <h1 className="mt-0.5 text-xl font-bold text-slate-900">
              {delivery.dental_model?.kode_pesanan ?? "—"}
            </h1>
            <p className="mt-0.5 text-sm text-slate-700">
              {delivery.dental_model?.asal_klinik} — Dr.{" "}
              {delivery.dental_model?.nama_dokter}
            </p>
            {delivery.dental_model?.deskripsi_pekerjaan && (
              <p className="mt-1 text-xs text-slate-500">
                {delivery.dental_model.deskripsi_pekerjaan}
              </p>
            )}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs uppercase text-slate-400">Kurir</dt>
            <dd>{delivery.kurir?.name ?? `User #${delivery.kurir_id}`}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-400">Tanggal kirim</dt>
            <dd>{formatDateTime(delivery.tanggal_kirim)}</dd>
          </div>
          {delivery.tanggal_terima && (
            <div>
              <dt className="text-xs uppercase text-slate-400">Tanggal terima</dt>
              <dd>{formatDateTime(delivery.tanggal_terima)}</dd>
            </div>
          )}
          {delivery.nama_penerima && (
            <div>
              <dt className="text-xs uppercase text-slate-400">Diterima oleh</dt>
              <dd>{delivery.nama_penerima}</dd>
            </div>
          )}
        </dl>
      </div>

      {isCompleted ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
              Terkirim
            </span>
            <p className="text-sm text-emerald-800">
              Bukti serah-terima tersimpan.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-emerald-700">
                Foto bukti
              </p>
              {delivery.foto_bukti_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={delivery.foto_bukti_url}
                  alt="Foto bukti"
                  className="w-full rounded-lg ring-1 ring-emerald-200"
                />
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-emerald-700">
                Tanda tangan
              </p>
              {delivery.ttd_bukti_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={delivery.ttd_bukti_url}
                  alt="Tanda tangan"
                  className="w-full rounded-lg bg-white ring-1 ring-emerald-200"
                />
              )}
            </div>
          </div>
          {delivery.catatan && (
            <p className="mt-3 text-sm text-emerald-800">
              Catatan: {delivery.catatan}
            </p>
          )}
        </div>
      ) : canComplete ? (
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-700">
              Selesaikan pengiriman
            </h2>
            <p className="text-xs text-slate-500">
              Isi nama penerima, ambil foto bukti, dan minta tanda tangan di layar.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Nama penerima
            </label>
            <input
              type="text"
              required
              value={namaPenerima}
              onChange={(e) => setNamaPenerima(e.target.value)}
              placeholder="mis. Resepsionis Klinik"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Foto bukti serah-terima
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onPhotoChange}
              className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-sky-700"
            />
            {photoError && (
              <p className="mt-1 text-xs text-red-600">{photoError}</p>
            )}
            {photoDataUrl && (
              <div className="mt-2 overflow-hidden rounded-lg ring-1 ring-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoDataUrl}
                  alt="Preview foto"
                  className="w-full"
                />
              </div>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Tanda tangan penerima
              </label>
              <button
                type="button"
                onClick={() => sigRef.current?.clear()}
                className="text-xs font-medium text-slate-500 hover:underline"
              >
                Hapus
              </button>
            </div>
            <SignaturePad ref={sigRef} height={180} />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Catatan (opsional)
            </label>
            <textarea
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          {submitError && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Menyimpan…" : "Selesaikan pengiriman"}
          </button>
        </form>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
          Pengiriman ini ditugaskan ke{" "}
          <span className="font-medium text-slate-700">
            {delivery.kurir?.name ?? `User #${delivery.kurir_id}`}
          </span>
          .
        </div>
      )}
    </div>
  );
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function dataURLToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(",");
  const mimeMatch = meta.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const binary = atob(b64);
  const buf = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);
  return new Blob([buf], { type: mime });
}

function mimeToExt(mime: string): string {
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("webp")) return "webp";
  return "png";
}

async function resizeImage(dataUrl: string, maxDimension: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      let { width, height } = img;
      if (width <= maxDimension && height <= maxDimension) {
        resolve(dataUrl);
        return;
      }
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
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
