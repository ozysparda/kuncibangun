"use client";

import { useActionState } from "react";
import { LogIn, Loader2, ShieldCheck, HardHat } from "lucide-react";
import { loginAction, type LoginState } from "@/app/actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <div className="w-full">
      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            className="input"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            Kata Sandi
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            className="input"
            required
          />
        </div>

        {state?.error ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {state.error}
          </p>
        ) : null}

        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          {pending ? "Memeriksa..." : "Masuk"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Mode demo cepat
        </span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid gap-2.5">
        <DemoButton value="pemilik" icon={<ShieldCheck className="h-4 w-4" />} pending={pending}>
          Masuk sebagai Pemilik
        </DemoButton>
        <DemoButton value="tukang" icon={<HardHat className="h-4 w-4" />} pending={pending}>
          Masuk sebagai Mandor
        </DemoButton>
        <DemoButton value="admin" icon={<ShieldCheck className="h-4 w-4" />} pending={pending}>
          Masuk sebagai Admin
        </DemoButton>
      </div>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-400">
        Akun demo memakai sandi <span className="font-mono font-semibold text-slate-500">demo123</span>.
        Data tersimpan di database PostgreSQL.
      </p>
    </div>
  );
}

function DemoButton({
  value,
  icon,
  pending,
  children,
}: {
  value: "pemilik" | "tukang" | "admin";
  icon: React.ReactNode;
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      name="demo"
      value={value}
      formNoValidate
      disabled={pending}
      className="group flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-navy/40 hover:bg-navy-50/40 focus:outline-none focus-visible:ring-4 focus-visible:ring-navy/10 disabled:opacity-60"
    >
      <span className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy">
          {icon}
        </span>
        {children}
      </span>
      <span className="text-[11px] font-medium text-slate-400 transition group-hover:text-navy">
        Masuk →
      </span>
    </button>
  );
}
