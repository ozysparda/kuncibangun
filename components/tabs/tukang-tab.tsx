"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Banknote,
  Briefcase,
  CheckCircle2,
  HardHat,
  Loader2,
  Lock,
  MapPin,
  Star,
  Wallet,
} from "lucide-react";
import { KATEGORI_TUKANG } from "@/lib/constants";
import { formatRupiah, hitungRAB } from "@/lib/rab-calculator";
import { initials } from "@/lib/format";
import type { ProjectClient } from "@/lib/types";
import type { ActionResult } from "@/components/project-workspace";
import { ConfirmDialog } from "@/components/ui";

type Profile = {
  id: string;
  kategori: string;
  keahlian: string;
  lokasi: string;
  pengalamanTahun: number;
  rating: number;
  proyekSelesai: number;
  isVerified: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    bankName: string | null;
    bankAccount: string | null;
    projectsAsTukang: { id: string; namaProyek: string; escrowLocked: boolean }[];
  };
};

export function TukangTab({
  project,
  canManage,
  isAdmin = false,
  saveProject,
  lockEscrow,
  onEscrowLocked,
  notify,
}: {
  project: ProjectClient;
  canManage: boolean;
  isAdmin?: boolean;
  saveProject: (data: Record<string, unknown>) => Promise<ActionResult>;
  lockEscrow: () => Promise<ActionResult>;
  onEscrowLocked: () => void;
  notify: (message: string, tone: "success" | "error") => void;
}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [kategori, setKategori] = useState("");
  const [sort, setSort] = useState("rating");
  const [assigning, setAssigning] = useState<string | null>(null);
  const [confirmEscrow, setConfirmEscrow] = useState(false);
  const [locking, setLocking] = useState(false);

  const rab = useMemo(() => hitungRAB(project), [project]);
  const selectedId = project.tukang?.id ?? null;
  const lockedForUser = project.escrowLocked && !isAdmin;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (kategori) params.set("kategori", kategori);
    params.set("sort", sort);
    fetch(`/api/tukang?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!alive) return;
        setProfiles(Array.isArray(data) ? data : []);
      })
      .catch(() => alive && setProfiles([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [kategori, sort]);

  async function pilih(profile: Profile) {
    if (!canManage || lockedForUser) return;
    setAssigning(profile.user.id);
    const result = await saveProject({ tukangId: profile.user.id });
    setAssigning(null);
    if (result.ok) {
      notify(`${profile.user.name} dipilih sebagai mandor proyek.`, "success");
    } else {
      notify(result.error ?? "Gagal memilih mandor.", "error");
    }
  }

  async function handleLockEscrow() {
    setLocking(true);
    const result = await lockEscrow();
    setLocking(false);
    if (result.ok) {
      setConfirmEscrow(false);
      notify("Dana upah berhasil dikunci di escrow.", "success");
      onEscrowLocked();
    } else {
      notify(result.error ?? "Gagal mengunci escrow.", "error");
    }
  }

  const kategoriAktif = project.tukang?.tukangProfile?.kategori;
  const relevan = useMemo(
    () => (kategoriAktif ? profiles.filter((p) => p.kategori === kategoriAktif) : profiles),
    [profiles, kategoriAktif],
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Pilih mandor terverifikasi</h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {relevan.length} mandor relevan · diurutkan berdasarkan {sort === "rating" ? "rating" : sort === "proyek" ? "jumlah proyek" : "pengalaman"}
              </p>
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="select !w-auto !py-2 text-xs">
              <option value="rating">Rating tertinggi</option>
              <option value="proyek">Proyek terbanyak</option>
              <option value="pengalaman">Pengalaman terlama</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-5 py-3">
            <FilterChip active={kategori === ""} onClick={() => setKategori("")}>
              Semua kategori
            </FilterChip>
            {KATEGORI_TUKANG.map((item) => (
              <FilterChip key={item} active={kategori === item} onClick={() => setKategori(item)}>
                {item}
              </FilterChip>
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-5 py-14 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat mandor...
              </div>
            ) : profiles.length === 0 ? (
              <div className="px-5 py-14 text-center text-xs text-slate-400">
                Tidak ada mandor terverifikasi pada kategori ini.
              </div>
            ) : (
              profiles.map((profile) => {
                const active = selectedId === profile.user.id;
                const bank = profile.user.bankName
                  ? `${profile.user.bankName} · ${profile.user.bankAccount ?? "-"}`
                  : "Rekening belum diisi";
                return (
                  <div
                    key={profile.id}
                    className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between ${
                      active ? "bg-navy-50/50" : ""
                    }`}
                  >
                    <div className="flex min-w-0 gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-xs font-bold text-white">
                        {initials(profile.user.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-slate-900">{profile.user.name}</p>
                          {profile.isVerified ? (
                            <span className="badge bg-green-50 text-green-700">
                              <BadgeCheck className="h-3 w-3" /> Terverifikasi
                            </span>
                          ) : null}
                          {active ? <span className="badge bg-navy text-white">Dipilih</span> : null}
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-navy">{profile.kategori}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                          {profile.keahlian}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <b className="text-slate-600">{profile.rating.toFixed(1)}</b>
                          </span>
                          <span className="flex items-center gap-1">
                            <Briefcase className="h-3 w-3" /> {profile.proyekSelesai} proyek
                          </span>
                          <span className="flex items-center gap-1">
                            <HardHat className="h-3 w-3" /> {profile.pengalamanTahun} thn
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {profile.lokasi}
                          </span>
                        </div>
                        <p className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
                          <Banknote className="h-3 w-3" /> {bank}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 sm:pl-3">
                      {active ? (
                        <span className="badge bg-green-50 text-green-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Mandor aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canManage || lockedForUser || assigning !== null}
                          onClick={() => pilih(profile)}
                          className="btn-outline w-full !px-3 !py-2 text-xs sm:w-auto"
                        >
                          {assigning === profile.user.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : null}
                          {lockedForUser ? "Escrow terkunci" : "Pilih mandor"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="card overflow-hidden print-break">
            <div className="bg-amber-600 px-5 py-4 text-white">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-100">
                <Lock className="h-3.5 w-3.5" /> Escrow upah tukang
              </p>
              <p className="money mt-1 text-2xl font-extrabold">{formatRupiah(rab.totalUpah)}</p>
              <p className="text-[11px] text-amber-100">Ditahan sampai checklist mutu terpenuhi</p>
            </div>

            <div className="space-y-3 px-5 py-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Mandor</span>
                <span className="max-w-[60%] truncate font-semibold text-slate-800">
                  {project.tukang?.name ?? "Belum dipilih"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Rekening bersama</span>
                <span className="max-w-[60%] truncate text-right font-semibold text-slate-800">
                  {project.tukang?.bankName
                    ? `${project.tukang.bankName} · ${project.tukang.bankAccount ?? "-"}`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">RAB</span>
                <span
                  className={`badge ${project.rabLocked ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"}`}
                >
                  {project.rabLocked ? "Terkunci" : "Belum dikunci"}
                </span>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                {(
                  project.milestones.length
                    ? project.milestones
                    : [
                        { id: "t1", kode: "TERMIN-1", bobot: 0.3, nominal: Math.round(rab.totalUpah * 0.3) },
                        { id: "t2", kode: "TERMIN-2", bobot: 0.4, nominal: Math.round(rab.totalUpah * 0.4) },
                        { id: "t3", kode: "TERMIN-3", bobot: 0.3, nominal: Math.round(rab.totalUpah * 0.3) },
                      ]
                ).map((m, index) => (
                  <div key={m.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Termin {index + 1} · {Math.round(m.bobot * 100)}%
                    </span>
                    <span className="money font-semibold text-slate-800">{formatRupiah(m.nominal)}</span>
                  </div>
                ))}
              </div>

              {project.escrowLocked ? (
                <div className="rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-[11px] leading-relaxed text-green-700">
                  <p className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Escrow aktif
                  </p>
                  <p className="mt-1 text-green-700/80">
                    Upah sudah dikunci. Cairkan termin satu per satu di tab Progres setelah checklist
                    mutu dicentang.
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-amber w-full"
                    disabled={!canManage || !project.rabLocked || !project.tukangId}
                    onClick={() => setConfirmEscrow(true)}
                  >
                    <Wallet className="h-4 w-4" /> Kunci Dana Escrow
                  </button>
                  <p className="text-[10px] leading-relaxed text-slate-400">
                    {!project.rabLocked
                      ? "Kunci RAB terlebih dahulu di tab RAB."
                      : !project.tukangId
                        ? "Pilih mandor terlebih dahulu."
                        : "Dana upah akan ditahan dan baru bisa dicairkan per termin."}
                  </p>
                </>
              )}
            </div>
          </section>

          {selectedId && canManage && !lockedForUser ? (
            <button
              type="button"
              onClick={async () => {
                const result = await saveProject({ tukangId: null });
                notify(result.ok ? "Mandor dikosongkan." : result.error ?? "Gagal.", result.ok ? "success" : "error");
              }}
              className="btn-ghost w-full text-xs"
            >
              Kosongkan pilihan mandor
            </button>
          ) : null}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmEscrow}
        onClose={() => setConfirmEscrow(false)}
        onConfirm={handleLockEscrow}
        busy={locking}
        tone="amber"
        title="Kunci dana upah di escrow?"
        confirmLabel="Ya, kunci escrow"
        description={
          <div className="space-y-2">
            <p>
              Sebanyak <b className="money">{formatRupiah(rab.totalUpah)}</b> akan dikunci untuk{" "}
              <b>{project.tukang?.name}</b> dan tidak bisa diganti mandor.
            </p>
            <p>Pencairan hanya bisa dilakukan pemilik setelah semua checklist mutu pada termin tercentang.</p>
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
              Pastikan rekening tujuan sudah benar: {project.tukang?.bankName ?? "—"} ·{" "}
              {project.tukang?.bankAccount ?? "—"}.
            </p>
          </div>
        }
      />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
        active ? "bg-navy text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
      }`}
    >
      {children}
    </button>
  );
}
