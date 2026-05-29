"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DentalModel } from "@/lib/types";

type FieldErrors = Record<string, string[]>;

export default function NewDentalModelPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [asalKlinik, setAsalKlinik] = useState("");
  const [namaDokter, setNamaDokter] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [targetSelesai, setTargetSelesai] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<DentalModel | null>(null);

  if (user && user.role === "kurir") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-6 text-sm text-amber-800">
        Halaman ini hanya untuk staf dan kepala lab.
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setTopError(null);
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        asal_klinik: asalKlinik,
        nama_dokter: namaDokter,
        deskripsi_pekerjaan: deskripsi,
      };
      if (targetSelesai) body.target_selesai = targetSelesai;

      const model = await api<DentalModel>("/dental-models", {
        method: "POST",
        body,
      });
      setCreated(model);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const data = err.data as { errors?: FieldErrors; message?: string };
        setErrors(data.errors ?? {});
        setTopError(data.message ?? "Periksa kembali isian form.");
      } else {
        setTopError(
          err instanceof ApiError ? err.message : "Tidak bisa terhubung ke server."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setAsalKlinik("");
    setNamaDokter("");
    setDeskripsi("");
    setTargetSelesai("");
    setCreated(null);
  }

  if (created) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="text-sm font-medium text-emerald-700">Model berhasil dicatat</p>
          <p className="mt-2 text-2xl font-bold text-emerald-900">
            {created.kode_pesanan}
          </p>
          <p className="mt-1 text-sm text-emerald-800">
            {created.asal_klinik} — Dr. {created.nama_dokter}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={resetForm}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Catat model lain
          </button>
          <button
            onClick={() => router.push("/dashboard/dental-models")}
            className="flex-1 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Lihat daftar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Catat Model Gigi Baru</h1>
          <p className="text-sm text-slate-500">
            Form intake untuk model gigi yang baru diterima dari klinik.
          </p>
        </div>
        <Link
          href="/dashboard/dental-models"
          className="text-xs font-medium text-sky-700 hover:underline"
        >
          ← Daftar
        </Link>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <Field label="Asal klinik" error={errors.asal_klinik?.[0]}>
          <input
            type="text"
            required
            value={asalKlinik}
            onChange={(e) => setAsalKlinik(e.target.value)}
            placeholder="mis. Klinik Senyum Sehat"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </Field>

        <Field label="Nama dokter" error={errors.nama_dokter?.[0]}>
          <input
            type="text"
            required
            value={namaDokter}
            onChange={(e) => setNamaDokter(e.target.value)}
            placeholder="mis. drg. Andi Pratama"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </Field>

        <Field
          label="Deskripsi pekerjaan"
          error={errors.deskripsi_pekerjaan?.[0]}
        >
          <textarea
            required
            rows={4}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="mis. Crown porselen gigi 26 + 27, warna A3"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </Field>

        <Field label="Target selesai (opsional)" error={errors.target_selesai?.[0]}>
          <input
            type="date"
            value={targetSelesai}
            onChange={(e) => setTargetSelesai(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </Field>

        {topError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {topError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Menyimpan…" : "Catat model"}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
