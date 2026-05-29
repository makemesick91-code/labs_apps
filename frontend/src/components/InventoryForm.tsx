"use client";

import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import type { InventoryItem } from "@/lib/types";

type Props = {
  initial?: Partial<InventoryItem>;
  submitLabel: string;
  onSubmit: (data: {
    nama_barang: string;
    stok_aktual: number;
    satuan: string | null;
    keterangan: string | null;
  }) => Promise<void>;
};

type FieldErrors = Record<string, string[]>;

export function InventoryForm({ initial, submitLabel, onSubmit }: Props) {
  const [namaBarang, setNamaBarang] = useState(initial?.nama_barang ?? "");
  const [stokAktual, setStokAktual] = useState(String(initial?.stok_aktual ?? 0));
  const [satuan, setSatuan] = useState(initial?.satuan ?? "");
  const [keterangan, setKeterangan] = useState(initial?.keterangan ?? "");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setTopError(null);

    const parsed = Number(stokAktual);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setErrors({ stok_aktual: ["Stok harus angka >= 0."] });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        nama_barang: namaBarang,
        stok_aktual: parsed,
        satuan: satuan.trim() || null,
        keterangan: keterangan.trim() || null,
      });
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
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <Field label="Nama barang" error={errors.nama_barang?.[0]}>
        <input
          type="text"
          required
          value={namaBarang}
          onChange={(e) => setNamaBarang(e.target.value)}
          placeholder="mis. Gypsum Type IV"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Stok aktual" error={errors.stok_aktual?.[0]}>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            required
            value={stokAktual}
            onChange={(e) => setStokAktual(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </Field>
        <Field label="Satuan" error={errors.satuan?.[0]}>
          <input
            type="text"
            value={satuan}
            onChange={(e) => setSatuan(e.target.value)}
            placeholder="kg / lembar / unit"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </Field>
      </div>

      <Field label="Keterangan (opsional)" error={errors.keterangan?.[0]}>
        <textarea
          rows={2}
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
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
        {submitting ? "Menyimpan…" : submitLabel}
      </button>
    </form>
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
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
