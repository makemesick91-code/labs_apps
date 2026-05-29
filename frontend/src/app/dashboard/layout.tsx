"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { NotificationManager } from "@/lib/notifications";
import { NotificationPermissionButton } from "@/components/NotificationPermissionButton";
import type { Role } from "@/lib/types";

type NavItem = {
  href: string;
  label: string;
  roles?: Role[];
};

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Beranda" },
  { href: "/dashboard/dental-models", label: "Model Gigi" },
  { href: "/dashboard/dental-models/new", label: "+ Catat Baru", roles: ["staf", "kepala"] },
  { href: "/dashboard/inventory", label: "Inventori" },
  { href: "/dashboard/deliveries", label: "Pengiriman" },
  { href: "/dashboard/cari", label: "Cari" },
];

const ROLE_LABEL: Record<Role, string> = {
  kepala: "Kepala Lab",
  staf: "Staf Lab",
  kurir: "Kurir",
};

const ROLE_BADGE: Record<Role, string> = {
  kepala: "bg-violet-100 text-violet-800",
  staf: "bg-sky-100 text-sky-800",
  kurir: "bg-amber-100 text-amber-800",
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  // close mobile drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Service worker click-through: the SW posts {type: "navigate", href}
  // when the user clicks a notification and the page is already open.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data?.type === "navigate" && typeof event.data.href === "string") {
        router.push(event.data.href);
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [router]);

  if (loading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-slate-500">Memuat…</p>
      </main>
    );
  }

  const visible = NAV.filter((item) => !item.roles || item.roles.includes(user.role));

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <div className="flex flex-1 flex-col">
      <NotificationManager />
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/dashboard" className="text-base font-bold text-slate-900">
              Asia Dental Lab
            </Link>
            <span
              className={`hidden rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide sm:inline ${ROLE_BADGE[user.role]}`}
            >
              {ROLE_LABEL[user.role]}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <NotificationPermissionButton />
            <span className="hidden text-sm text-slate-600 sm:inline">{user.name}</span>
            <button
              onClick={() => logout()}
              className="hidden rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Keluar
            </button>
            <button
              type="button"
              aria-label="Buka menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 sm:hidden"
            >
              {drawerOpen ? (
                <span className="text-lg leading-none">×</span>
              ) : (
                <span className="space-y-[3px]">
                  <span className="block h-0.5 w-4 bg-slate-700" />
                  <span className="block h-0.5 w-4 bg-slate-700" />
                  <span className="block h-0.5 w-4 bg-slate-700" />
                </span>
              )}
            </button>
          </div>
        </div>

        <nav className="mx-auto hidden max-w-6xl gap-1 px-4 pb-2 sm:flex">
          {visible.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? "bg-sky-100 text-sky-800"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {drawerOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 sm:hidden">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
              <span>{user.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${ROLE_BADGE[user.role]}`}
              >
                {ROLE_LABEL[user.role]}
              </span>
            </div>
            <nav className="flex flex-col gap-1">
              {visible.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    isActive(item.href)
                      ? "bg-sky-100 text-sky-800"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <button
                onClick={() => logout()}
                className="mt-2 rounded-md px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Keluar
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
