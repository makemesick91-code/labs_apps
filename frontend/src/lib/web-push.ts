"use client";

import { api } from "./api";

const SW_URL = "/sw.js";

let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    typeof Notification !== "undefined"
  );
}

export function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return Promise.resolve(null);
  if (registrationPromise) return registrationPromise;
  registrationPromise = navigator.serviceWorker
    .register(SW_URL, { scope: "/" })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.warn("SW registration failed:", err);
      return null;
    });
  return registrationPromise;
}

export async function subscribeToPush(): Promise<boolean> {
  const reg = await getServiceWorkerRegistration();
  if (!reg) return false;

  // Reuse an existing subscription if present.
  let sub = await reg.pushManager.getSubscription();

  if (!sub) {
    const { public_key } = await api<{ public_key: string }>("/push/public-key");
    if (!public_key) {
      // eslint-disable-next-line no-console
      console.warn("No VAPID public key configured on the server.");
      return false;
    }
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(public_key),
    });
  }

  const json = sub.toJSON();
  await api("/push/subscriptions", {
    method: "POST",
    body: {
      endpoint: json.endpoint,
      keys: {
        p256dh: json.keys?.p256dh,
        auth: json.keys?.auth,
      },
    },
  });

  return true;
}

export async function unsubscribeFromPush(): Promise<void> {
  const reg = await getServiceWorkerRegistration();
  if (!reg) return;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  try {
    await api("/push/subscriptions", {
      method: "DELETE",
      body: { endpoint },
    });
  } catch {
    // ignore — still drop locally
  }
  await sub.unsubscribe();
}

// VAPID public key arrives as base64url; PushManager wants a BufferSource.
// Allocate the underlying ArrayBuffer explicitly so the returned Uint8Array
// is typed as Uint8Array<ArrayBuffer> (not <ArrayBufferLike>) — needed for
// stricter DOM lib types that exclude SharedArrayBuffer-backed views.
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const base64Std = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64Std);
  const buffer = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
