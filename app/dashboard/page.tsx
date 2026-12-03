import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  HardHat,
  Lock,
  Plus,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { formatRupiah, hitungRAB } from "@/lib/rab-calculator";
import { formatWITA, persen } from "@/lib/format";
import { checklistProgress, getChecklist } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/masuk");
  if (session.user.role === "ADMIN") redirect("/admin");

  const user = session.user;
  const isTukang = user.role === "TUKANG";
  const isPengawas = user.role === "PENGAWAS";

  const projects = await prisma.project.findMany({
    where: isTukang ? { tukangId: user.id } : isPengawas ? {} : { pemilikId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      pemilik: { select: { name: true } },
      tukang: { select: { name: true } },
      milestones: true,
    },
  });

  const stats = projects.reduce(
    (acc, project) => {
      const rab = hitungRAB(project);
      const released = project.milestones.filter((m) => m.status === "RELEASED");
      acc.totalRAB += rab.totalRAB;
      acc.escrow += project.escrowLocked
        ? Math.max(0, rab.totalUpah - released.reduce((sum, m) => sum + m.nominal, 0))
        : 0;
      acc.cair += released.reduce((sum, m) => sum + m.nominal, 0);
      acc.overBudget += rab.overBudget ? 1 : 0;
      return acc;
    },
    { totalRAB: 0, escrow: 0, cair: 0, overBudget: 0 },
  );

  return (
    <AppShell user={user}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">
            {isTukang ? "Ruang kerja mandor" : "Ruang kerja pemilik"}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Selamat datang, {user.name?.split(" ")[0] ?? "Sahabat Bangun"}.
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            {isTukang
              ? "Pantau proyek yang ditugaskan, unggah bukti progres, dan tunggu verifikasi pemilik sebelum termin dicairkan."
              : "Hitung RAB, pilih mandor terverifikasi, dan kunci upah di escrow sebelum pekerjaan dimulai."}
          </p>
        </div>
        {!isTukang && !isPengawas ? (
          <Link href="/proyek/baru" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" /> Buat Proyek Baru
          </Link>
        ) : null}
      </div>

      {projects.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-navy">
            {isTukang ? <HardHat className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
          </span>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            {isTukang ? "Belum ada proyek yang ditugaskan" : "Belum ada proyek"}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500">
            {isTukang
              ? "Pemilik proyek akan memilihmu dari daftar mandor terverifikasi. Setelah itu proyek muncul di sini."
              : "Mulai dengan menghitung RAB. Kamu bisa mengunci dimensi, spesifikasi material, dan batas anggaran sebelum mencari mandor."}
          </p>
          {!isTukang ? (
            <Link href="/proyek/baru" className="btn-primary mt-5">
              <Plus className="h-4 w-4" /> Buat proyek pertama
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total RAB aktif"
              value={formatRupiah(stats.totalRAB)}
              hint={`${projects.length} proyek`}
              icon={<TrendingUp className="h-4 w-4" />}
              tone="navy"
            />
            <StatCard
              label="Dana escrow terkunci"
              value={formatRupiah(stats.escrow)}
              hint="Upah ditahan di rekening bersama"
              icon={<Lock className="h-4 w-4" />}
              tone="amber"
            />
            <StatCard
              label="Upah dicairkan"
              value={formatRupiah(stats.cair)}
              hint="Termin yang sudah terverifikasi"
              icon={<Wallet className="h-4 w-4" />}
              tone="green"
            />
            <StatCard
              label="Proyek over-budget"
              value={String(stats.overBudget)}
              hint={stats.overBudget ? "Perlu penyesuaian material" : "Semua dalam batas"}
              icon={<ShieldCheck className="h-4 w-4" />}
              tone={stats.overBudget ? "red" : "slate"}
            />
          </section>

          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                Daftar proyek
              </h2>
              <span className="text-xs text-slate-400">{projects.length} proyek</span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => {
                const rab = hitungRAB(project);
                const released = project.milestones.filter((m) => m.status === "RELEASED");
                const cair = released.reduce((sum, m) => sum + m.nominal, 0);
                const fisik =
                  project.milestones.length > 0
                    ? project.milestones.reduce((sum, m) => {
                        const p = checklistProgress(m.checklist);
                        return sum + m.bobot * (p.percent / 100);
                      }, 0) * 100
                    : 0;
                const cairPercent = project.totalUpah > 0 ? (cair / project.totalUpah) * 100 : 0;
                const nextMilestone = project.milestones.find((m) => m.status !== "RELEASED");

                return (
                  <Link
                    key={project.id}
                    href={`/proyek/${project.id}`}
                    className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-navy/30 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-navy">
                          {project.namaProyek}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <CalendarDays className="h-3 w-3" /> {formatWITA(project.updatedAt)}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-navy" />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span
                        className={`badge ${project.rabLocked ? "bg-navy-50 text-navy" : "bg-slate-100 text-slate-500"}`}
                      >
                        <Lock className="h-3 w-3" /> {project.rabLocked ? "RAB terkunci" : "RAB draft"}
                      </span>
                      <span
                        className={`badge ${project.escrowLocked ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}
                      >
                        <Wallet className="h-3 w-3" /> {project.escrowLocked ? "Escrow aktif" : "Escrow belum"}
                      </span>
                      {rab.overBudget ? <span className="badge bg-red-50 text-red-600">Over budget</span> : null}
                    </div>

                    <div className="money mt-4 flex items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Total RAB
                        </p>
                        <p className="text-lg font-extrabold text-slate-900">{formatRupiah(rab.totalRAB)}</p>
                      </div>
                      <p className="text-right text-[11px] text-slate-400">
                        Batas
                        <span className="money block text-xs font-semibold text-slate-600">
                          {formatRupiah(project.batasAnggaran)}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4 space-y-2">
                      <Progress label="Progres fisik" value={fisik} color="bg-navy" />
                      <Progress label="Pencairan upah" value={cairPercent} color="bg-amber-600" />
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <HardHat className="h-3.5 w-3.5" />
                        {project.tukang?.name ?? "Belum pilih mandor"}
                      </span>
                      <span className="font-semibold text-slate-400">
                        {nextMilestone
                          ? `${nextMilestone.kode.replace("TERMIN-", "T")} · ${nextMilestone.status}`
                          : "Selesai"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: "navy" | "amber" | "green" | "red" | "slate";
}) {
  const tones: Record<string, string> = {
    navy: "bg-navy-50 text-navy",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-600",
    slate: "bg-slate-100 text-slate-500",
  };
  return (
    <div className="card print-break p-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</span>
      </div>
      <p className="money mt-2 text-base font-extrabold text-slate-900 sm:text-lg">{value}</p>
      <p className="mt-0.5 text-[10px] leading-snug text-slate-400">{hint}</p>
    </div>
  );
}

function Progress({ label, value, color }: { label: string; value: number; color: string }) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] font-medium text-slate-400">
        <span>{label}</span>
        <span className="money font-semibold text-slate-600">{persen(v)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
