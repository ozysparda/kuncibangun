"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ImageIcon,
  Loader2,
  Lock,
  Printer,
  ShieldCheck,
  Unlock,
  Wallet,
} from "lucide-react";
import { SAMPLE_PHOTOS, checklistProgress } from "@/lib/constants";
import { formatRupiah, hitungRAB } from "@/lib/rab-calculator";
import { formatWITA, persen } from "@/lib/format";
import type { ProjectClient, MilestoneClient } from "@/lib/types";
import type { ActionResult } from "@/components/project-workspace";
import { ConfirmDialog } from "@/components/ui";

export function ProgresTab({
  project,
  canVerify,
  canUpload,
  updateMilestone,
  notify,
}: {
  project: ProjectClient;
  canVerify: boolean;
  canUpload: boolean;
  updateMilestone: (id: string, body: Record<string, unknown>) => Promise<ActionResult>;
  notify: (message: string, tone: "success" | "error") => void;
}) {
  const [confirmRelease, setConfirmRelease] = useState<MilestoneClient | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [pendingChecklist, setPendingChecklist] = useState<string | null>(null);
  const [photoDraft, setPhotoDraft] = useState<Record<string, string>>({});
  const [savingPhoto, setSavingPhoto] = useState<string | null>(null);

  const rab = useMemo(() => hitungRAB(project), [project]);
  const released = project.milestones.filter((m) => m.status === "RELEASED");
  const cair = released.reduce((sum, m) => sum + m.nominal, 0);
  const cairPercent = project.totalUpah > 0 ? (cair / project.totalUpah) * 100 : 0;
  const fisik =
    project.milestones.length > 0
      ? project.milestones.reduce((sum, m) => {
          const p = checklistProgress(m.checklist);
          return sum + m.bobot * (p.percent / 100);
        }, 0) * 100
      : 0;
  const sisaEscrow = project.escrowLocked ? Math.max(0, project.totalUpah - cair) : 0;
  const batasPercent = rab.batasAnggaran > 0 ? (rab.totalRAB / rab.batasAnggaran) * 100 : 0;

  async function toggleChecklist(milestone: MilestoneClient, index: number) {
    if (!canVerify || milestone.status === "RELEASED") return;
    const next = milestone.checklist.map((item, i) => (i === index ? { ...item, checked: !item.checked } : item));
    setPendingChecklist(milestone.id);
    const result = await updateMilestone(milestone.id, { checklist: next });
    setPendingChecklist(null);
    if (!result.ok) notify(result.error ?? "Gagal menyimpan checklist.", "error");
  }

  async function simpanFoto(milestone: MilestoneClient) {
    const url = photoDraft[milestone.id] ?? "";
    if (!url) return;
    setSavingPhoto(milestone.id);
    const result = await updateMilestone(milestone.id, { fotoBuktiUrl: url });
    setSavingPhoto(null);
    if (result.ok) {
      notify("Bukti foto progres tersimpan.", "success");
      setPhotoDraft((prev) => ({ ...prev, [milestone.id]: "" }));
    } else {
      notify(result.error ?? "Gagal menyimpan foto.", "error");
    }
  }

  async function release() {
    if (!confirmRelease) return;
    setReleasing(true);
    const result = await updateMilestone(confirmRelease.id, { action: "release" });
    setReleasing(false);
    if (result.ok) {
      notify(`${confirmRelease.kode} dicairkan. Audit trail diperbarui.`, "success");
      setConfirmRelease(null);
    } else {
      notify(result.error ?? "Gagal mencairkan termin.", "error");
    }
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard
          label="Batas anggaran vs total RAB"
          value={formatRupiah(rab.totalRAB)}
          hint={`Batas ${formatRupiah(project.batasAnggaran)}`}
          tone={rab.overBudget ? "red" : "navy"}
          icon={<ClipboardCheck className="h-4 w-4" />}
        >
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${rab.overBudget ? "bg-red-500" : "bg-navy"}`}
              style={{ width: `${Math.min(100, batasPercent)}%` }}
            />
          </div>
          <p className={`mt-1 text-[10px] font-medium ${rab.overBudget ? "text-red-600" : "text-green-600"}`}>
            {rab.overBudget
              ? `Lewat ${formatRupiah(rab.overBudgetBy)}`
              : `Sisa ${formatRupiah(rab.sisaAnggaran)}`}
          </p>
        </SummaryCard>

        <SummaryCard
          label="Sisa dana terkunci escrow"
          value={formatRupiah(sisaEscrow)}
          hint={project.escrowLocked ? `Dari total ${formatRupiah(project.totalUpah)}` : "Escrow belum dikunci"}
          tone="amber"
          icon={<Lock className="h-4 w-4" />}
        />

        <SummaryCard
          label="Upah dicairkan"
          value={formatRupiah(cair)}
          hint={`${released.length} dari ${project.milestones.length || 3} termin`}
          tone="green"
          icon={<Wallet className="h-4 w-4" />}
        />

        <SummaryCard
          label="Progres fisik proyek"
          value={persen(fisik)}
          hint="Bobot checklist mutu per termin"
          tone="slate"
          icon={<ShieldCheck className="h-4 w-4" />}
        >
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-navy" style={{ width: `${Math.min(100, fisik)}%` }} />
          </div>
        </SummaryCard>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="card p-5 print-break">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Komposisi biaya</h2>
            <span className="money text-xs font-semibold text-slate-500">{formatRupiah(rab.totalRAB)}</span>
          </div>

          <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full">
            {rab.breakdown.map((item) => {
              const width = rab.totalRAB > 0 ? (item.subtotal / rab.totalRAB) * 100 : 0;
              return (
                <div
                  key={item.key}
                  title={`${item.label}: ${formatRupiah(item.subtotal)}`}
                  style={{ width: `${width}%`, backgroundColor: itemColor(item.key) }}
                />
              );
            })}
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {rab.breakdown.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex min-w-0 items-center gap-1.5 text-slate-500">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: itemColor(item.key) }}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="money shrink-0 font-semibold text-slate-700">{formatRupiah(item.subtotal)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 print-break">
          <h2 className="text-sm font-bold text-slate-900">Progres pekerjaan</h2>
          <div className="mt-4 space-y-4">
            <ProgressRow
              label="Progres fisik (checklist)"
              value={fisik}
              color="bg-navy"
              caption={`${persen(fisik)} selesai`}
            />
            <ProgressRow
              label="Pencairan upah"
              value={cairPercent}
              color="bg-amber-600"
              caption={`${formatRupiah(cair)} dari ${formatRupiah(project.totalUpah)}`}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
            {project.milestones.length ? (
              project.milestones.map((m) => (
                <div key={m.id} className="rounded-lg bg-slate-50 px-2 py-2 text-center">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
                    {m.kode.replace("TERMIN-", "Termin ")}
                  </p>
                  <p
                    className={`mt-0.5 text-[10px] font-bold ${
                      m.status === "RELEASED"
                        ? "text-green-600"
                        : m.status === "READY"
                          ? "text-amber-600"
                          : "text-slate-400"
                    }`}
                  >
                    {m.status === "RELEASED" ? "Cair" : m.status === "READY" ? "Siap" : "Terkunci"}
                  </p>
                </div>
              ))
            ) : (
              <p className="col-span-3 text-center text-[11px] text-slate-400">
                Termin dibuat setelah RAB dikunci.
              </p>
            )}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Termin & checklist mutu
          </h2>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-outline !px-3 !py-2 text-xs"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak / PDF
          </button>
        </div>

        {project.milestones.length === 0 ? (
          <div className="card px-5 py-10 text-center text-sm text-slate-400">
            Belum ada termin. Kunci RAB terlebih dahulu untuk membuat 3 termin escrow.
          </div>
        ) : (
          <div className="space-y-3">
            {project.milestones.map((milestone) => {
              const progress = checklistProgress(milestone.checklist);
              const semuaCentang = progress.total > 0 && progress.done === progress.total;
              const previousReleased = project.milestones
                .filter((m) => m.urutan < milestone.urutan)
                .every((m) => m.status === "RELEASED");
              const bisaCair =
                canVerify &&
                project.escrowLocked &&
                milestone.status !== "RELEASED" &&
                semuaCentang &&
                previousReleased &&
                milestone.status === "READY";

              return (
                <article
                  key={milestone.id}
                  className={`card overflow-hidden print-break ${
                    milestone.status === "RELEASED" ? "border-green-200" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${
                          milestone.status === "RELEASED"
                            ? "bg-green-50 text-green-700"
                            : milestone.status === "READY"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {milestone.status === "RELEASED" ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : milestone.status === "READY" ? (
                          <Unlock className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900 sm:text-sm">{milestone.judul}</p>
                        <p className="money mt-0.5 text-[10px] text-slate-400">
                          {milestone.kode} · bobot {Math.round(milestone.bobot * 100)}% ·{" "}
                          {formatRupiah(milestone.nominal)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`badge ${
                          milestone.status === "RELEASED"
                            ? "bg-green-50 text-green-700"
                            : milestone.status === "READY"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {milestone.status === "RELEASED"
                          ? "DICAIKAN"
                          : milestone.status === "READY"
                            ? "SIAP DIPERIKSA"
                            : "TERKUNCI"}
                      </span>
                      <span className="money text-[10px] font-semibold text-slate-400">
                        {progress.done}/{progress.total}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                      <p className="label">Checklist mutu lapangan</p>
                      <ul className="space-y-1.5">
                        {(milestone.checklist.length ? milestone.checklist : [{ label: "Belum ada checklist", checked: false }]).map(
                          (item, index) => (
                            <li key={`${milestone.id}-${index}`}>
                              <label
                                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-[11px] leading-relaxed transition ${
                                  item.checked
                                    ? "border-green-200 bg-green-50/60 text-slate-700"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                } ${
                                  !canVerify || milestone.status === "RELEASED"
                                    ? "cursor-not-allowed opacity-80"
                                    : ""
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={item.checked}
                                  disabled={!canVerify || milestone.status === "RELEASED" || pendingChecklist === milestone.id}
                                  onChange={() => toggleChecklist(milestone, index)}
                                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#1E3A8A]"
                                />
                                <span>{item.label}</span>
                                {pendingChecklist === milestone.id ? (
                                  <Loader2 className="ml-auto h-3 w-3 shrink-0 animate-spin text-slate-400" />
                                ) : null}
                              </label>
                            </li>
                          ),
                        )}
                      </ul>
                      {milestone.status === "RELEASED" && milestone.releasedAt ? (
                        <p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-green-700">
                          <Clock3 className="h-3 w-3" /> Dicairkan {formatWITA(milestone.releasedAt)}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <p className="label">Bukti foto progres</p>
                      {milestone.fotoBuktiUrl ? (
                        <a
                          href={milestone.fotoBuktiUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-xl border border-slate-200"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={milestone.fotoBuktiUrl}
                            alt={`Bukti progres ${milestone.kode}`}
                            className="h-36 w-full object-cover transition hover:scale-[1.02]"
                          />
                        </a>
                      ) : (
                        <div className="flex h-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
                          <ImageIcon className="h-5 w-5" />
                          Belum ada foto bukti
                        </div>
                      )}

                      {canUpload && milestone.status !== "RELEASED" ? (
                        <div className="mt-2 space-y-2">
                          <div className="flex gap-1.5">
                            <input
                              className="input !py-2 text-[11px]"
                              placeholder="https://... URL foto lapangan"
                              value={photoDraft[milestone.id] ?? ""}
                              onChange={(e) =>
                                setPhotoDraft((prev) => ({ ...prev, [milestone.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn-primary shrink-0 !px-3 !py-2 text-[11px]"
                              disabled={savingPhoto === milestone.id || !photoDraft[milestone.id]}
                              onClick={() => simpanFoto(milestone)}
                            >
                              {savingPhoto === milestone.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Camera className="h-3.5 w-3.5" />
                              )}
                              Simpan
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {SAMPLE_PHOTOS.map((url, i) => (
                              <button
                                key={url}
                                type="button"
                                onClick={async () => {
                                  setSavingPhoto(milestone.id);
                                  const result = await updateMilestone(milestone.id, { fotoBuktiUrl: url });
                                  setSavingPhoto(null);
                                  notify(
                                    result.ok ? "Contoh bukti foto tersimpan." : result.error ?? "Gagal menyimpan foto.",
                                    result.ok ? "success" : "error",
                                  );
                                }}
                                className="rounded-full border border-slate-200 px-2 py-1 text-[9px] font-semibold text-slate-500 hover:border-navy/40 hover:text-navy"
                              >
                                Contoh foto {i + 1}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <p className="text-[10px] leading-relaxed text-slate-400">
                      {milestone.status === "RELEASED"
                        ? "Termin sudah dicairkan dan tidak dapat diubah."
                        : !project.escrowLocked
                          ? "Kunci escrow terlebih dahulu sebelum verifikasi."
                          : !semuaCentang
                            ? "Centang semua checklist mutu untuk mengaktifkan pencairan."
                            : !previousReleased
                              ? "Cairkan termin sebelumnya terlebih dahulu."
                              : canVerify
                                ? "Semua syarat terpenuhi. Termin siap dicairkan."
                                : "Menunggu verifikasi pemilik proyek."}
                    </p>
                    {milestone.status === "RELEASED" ? (
                      <span className="badge bg-green-50 text-green-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Upah cair
                      </span>
                    ) : canVerify ? (
                      <button
                        type="button"
                        className="btn-amber w-full sm:w-auto"
                        disabled={!bisaCair}
                        onClick={() => setConfirmRelease(milestone)}
                      >
                        <Wallet className="h-4 w-4" /> Verifikasi & cairkan termin
                      </button>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-500">
                        <Clock3 className="h-3.5 w-3.5" /> Menunggu pemilik
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="card print-break">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Audit trail kronologis</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Setiap kunci RAB, escrow, bukti, dan pencairan tercatat permanen.
            </p>
          </div>
          <span className="badge bg-slate-100 text-slate-500">{project.auditLogs.length} catatan</span>
        </div>

        {project.auditLogs.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-slate-400">Belum ada catatan audit.</p>
        ) : (
          <ol className="divide-y divide-slate-100">
            {project.auditLogs.map((log) => (
              <li key={log.id} className="flex gap-3 px-5 py-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    log.tone === "green"
                      ? "bg-green-50 text-green-600"
                      : log.tone === "amber"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-navy-50 text-navy"
                  }`}
                >
                  {log.tone === "green" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : log.tone === "amber" ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`badge ${
                        log.tone === "green"
                          ? "bg-green-50 text-green-700"
                          : log.tone === "amber"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-navy-50 text-navy"
                      }`}
                    >
                      {log.badge}
                    </span>
                    <span className="text-[10px] text-slate-400">{formatWITA(log.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{log.description}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="print-only rounded-xl border border-slate-300 p-4 text-xs">
        <p className="font-bold">KunciBangun — Ringkasan Proyek</p>
        <p>{project.namaProyek} · Pemilik: {project.pemilik.name} · Mandor: {project.tukang?.name ?? "-"}</p>
        <p>
          Total RAB {formatRupiah(rab.totalRAB)} · Batas {formatRupiah(project.batasAnggaran)} · Upah cair{" "}
          {formatRupiah(cair)} · Sisa escrow {formatRupiah(sisaEscrow)}
        </p>
        <p>Dicetak {formatWITA(new Date())}</p>
      </div>

      <ConfirmDialog
        open={!!confirmRelease}
        onClose={() => setConfirmRelease(null)}
        onConfirm={release}
        busy={releasing}
        tone="amber"
        title={`Cairkan ${confirmRelease?.kode ?? "termin"}?`}
        confirmLabel="Ya, cairkan upah"
        description={
          confirmRelease ? (
            <div className="space-y-2">
              <p>
                Upah sebesar <b className="money">{formatRupiah(confirmRelease.nominal)}</b> akan dicairkan ke{" "}
                <b>{project.tukang?.name}</b> ({project.tukang?.bankName ?? "bank"} ·{" "}
                {project.tukang?.bankAccount ?? "-"}).
              </p>
              <p>Pencairan bersifat final, mencatat timestamp WITA, dan menambah audit log permanen.</p>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                Pastikan pekerjaan pada termin ini sudah benar-benar diperiksa di lapangan.
              </p>
            </div>
          ) : null
        }
      />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone,
  icon,
  children,
}: {
  label: string;
  value: string;
  hint: string;
  tone: "navy" | "amber" | "green" | "red" | "slate";
  icon: React.ReactNode;
  children?: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    navy: "bg-navy-50 text-navy",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-600",
    slate: "bg-slate-100 text-slate-500",
  };
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-bold uppercase leading-tight tracking-wide text-slate-400">{label}</p>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
          {icon}
        </span>
      </div>
      <p className="money mt-2 text-base font-extrabold text-slate-900">{value}</p>
      <p className="mt-0.5 text-[10px] leading-snug text-slate-400">{hint}</p>
      {children}
    </div>
  );
}

function ProgressRow({
  label,
  value,
  color,
  caption,
}: {
  label: string;
  value: number;
  color: string;
  caption: string;
}) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="money font-bold text-slate-800">{persen(v)}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
      </div>
      <p className="money mt-1 text-[10px] text-slate-400">{caption}</p>
    </div>
  );
}

function itemColor(key: string) {
  const colors: Record<string, string> = {
    semen: "#1E3A8A",
    pasir: "#2563EB",
    dinding: "#3B82F6",
    lantai: "#60A5FA",
    cat: "#93C5FD",
    upah: "#D97706",
  };
  return colors[key] ?? "#94A3B8";
}
