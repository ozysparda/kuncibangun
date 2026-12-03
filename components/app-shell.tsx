import Link from "next/link";
import { LayoutDashboard, Lock, LogOut, ShieldCheck, HardHat, Wallet } from "lucide-react";
import type { Role } from "@prisma/client";
import { logoutAction } from "@/app/actions";
import { initials } from "@/lib/format";

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  PEMILIK: "Pemilik Proyek",
  TUKANG: "Mandor",
  PENGAWAS: "Pengawas",
};

export function AppShell({
  user,
  children,
}: {
  user: { name?: string | null; email?: string | null; role: Role };
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="app-header sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href={user.role === "ADMIN" ? "/admin" : "/dashboard"} className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-extrabold tracking-tight text-navy">KunciBangun</span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  RAB & Escrow
                </span>
              </span>
            </Link>

            <nav className="app-nav flex items-center gap-1 text-sm">
              {user.role !== "ADMIN" ? (
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-navy"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
              ) : null}
              {user.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-navy"
                >
                  <ShieldCheck className="h-4 w-4" /> Panel Admin
                </Link>
              ) : null}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-50 text-[10px] font-bold text-navy">
                {initials(user.name ?? "?")}
              </span>
              <span className="leading-tight">
                <span className="block max-w-[140px] truncate text-xs font-semibold text-slate-800">
                  {user.name}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-slate-400">
                  {user.role === "ADMIN" ? <ShieldCheck className="h-3 w-3" /> : null}
                  {user.role === "TUKANG" ? <HardHat className="h-3 w-3" /> : null}
                  {user.role === "PEMILIK" ? <Wallet className="h-3 w-3" /> : null}
                  {ROLE_LABEL[user.role]}
                </span>
              </span>
            </div>

            <form action={logoutAction}>
              <button type="submit" className="btn-ghost px-2.5 py-2 text-xs" title="Keluar">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="app-footer border-t border-slate-200 py-6">
        <div className="mx-auto max-w-7xl px-4 text-[11px] text-slate-400 sm:px-6">
          KunciBangun · RAB swakelola & escrow upah tukang · Waktu operasional WITA
        </div>
      </footer>
    </div>
  );
}
