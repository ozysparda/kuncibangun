import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hitungRAB, formatRupiah } from "@/lib/rab-calculator";
import { plannedMaterials, buildUsageRows, summarizeUsage } from "@/lib/material-usage";

export const dynamic = "force-dynamic";

export default async function PublicProjectPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const project = await prisma.project.findUnique({
    where: { publicToken: token },
    include: { materialUsages: true, milestones: { orderBy: { urutan: "asc" } } },
  });
  if (!project || !project.isPublic) notFound();

  const rab = hitungRAB(project);
  const planned = plannedMaterials(project);
  const rows = buildUsageRows(
    planned,
    project.materialUsages.map((u) => ({
      nama: u.nama,
      satuan: u.satuan,
      rencana: u.rencana,
      digunakan: u.digunakan,
      catatan: u.catatan,
      dicatatOleh: u.dicatatOleh,
    })),
  );
  const totals = summarizeUsage(rows);

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <header className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">KunciBangun · Publik</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">{project.namaProyek}</h1>
          <p className="mt-1 text-xs text-slate-500">
            {project.panjang} × {project.lebar} m · tinggi {project.tinggi} m
            {project.contactName ? ` · ${project.contactName}` : ""}
            {project.isPublic ? " · publik" : ""}
          </p>
        </header>

        <section className="card overflow-hidden">
          <div className="bg-navy px-5 py-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy-100">Total RAB</p>
            <p className="money mt-1 text-3xl font-extrabold">{formatRupiah(rab.totalRAB)}</p>
            <p className="money mt-0.5 text-[11px] text-navy-100">
              material {formatRupiah(rab.totalMaterial)} + upah {formatRupiah(rab.totalUpah)} ·{" "}
              {project.materialMode === "custom" ? "hanya material kustom" : "material otomatis + kustom"}
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {rab.breakdown.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="min-w-0 truncate text-xs font-medium text-slate-700">{item.label}</span>
                <span className="money shrink-0 text-xs font-bold text-slate-900">{formatRupiah(item.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 bg-slate-50 px-5 py-3 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Batas anggaran</span><span className="money font-semibold">{formatRupiah(project.batasAnggaran)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Sisa / defisit</span><span className={`money font-bold ${rab.overBudget ? "text-red-600" : "text-green-700"}`}>{formatRupiah(rab.sisaAnggaran)}</span></div>
          </div>
        </section>

        <section className="card mt-4 p-5">
          <h2 className="text-sm font-bold text-slate-900">Penghabisan material (pengawas)</h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Rencana vs terpakai. Total: {totals.digunakan.toLocaleString("id-ID")}/{totals.rencana.toLocaleString("id-ID")} ({totals.persen}%), sisa {totals.sisa.toLocaleString("id-ID")}.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="py-1.5">Material</th><th className="py-1.5 text-right">Rencana</th><th className="py-1.5 text-right">Terpakai</th><th className="py-1.5 text-right">Sisa</th><th className="py-1.5 text-right">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.nama}>
                    <td className="py-1.5 font-medium text-slate-700">{r.nama}<span className="text-slate-400"> · {r.satuan}</span></td>
                    <td className="money py-1.5 text-right">{r.rencana.toLocaleString("id-ID")}</td>
                    <td className="money py-1.5 text-right">{r.digunakan.toLocaleString("id-ID")}</td>
                    <td className={`money py-1.5 text-right ${r.sisa < 0 ? "text-red-600" : ""}`}>{r.sisa.toLocaleString("id-ID")}</td>
                    <td className="money py-1.5 text-right">{r.persen}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-6 text-center text-[11px] text-slate-400">
          Halaman publik read-only. <a className="underline" href="/pesan">Buat RAB baru</a>.
        </p>
      </div>
    </main>
  );
}
