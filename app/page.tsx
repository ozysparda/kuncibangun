import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  HardHat,
  Lock,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { auth } from "@/auth";
import { formatRupiah, hitungRAB } from "@/lib/rab-calculator";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  const contoh = hitungRAB({
    panjang: 4.5,
    lebar: 4,
    tinggi: 3.5,
    batasAnggaran: 15_000_000,
    specDinding: "bata_merah",
    specLantai: "keramik",
    specCat: "cat_standar",
    rasioUpah: 0.35,
  });

  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white shadow-sm">
            <Lock className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-navy">KunciBangun</span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
              RAB & Escrow Upah
            </span>
          </span>
        </Link>
        <Link href="/masuk" className="btn-outline text-xs sm:text-sm">
          Masuk <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-20">
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <span className="badge border border-amber-200 bg-amber-50 text-amber-700">
              <BadgeCheck className="h-3.5 w-3.5" /> Swakelola transparan untuk Mataram
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
              Kunci RAB sebelum tukang mulai.
              <span className="block text-navy">Kunci upah sebelum dicairkan.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              KunciBangun menghitung rencana anggaran biaya secara otomatis, mengunci dana upah di
              rekening bersama, lalu mencairkannya per termin hanya setelah checklist mutu lapangan
              terpenuhi.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/masuk" className="btn-primary">
                Mulai & coba mode demo <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/masuk?demo=admin" className="btn-outline">
                <ShieldCheck className="h-4 w-4" /> Panel admin
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Tanpa registrasi awal · Data demo langsung siap diuji
            </p>

            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-3">
              {[
                { label: "Total RAB contoh", value: formatRupiah(contoh.totalRAB) },
                { label: "Luas dinding", value: `${contoh.luasDinding.toLocaleString("id-ID")} m²` },
                { label: "Upah terkunci", value: formatRupiah(contoh.totalUpah) },
              ].map((stat) => (
                <div key={stat.label} className="card-soft px-3 py-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {stat.label}
                  </dt>
                  <dd className="money mt-1 text-[13px] font-bold text-slate-800">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="card relative overflow-hidden p-5 sm:p-6">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-100/70 blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Simulasi proyek
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">Renovasi Ruang Tamu</h2>
                  <p className="text-xs text-slate-500">4,5 × 4,0 m · tinggi 3,5 m · Mataram</p>
                </div>
                <span className="badge bg-green-50 text-green-700">
                  <BadgeCheck className="h-3.5 w-3.5" /> Terverifikasi
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <Bar label="Material" value={contoh.totalMaterial} total={contoh.totalRAB} color="bg-navy" />
                <Bar label="Upah tukang" value={contoh.totalUpah} total={contoh.totalRAB} color="bg-amber-600" />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="card-soft p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Batas anggaran</p>
                  <p className="money mt-1 text-sm font-bold text-slate-800">
                    {formatRupiah(contoh.batasAnggaran)}
                  </p>
                </div>
                <div className={`card-soft p-3 ${contoh.overBudget ? "border-red-200 bg-red-50" : ""}`}>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Total RAB</p>
                  <p className={`money mt-1 text-sm font-bold ${contoh.overBudget ? "text-red-700" : "text-green-700"}`}>
                    {formatRupiah(contoh.totalRAB)}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-navy px-4 py-3 text-white">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-navy-100">
                  <Wallet className="h-3.5 w-3.5" /> Dana escrow upah
                </div>
                <p className="money mt-1 text-xl font-extrabold">{formatRupiah(contoh.totalUpah)}</p>
                <p className="mt-0.5 text-[11px] text-navy-100">
                  3 termin · 30% / 40% / 30%
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: <Calculator className="h-5 w-5" />,
              title: "RAB otomatis & terkunci",
              text: "Koefisien semen, pasir, dinding, lantai, dan cat dihitung konsisten di layar dan database.",
            },
            {
              icon: <HardHat className="h-5 w-5" />,
              title: "Mandor terverifikasi",
              text: "Pilih tukang berdasarkan kategori, rating, dan rekam jejak proyek di sekitar Mataram.",
            },
            {
              icon: <ShieldCheck className="h-5 w-5" />,
              title: "Escrow per termin",
              text: "Upah cair hanya setelah bukti foto dan checklist mutu disetujui pemilik proyek.",
            },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy">
                {item.icon}
              </span>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{item.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white/70 py-6">
        <div className="mx-auto max-w-6xl px-5 text-xs text-slate-400">
          KunciBangun · Kendali RAB Swakelola & Escrow Upah Tukang · Mataram, NTB
        </div>
      </footer>
    </div>
  );
}

function Bar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
        <span>{label}</span>
        <span className="money font-semibold text-slate-700">{formatRupiah(value)} · {percent}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
