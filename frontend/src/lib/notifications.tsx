"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";
import { useAuth } from "./auth-context";
import { useToast } from "./toast-context";
import type { DentalModel, Delivery, Paginated } from "./types";

const POLL_INTERVAL_MS = 30_000;

type Notice = { title: string; body: string; href: string };

type RoleConfig<TItem> = {
  path: string;
  toNotice: (item: TItem) => Notice;
};

const KURIR_CONFIG: RoleConfig<DentalModel> = {
  path: "/dental-models?status=siap_kirim",
  toNotice: (m) => ({
    title: "Pesanan siap diantar",
    body: `${m.kode_pesanan} dari ${m.asal_klinik}`,
    href: `/dashboard/dental-models/${m.id}`,
  }),
};

const KEPALA_STAF_CONFIG: RoleConfig<Delivery> = {
  path: "/deliveries?status=terkirim",
  toNotice: (d) => ({
    title: "Pengiriman selesai",
    body: `${d.dental_model?.kode_pesanan ?? `#${d.id}`} diterima oleh ${d.nama_penerima ?? "—"}`,
    href: `/dashboard/deliveries/${d.id}`,
  }),
};

export function NotificationManager() {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const seenRef = useRef<Set<number>>(new Set());
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!user) return;

    // pick the right config for this role; bail for unknown roles
    const config: RoleConfig<{ id: number }> | null =
      user.role === "kurir"
        ? (KURIR_CONFIG as unknown as RoleConfig<{ id: number }>)
        : user.role === "kepala" || user.role === "staf"
          ? (KEPALA_STAF_CONFIG as unknown as RoleConfig<{ id: number }>)
          : null;

    if (!config) return;

    // reset state when switching identities
    seenRef.current = new Set();
    initializedRef.current = false;

    async function tick() {
      if (document.hidden) return;
      try {
        const res = await api<Paginated<{ id: number }>>(config!.path);
        const items = res.data;
        const currentIds = new Set(items.map((it) => it.id));

        if (initializedRef.current) {
          const fresh = items.filter((it) => !seenRef.current.has(it.id));
          fresh.forEach((it) => {
            const notice = config!.toNotice(it);
            toast.info(notice.body);
            showBrowserNotification(notice, router);
          });
        }

        seenRef.current = currentIds;
        initializedRef.current = true;
      } catch {
        // ignore — try again next tick
      }
    }

    tick();
    const interval = window.setInterval(tick, POLL_INTERVAL_MS);

    const onVisible = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // router + toast are stable from context providers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return null;
}

function showBrowserNotification(
  notice: Notice,
  router: ReturnType<typeof useRouter>
) {
  if (typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;
  // Skip if the user is actively focused on the app — toast is enough.
  if (typeof document !== "undefined" && document.hasFocus()) return;

  try {
    const n = new Notification(notice.title, {
      body: notice.body,
      tag: "asia-dental-lab",
      icon: "/favicon.ico",
    });
    n.onclick = () => {
      window.focus();
      router.push(notice.href);
      n.close();
    };
  } catch {
    // ignore
  }
}
