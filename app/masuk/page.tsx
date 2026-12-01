import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-navy px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-16 top-24 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute -left-10 bottom-10 h-56 w-56 rounded-full bg-amber-500/10 blur-2xl" />

        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Lock className="h-5 w-5" />
          </span>
          <span className="text-base font-extrabold tracking-tight">KunciBangun</span>
        </Link>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-extrabold leading-tight">
            RAB terkunci. Upah aman. Mutu terjaga.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-navy-100">
            Satu ruang kerja untuk pemilik proyek, mandor terverifikasi, dan admin yang mengawasi
            seluruh transaksi escrow upah.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-navy-100">
            {[
              "Hitung material & upah dengan koefisien sipil yang konsisten",
              "Cairkan termin hanya setelah checklist mutu lapangan lengkap",
              "Jejak audit kronologis untuk setiap perubahan penting",
            ].map((item) => (
              <li key={item} className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] uppercase tracking-[0.16em] text-navy-100/70">
          Mataram · Nusa Tenggara Barat
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-navy">
            <ArrowLeft className="h-4 w-4" /> Kembali ke beranda
          </Link>

          <div className="mb-6 lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
                <Lock className="h-5 w-5" />
              </span>
              <span className="text-base font-extrabold tracking-tight text-navy">KunciBangun</span>
            </div>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Masuk ke ruang kerja</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Gunakan akunmu, atau pilih mode demo cepat di bawah.
          </p>

          <div className="mt-7">
            <LoginForm />
          </div>
        </div>
      </main>
    </div>
  );
}
