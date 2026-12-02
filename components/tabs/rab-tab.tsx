"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  Package,
  Plus,
  Ruler,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  formatRupiah,
  hitungRAB,
  HARGA_CAT,
  HARGA_DINDING,
  HARGA_LANTAI,
  SPEC_CAT_LABEL,
  SPEC_DINDING_LABEL,
  SPEC_LANTAI_LABEL,
  type SpecCat,
  type SpecDinding,
  type SpecLantai,
  type ExtraMaterial,
} from "@/lib/rab-calculator";
import {
  HARGA_MATERIAL_2026,
  KATEGORI_MATERIAL,
  SUMBER_HARGA_2026,
  type MaterialCategory,
} from "@/lib/harga-material-2026";
import type { ProjectClient } from "@/lib/types";
import type { ActionResult } from "@/components/project-workspace";
import { ConfirmDialog } from "@/components/ui";

type FormState = {
  panjang: number;
  lebar: number;
  tinggi: number;
  batasAnggaran: number;
  specDinding: SpecDinding;
  specLantai: SpecLantai;
  specCat: SpecCat;
  rasioUpah: number;
  /** Material tambahan kustom (item RAB ekstra). */
  extraMaterials: ExtraMaterial[];
};

export function RabTab({
  project,
  canEdit,
  allowLockedEdit = false,
  saveProject,
  lockRab,
  onLocked,
  notify,
}: {
  project: ProjectClient;
  canEdit: boolean;
  allowLockedEdit?: boolean;
  saveProject: (data: Record<string, unknown>) => Promise<ActionResult>;
  lockRab: () => Promise<ActionResult>;
  onLocked: () => void;
  notify: (message: string, tone: "success" | "error") => void;
}) {
  const [form, setForm] = useState<FormState>({
    panjang: project.panjang,
    lebar: project.lebar,
    tinggi: project.tinggi,
    batasAnggaran: project.batasAnggaran,
    specDinding: project.specDinding,
    specLantai: project.specLantai,
    specCat: project.specCat,
    rasioUpah: project.rasioUpah,
    extraMaterials: Array.isArray(project.extraMaterials) ? project.extraMaterials : [],
  });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [statusText, setStatusText] = useState("");
  const [confirmLock, setConfirmLock] = useState(false);
  const [locking, setLocking] = useState(false);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef(form);
  const locked = project.rabLocked;
  const editable = canEdit && (!locked || allowLockedEdit);

  const rab = useMemo(() => hitungRAB(form), [form]);

  latestRef.current = form;

  useEffect(() => {
    if (!dirtyRef.current || !editable) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("saving");
    setStatusText("Menyimpan perubahan...");

    timerRef.current = setTimeout(async () => {
      const payload = latestRef.current;
      const result = await saveProject(payload);
      if (result.ok) {
        dirtyRef.current = false;
        setStatus("saved");
        setStatusText(
          "Tersimpan " +
            new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) +
            " WITA",
        );
      } else {
        setStatus("error");
        setStatusText(result.error ?? "Gagal menyimpan.");
      }
    }, 700);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [form, editable, saveProject]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    dirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const [custom, setCustom] = useState({
    nama: "",
    satuan: "",
    harga: "",
    jumlah: "1",
    kategori: "",
  });
  const [catalogPick, setCatalogPick] = useState("");

  function addExtraMaterial() {
    const nama = custom.nama.trim();
    if (!nama) return;
    const hargaNum = Number(custom.harga);
    const jumlahNum = Number(custom.jumlah);
    const next: ExtraMaterial[] = [
      ...form.extraMaterials,
      {
        nama,
        satuan: custom.satuan.trim() || "unit",
        harga: Number.isFinite(hargaNum) ? Math.max(0, hargaNum) : 0,
        jumlah: Number.isFinite(jumlahNum) ? Math.max(0, jumlahNum) : 1,
        kategori: custom.kategori.trim() || undefined,
      },
    ];
    update("extraMaterials", next);
    setCustom({ nama: "", satuan: "", harga: "", jumlah: "1", kategori: "" });
    setCatalogPick("");
  }

  function removeExtraMaterial(index: number) {
    update(
      "extraMaterials",
      form.extraMaterials.filter((_, i) => i !== index),
    );
  }

  function pickCatalogMaterial(key: string) {
    setCatalogPick(key);
    if (!key) return;
    const item = HARGA_MATERIAL_2026.find((m) => `${m.nama}|${m.satuan}|${m.harga}` === key);
    if (!item) return;
    setCustom((prev) => ({
      ...prev,
      nama: item.nama,
      satuan: item.satuan,
      harga: String(item.harga),
      kategori: item.kategori,
    }));
  }

  async function handleLock() {
    setLocking(true);
    const result = await lockRab();
    setLocking(false);
    if (result.ok) {
      setConfirmLock(false);
      notify("RAB berhasil dikunci dan 3 termin dibuat.", "success");
      onLocked();
    } else {
      notify(result.error ?? "Gagal mengunci RAB.", "error");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-5">
        {locked ? (
          <div className="flex items-start gap-3 rounded-xl border border-navy/20 bg-navy-50 px-4 py-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
            <div className="text-xs leading-relaxed text-navy">
              <p className="font-bold">RAB sudah dikunci</p>
              <p className="mt-0.5 text-navy/80">
                {allowLockedEdit
                  ? "Mode admin: kamu tetap bisa mengubah data. Setiap perubahan finansial akan otomatis membuka kunci RAB, menghapus 3 termin, dan mengosongkan escrow — kunci ulang setelah koreksi selesai."
                  : "Dimensi, spesifikasi, dan batas anggaran tidak bisa diubah. Hubungi admin bila perlu membuka kunci sebelum ada termin yang cair."}
              </p>
            </div>
          </div>
        ) : null}

        <section className="card p-5">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-navy" />
            <h2 className="text-sm font-bold text-slate-900">Dimensi & anggaran</h2>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {(
              [
                { key: "panjang", label: "Panjang", suffix: "m" },
                { key: "lebar", label: "Lebar", suffix: "m" },
                { key: "tinggi", label: "Tinggi", suffix: "m" },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label className="label" htmlFor={`dim-${field.key}`}>
                  {field.label} ({field.suffix})
                </label>
                <input
                  id={`dim-${field.key}`}
                  type="number"
                  min={0.5}
                  max={field.key === "tinggi" ? 20 : 100}
                  step={0.1}
                  inputMode="decimal"
                  className="input money"
                  disabled={!editable}
                  value={form[field.key]}
                  onChange={(e) => update(field.key, Number(e.target.value))}
                />
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="batas">
                Batas anggaran
              </label>
              <input
                id="batas"
                type="number"
                min={0}
                step={500_000}
                inputMode="numeric"
                className="input money"
                disabled={!editable}
                value={form.batasAnggaran}
                onChange={(e) => update("batasAnggaran", Number(e.target.value))}
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[10_000_000, 15_000_000, 25_000_000, 50_000_000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!editable}
                    onClick={() => update("batasAnggaran", preset)}
                    className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-500 transition hover:border-navy/40 hover:text-navy disabled:opacity-50"
                  >
                    {formatRupiah(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="rasio">
                Rasio upah · {Math.round(form.rasioUpah * 100)}%
              </label>
              <input
                id="rasio"
                type="range"
                min={0.2}
                max={0.5}
                step={0.01}
                disabled={!editable}
                className="mt-3 w-full accent-[#1E3A8A]"
                value={form.rasioUpah}
                onChange={(e) => update("rasioUpah", Number(e.target.value))}
              />
              <div className="money mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>20%</span>
                <span className="font-semibold text-amber-700">Upah {formatRupiah(rab.totalUpah)}</span>
                <span>50%</span>
              </div>
            </div>
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">Spesifikasi material</h2>
            </div>
            <span className="badge bg-amber-50 text-amber-700">SK NTB 2026</span>
          </div>

          <div className="mt-4 space-y-4">
            <SpecRow
              label="Dinding"
              disabled={!editable}
              value={form.specDinding}
              options={[
                { key: "bata_merah", label: SPEC_DINDING_LABEL.bata_merah, price: HARGA_DINDING.bata_merah },
                { key: "hebel", label: SPEC_DINDING_LABEL.hebel, price: HARGA_DINDING.hebel },
              ]}
              onChange={(v) => update("specDinding", v as SpecDinding)}
            />
            <SpecRow
              label="Lantai"
              disabled={!editable}
              value={form.specLantai}
              options={[
                { key: "keramik", label: SPEC_LANTAI_LABEL.keramik, price: HARGA_LANTAI.keramik },
                { key: "granit", label: SPEC_LANTAI_LABEL.granit, price: HARGA_LANTAI.granit },
              ]}
              onChange={(v) => update("specLantai", v as SpecLantai)}
            />
            <SpecRow
              label="Cat"
              disabled={!editable}
              value={form.specCat}
              options={[
                { key: "cat_standar", label: SPEC_CAT_LABEL.cat_standar, price: HARGA_CAT.cat_standar },
                { key: "cat_premium", label: SPEC_CAT_LABEL.cat_premium, price: HARGA_CAT.cat_premium },
              ]}
              onChange={(v) => update("specCat", v as SpecCat)}
            />
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-400">
            <Info className="mt-0.5 h-3 w-3 shrink-0" />
            Harga satuan material mengikuti SK NTB 2026 varian Pulau Lombok/Mataram. Hebel memakai
            estimasi pasar karena tidak tercantum di SK.
          </p>

          <div className="mt-4 rounded-xl border border-slate-200 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Plus className="h-3.5 w-3.5 text-amber-600" /> Material tambahan (kustom)
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
              Tambahkan material sendiri di luar {6} spesifikasi inti — pilih dari katalog SK 2026 di
              bawah atau isi manual. Jadi item RAB ekstra & ikut menaikkan total material + upah.
            </p>

            {form.extraMaterials.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5">
                {form.extraMaterials.map((material, index) => (
                  <li
                    key={`${material.nama}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-slate-700">{material.nama}</p>
                      <p className="money text-[10px] text-slate-400">
                        {material.jumlah.toLocaleString("id-ID")} {material.satuan} × {formatRupiah(material.harga)}
                        {material.kategori ? ` · ${material.kategori}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="money text-[11px] font-bold text-slate-900">
                        {formatRupiah(Math.round(material.jumlah * material.harga))}
                      </span>
                      <button
                        type="button"
                        disabled={!editable}
                        onClick={() => removeExtraMaterial(index)}
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        aria-label={`Hapus ${material.nama}`}
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-3 space-y-2">
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400" htmlFor="pick-catalog">
                Pilih dari katalog SK 2026 (opsional)
              </label>
              <select
                id="pick-catalog"
                className="select"
                disabled={!editable}
                value={catalogPick}
                onChange={(e) => pickCatalogMaterial(e.target.value)}
              >
                <option value="">— Isi manual —</option>
                {HARGA_MATERIAL_2026.map((m) => (
                  <option key={`${m.nama}|${m.satuan}|${m.harga}`} value={`${m.nama}|${m.satuan}|${m.harga}`}>
                    {m.nama} · {formatRupiah(m.harga)}/{m.satuan}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <label className="sr-only" htmlFor="custom-nama">Nama material</label>
                  <input
                    id="custom-nama"
                    className="input"
                    placeholder="Nama material"
                    disabled={!editable}
                    value={custom.nama}
                    onChange={(e) => setCustom({ ...custom, nama: e.target.value })}
                  />
                </div>
                <input
                  aria-label="Satuan"
                  className="input"
                  placeholder="Satuan (m², kg, zak…)"
                  disabled={!editable}
                  value={custom.satuan}
                  onChange={(e) => setCustom({ ...custom, satuan: e.target.value })}
                />
                <input
                  aria-label="Kategori"
                  className="input"
                  placeholder="Kategori (opsional)"
                  disabled={!editable}
                  value={custom.kategori}
                  onChange={(e) => setCustom({ ...custom, kategori: e.target.value })}
                />
                <input
                  aria-label="Harga satuan"
                  type="number"
                  min={0}
                  className="input money"
                  placeholder="Harga satuan (Rp)"
                  disabled={!editable}
                  value={custom.harga}
                  onChange={(e) => setCustom({ ...custom, harga: e.target.value })}
                />
                <input
                  aria-label="Jumlah"
                  type="number"
                  min={0}
                  step={0.1}
                  className="input money"
                  placeholder="Jumlah"
                  disabled={!editable}
                  value={custom.jumlah}
                  onChange={(e) => setCustom({ ...custom, jumlah: e.target.value })}
                />
              </div>

              <button
                type="button"
                disabled={!editable || !custom.nama.trim()}
                onClick={addExtraMaterial}
                className="btn-outline w-full !px-3 !py-2 text-xs disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah material
              </button>
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-bold text-slate-900">Volume material terhitung</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric label="Luas dinding" value={`${rab.luasDinding.toLocaleString("id-ID")} m²`} />
            <Metric label="Luas lantai" value={`${rab.luasLantai.toLocaleString("id-ID")} m²`} />
            <Metric label="Semen" value={`${rab.kebutuhanSemenZak} zak`} />
            <Metric label="Pasir" value={`${rab.kebutuhanPasirM3.toLocaleString("id-ID")} m³`} />
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Koefisien: semen 0,22 zak/m² dinding + 0,18 zak/m² lantai; pasir 0,045 m³/m² dinding +
            0,04 m³/m² lantai.
          </p>
        </section>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden print-break">
          <div className="bg-navy px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy-100">
                Total RAB
              </p>
              {rab.overBudget ? (
                <span className="badge bg-red-500/20 text-red-100">
                  <AlertTriangle className="h-3 w-3" /> Over budget
                </span>
              ) : (
                <span className="badge bg-green-500/20 text-green-100">
                  <CheckCircle2 className="h-3 w-3" /> Dalam batas
                </span>
              )}
            </div>
            <p className="money mt-1 text-3xl font-extrabold">{formatRupiah(rab.totalRAB)}</p>
            <p className="money mt-0.5 text-[11px] text-navy-100">
              {formatRupiah(rab.biayaPerM2)}/m² · material {formatRupiah(rab.totalMaterial)} + upah{" "}
              {formatRupiah(rab.totalUpah)}
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {rab.breakdown.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-700">{item.label}</p>
                  <p className="money text-[10px] text-slate-400">
                    {item.key === "upah"
                      ? `${Math.round(form.rasioUpah * 100)}% dari material`
                      : `${item.volume.toLocaleString("id-ID")} ${item.satuan} × ${formatRupiah(item.hargaSatuan)}`}
                  </p>
                </div>
                <p className="money shrink-0 text-xs font-bold text-slate-900">{formatRupiah(item.subtotal)}</p>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 bg-slate-50 px-5 py-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Batas anggaran</span>
              <span className="money font-semibold text-slate-700">{formatRupiah(form.batasAnggaran)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Sisa / defisit</span>
              <span className={`money font-bold ${rab.overBudget ? "text-red-600" : "text-green-700"}`}>
                {formatRupiah(rab.sisaAnggaran)}
              </span>
            </div>
          </div>
        </div>

        {rab.overBudget ? (
          <div className="card border-red-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-red-700">
              <AlertTriangle className="h-4 w-4" /> Saran penghematan otomatis
            </p>
            <ul className="mt-2.5 space-y-2">
              {rab.saranHemat.map((saran) => (
                <li key={saran} className="flex gap-2 text-[11px] leading-relaxed text-slate-600">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-red-400" />
                  {saran}
                </li>
              ))}
            </ul>
            <p className="money mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
              Kelebihan {formatRupiah(rab.overBudgetBy)} dari batas anggaran.
            </p>
          </div>
        ) : null}

        {canEdit ? (
          <div className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <p
                className={`text-[11px] font-medium ${
                  status === "error" ? "text-red-600" : status === "saving" ? "text-amber-600" : "text-slate-400"
                }`}
              >
                {status === "saving" ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-3 w-3 animate-spin" /> {statusText}
                  </span>
                ) : status === "error" ? (
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3 w-3" /> {statusText}
                  </span>
                ) : status === "saved" ? (
                  <span className="flex items-center gap-1.5 text-green-600">
                    <CheckCircle2 className="h-3 w-3" /> {statusText}
                  </span>
                ) : (
                  "Perubahan tersimpan otomatis (debounce 0,7 dtk)."
                )}
              </p>
            </div>

            {!locked ? (
              <button
                type="button"
                className="btn-primary mt-3 w-full"
                onClick={() => setConfirmLock(true)}
              >
                <Lock className="h-4 w-4" /> Kunci RAB & buat 3 termin
              </button>
            ) : (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-green-50 px-3 py-2.5 text-xs font-semibold text-green-700">
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4" /> RAB terkunci
                </span>
                <span className="money">{formatRupiah(project.totalUpah)} upah</span>
              </div>
            )}
          </div>
        ) : (
          <div className="card p-4 text-[11px] text-slate-500">
            Hanya pemilik proyek atau admin yang dapat mengubah RAB.
          </div>
        )}

        <div className="card p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Wallet className="h-4 w-4 text-amber-600" /> Rencana termin escrow
          </p>
          <div className="mt-3 space-y-2">
            {[
              { label: "Termin 1 · 30%", value: rab.totalUpah * 0.3 },
              { label: "Termin 2 · 40%", value: rab.totalUpah * 0.4 },
              { label: "Termin 3 · 30%", value: rab.totalUpah * 0.3 },
            ].map((t) => (
              <div key={t.label} className="flex items-center justify-between text-xs">
                <span className="text-slate-500">{t.label}</span>
                <span className="money font-semibold text-slate-800">{formatRupiah(Math.round(t.value))}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-400">
            <TrendingUp className="mt-0.5 h-3 w-3 shrink-0" />
            Nominal termin mengikuti total upah saat RAB dikunci dan tidak berubah setelahnya.
          </p>
        </div>
      </div>

      <MaterialCatalog />

      <ConfirmDialog
        open={confirmLock}
        onClose={() => setConfirmLock(false)}
        onConfirm={handleLock}
        busy={locking}
        title="Kunci RAB proyek?"
        tone="primary"
        confirmLabel="Ya, kunci RAB"
        description={
          <div className="space-y-2">
            <p>
              RAB akan dikunci pada <b>total {formatRupiah(rab.totalRAB)}</b> (material{" "}
              {formatRupiah(rab.totalMaterial)} + upah {formatRupiah(rab.totalUpah)}).
            </p>
            <p>Setelah dikunci, dimensi dan material tidak bisa diubah. Tiga termin escrow akan dibuat:</p>
            <ul className="list-disc pl-5">
              <li>Termin 1 — 30% ({formatRupiah(Math.round(rab.totalUpah * 0.3))})</li>
              <li>Termin 2 — 40% ({formatRupiah(Math.round(rab.totalUpah * 0.4))})</li>
              <li>Termin 3 — 30% ({formatRupiah(Math.round(rab.totalUpah * 0.3))})</li>
            </ul>
            {rab.overBudget ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                Perhatian: RAB melebihi batas anggaran sebesar {formatRupiah(rab.overBudgetBy)}.
              </p>
            ) : null}
          </div>
        }
      />
    </div>
  );
}

function SpecRow({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  disabled: boolean;
  options: { key: string; label: string; price: number }[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <p className="label">{label}</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(option.key)}
            className={`rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-70 ${
              value === option.key
                ? "border-navy bg-navy-50 ring-1 ring-navy/20"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <span className={`block text-xs font-semibold ${value === option.key ? "text-navy" : "text-slate-700"}`}>
              {option.label}
            </span>
            <span className="money block text-[10px] text-slate-400">
              {formatRupiah(option.price)}/m²
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="money mt-0.5 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}

const KATEGORI_OPTIONS: (MaterialCategory | "Semua")[] = ["Semua", ...KATEGORI_MATERIAL];

function MaterialCatalog() {
  const [query, setQuery] = useState("");
  const [kategori, setKategori] = useState<MaterialCategory | "Semua">("Semua");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HARGA_MATERIAL_2026.filter((material) => {
      if (kategori !== "Semua" && material.kategori !== kategori) return false;
      if (!q) return true;
      return (
        material.nama.toLowerCase().includes(q) ||
        (material.catatan ?? "").toLowerCase().includes(q) ||
        material.kategori.toLowerCase().includes(q)
      );
    });
  }, [query, kategori]);

  return (
    <section className="card p-5 lg:col-span-2 print:hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Katalog harga material 2026</h2>
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-slate-500">
              Acuan {SUMBER_HARGA_2026.judul} — {SUMBER_HARGA_2026.tentang}. Harga satuan material
              (belum termasuk upah &amp; angkut), varian {SUMBER_HARGA_2026.wilayah}.
            </p>
          </div>
        </div>
        <span className="badge bg-navy-50 text-navy">
          <Package className="h-3 w-3" /> {HARGA_MATERIAL_2026.length} material
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari material, mis. semen, keramik, cat…"
            aria-label="Cari material 2026"
            className="input pl-9"
          />
        </div>
        <p className="money shrink-0 text-[11px] text-slate-400">
          {items.length} dari {HARGA_MATERIAL_2026.length} material
        </p>
      </div>

      <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {KATEGORI_OPTIONS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setKategori(item)}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
              kategori === item
                ? "border-navy bg-navy text-white"
                : "border-slate-200 bg-white text-slate-500 hover:border-navy/40 hover:text-navy"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-3 max-h-[22rem] overflow-y-auto rounded-xl border border-slate-100">
        {items.length === 0 ? (
          <p className="px-3 py-10 text-center text-xs text-slate-400">
            Tidak ada material yang cocok dengan pencarian.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((material) => (
              <li
                key={`${material.nama}-${material.satuan}-${material.harga}`}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-700">{material.nama}</p>
                  <p className="text-[10px] text-slate-400">
                    {material.kategori}
                    {material.catatan ? ` · ${material.catatan}` : ""} · per {material.satuan}
                  </p>
                </div>
                <p className="money shrink-0 text-xs font-bold text-slate-900">
                  {formatRupiah(material.harga)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-400">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        SK menetapkan harga satuan tertinggi belanja pemerintah; harga pasar bisa lebih rendah.
        Hebel/bata ringan tidak tercantum di SK 2026 sehingga memakai estimasi pasar Mataram.
      </p>
    </section>
  );
}
