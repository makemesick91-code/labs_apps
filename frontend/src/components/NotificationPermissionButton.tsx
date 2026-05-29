"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/lib/toast-context";
import { isPushSupported, subscribeToPush } from "@/lib/web-push";

type Perm = NotificationPermission | "unsupported" | null;

export function NotificationPermissionButton() {
  const [perm, setPerm] = useState<Perm>(null);
  const toast = useToast();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof Notification === "undefined") {
      setPerm("unsupported");
      return;
    }
    setPerm(Notification.permission);
  }, []);

  // If permission is already granted (e.g. on a returning visit), make sure
  // we still have a server-side subscription registered. Cheap idempotent
  // call — backend uses updateOrCreate.
  useEffect(() => {
    if (perm !== "granted") return;
    if (!isPushSupported()) return;
    void subscribeToPush().catch(() => {
      // ignore — toast/UI doesn't need to call attention here
    });
  }, [perm]);

  if (perm === null || perm === "unsupported" || perm === "granted" || perm === "denied") {
    return null;
  }

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          const result = await Notification.requestPermission();
          setPerm(result);
          if (result === "granted") {
            const ok = await subscribeToPush();
            toast.success(
              ok
                ? "Notifikasi diaktifkan. Kamu akan diberi tahu kejadian penting."
                : "Notifikasi diaktifkan, tapi gagal mendaftar push (browser tidak mendukung)."
            );
          } else if (result === "denied") {
            toast.info("Notifikasi ditolak. Tetap pakai notifikasi dalam aplikasi.");
          }
        } catch {
          // ignore
        }
      }}
      className="hidden rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 sm:inline-flex"
    >
      Aktifkan notifikasi
    </button>
  );
}
