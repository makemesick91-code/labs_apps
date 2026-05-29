"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/lib/toast-context";
import type { InventoryItem } from "@/lib/types";
import { InventoryForm } from "@/components/InventoryForm";

export default function NewInventoryPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (!loading && user && user.role !== "kepala") {
      router.replace("/dashboard/inventory");
    }
  }, [user, loading, router]);

  if (!user || user.role !== "kepala") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-6 text-sm text-amber-800">
        Hanya kepala lab yang dapat menambah item inventori.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tambah Barang Inventori</h1>
          <p className="text-sm text-slate-500">
            Catat alat atau bahan baru yang masuk ke lab.
          </p>
        </div>
        <Link
          href="/dashboard/inventory"
          className="text-xs font-medium text-sky-700 hover:underline"
        >
          ← Inventori
        </Link>
      </div>

      <InventoryForm
        submitLabel="Simpan barang"
        onSubmit={async (data) => {
          const created = await api<InventoryItem>("/inventories", {
            method: "POST",
            body: data,
          });
          toast.success(`${created.nama_barang} ditambahkan.`);
          router.push(`/dashboard/inventory/${created.id}`);
        }}
      />
    </div>
  );
}
