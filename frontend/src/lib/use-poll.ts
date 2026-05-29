"use client";

import { useEffect, useRef, useState } from "react";

type Options = {
  intervalMs?: number;
  enabled?: boolean;
};

/**
 * Re-runs `callback` on a fixed interval. Skips ticks while the tab is hidden
 * and runs an immediate refresh when the tab becomes visible again.
 *
 * Returns `lastTickAt` (a Date set after each successful tick) so the caller
 * can render "diperbarui X detik lalu" labels.
 */
export function usePoll(
  callback: () => void | Promise<void>,
  { intervalMs = 15_000, enabled = true }: Options = {}
): { lastTickAt: Date | null } {
  const savedCallback = useRef(callback);
  savedCallback.current = callback;

  const [lastTickAt, setLastTickAt] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    const runTick = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        await savedCallback.current();
      } catch {
        // swallow — polling shouldn't crash the page
      }
      if (!cancelled) setLastTickAt(new Date());
    };

    const interval = window.setInterval(runTick, intervalMs);

    const onVisible = () => {
      if (!document.hidden) runTick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [intervalMs, enabled]);

  return { lastTickAt };
}
