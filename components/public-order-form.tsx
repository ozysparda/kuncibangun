"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import {
  formatRupiah,
  hitungRAB,
  type ExtraMaterial,
} from "@/lib/rab-calculator";
import { HARGA_MATERIAL_2026 } from "@/lib/harga-material-2026";

export function PublicOrderForm() {
  const [form, setForm] = useState({
    namaProyek: "Renovasi Rumah Saya",
    contactName: "",
    contactPhone: "",
    panjang: 4.5,
    lebar: 4,
    tinggi: 3.5,
    batasAnggaran: 15_000_000,
    rasioUpah: 0.35,
    materialMode: "auto" as "auto" | "custom",
  });
  const [extraMaterials, setExtraMaterials] = useState<ExtraMaterial[]>([]);
  const [custom, setCustom] = useState({ nama: "", satuan: "", harga: "", jumlah: "1" });
  const [catalogPick, setCatalogPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ publicUrl: string; totalRAB: number } | null>(null);

  const rab = useMemo(
    () =>
      hitungRAB({
        ...form,
        specDinding: "bata_merah",
        specLantai: "keramik",
        specCat: "cat_standar",
        extraMaterials,
      }),
    [form, extraMaterials],
  );

  function addExtra() {
    const nama = custom.nama.trim();
    if (!nama) return;
    const hargaNum = Number(custom.harga);
    const jumlahNum = Number(custom.jumlah);
    setExtraMaterials((prev) => [
      ...prev,
      {
        nama,
        satuan: custom.satuan.trim() || "unit",
        harga: Number.isFinite(hargaNum) ? Math.max(0, hargaNum) : 0,
        jumlah: Number.isFinite(jumlahNum) ? Math.max(0, jumlahNum) : 1,
      },
    ]);
    setCustom({ nama: "", satuan: "", harga: "", jumlah: "1" });
    setCatalogPick("");
  }

  function pickCatalog(key: string) {
    setCatalogPick(key);
    if (!key) return;
    const item = HARGA_MATERIAL_2026.find((m) => `${m.nama}|${m.satuan}|${m.harga}` === key);
    if (!item) return;
    setCustom((p) => ({ ...p, nama: item.nama, satuan: item.satuan, harga: String(item.harga) }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/public/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, extraMaterials }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan.");
      setResult({ publicUrl: data.publicUrl, totalRAB: data.rab.totalRAB });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const absolute = typeof window !== "undefined" ? window.location.origin + result.publicUrl : result.publicUrl;
    return (
      <div className="card space-y-4 p-6 text-center">
        <p className="text-3xl">✅</p>
        <h2 className="text-lg font-extrabold text-navy">Tersimpan!</h2>
        <p className="text-sm text-slate-600">
          Estimasi total RAB: <b className="money">{formatRupiah(result.totalRAB)}</b>
        </p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left">
          <p className="text-[11px] font-semibold text-slate-500">Link publik kamu</p>
          <a href={result.publicUrl} className="break-all text-sm font-semibold text-navy underline">
            {absolute}
          </a>
        </div>
        <div className="flex flex-col gap-2">
          <a href={result.publicUrl} className="btn-primary w-full">
            <ArrowRight className="h-4 w-4" /> Buka halaman publik
          </a>
          <button type="button" className="btn-outline w-full" onClick={() => setResult(null)}>
            Buat RAB lagi
          </button>
        </div>
        <p className="text-[11px] text-slate-400">Simpan link ini. Tidak perlu akun.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-bold text-slate-900">Kontak kamu</h2>
        <div>
          <label className="label" htmlFor="namaProyek">Nama proyek</label>
          <input id="namaProyek" className="input" value={form.namaProyek} required maxLength={120}
            onChange={(e) => setForm({ ...form, namaProyek: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="contactName">Nama kamu (opsional)</label>
            <input id="contactName" className="input" value={form.contactName} maxLength={120}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="contactPhone">WhatsApp/telepon (opsional)</label>
            <input id="contactPhone" className="input" value={form.contactPhone} maxLength={40} inputMode="tel"
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-bold text-slate-900">Ukuran ruangan (m)</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { key: "panjang" as const, label: "Panjang" },
            { key: "lebar" as const, label: "Lebar" },
            { key: "tinggi" as const, label: "Tinggi" },
          ].map((f) => (
            <div key={f.key}>
              <label className="label" htmlFor={f.key}>{f.label}</label>
              <input id={f.key} type="number" min={0.5} max={f.key === "tinggi" ? 20 : 100} step={0.1}
                className="input money" value={form[f.key]} required
                onChange={(e) => setForm({ ...form, [f.key]: Number(e.target.value) })} />
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="batas">Batas anggaran (Rp)</label>
            <input id="batas" type="number" min={0} step={500000} className="input money" value={form.batasAnggaran} required
              onChange={(e) => setForm({ ...form, batasAnggaran: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label" htmlFor="rasio">Rasio upah · {Math.round(form.rasioUpah * 100)}%</label>
            <input id="rasio" type="range" min={0.2} max={0.5} step={0.01} className="mt-3 w-full accent-[#1E3A8A]"
              value={form.rasioUpah} onChange={(e) => setForm({ ...form, rasioUpah: Number(e.target.value) })} />
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-bold text-slate-900">Material</h2>
        <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800">
          <input type="checkbox" className="mt-0.5 accent-[#1E3A8A]" checked={form.materialMode === "custom"}
            onChange={(e) => setForm({ ...form, materialMode: e.target.checked ? "custom" : "auto" })} />
          <span><b>Kosongkan material otomatis (hanya material saya)</b> — tidak menambahkan Semen/Pasir/Dinding/Lantai/Cat; RAB hanya berisi material kamu + upah.</span>
        </label>

        {extraMaterials.length > 0 ? (
          <ul className="space-y-1.5">
            {extraMaterials.map((m, i) => (
              <li key={`${m.nama}-${i}`} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5">
                <span className="min-w-0 truncate text-[11px] font-semibold text-slate-700">
                  {m.nama} <span className="font-normal text-slate-400">· {m.jumlah} {m.satuan} × {formatRupiah(m.harga)}</span>
                </span>
                <button type="button" className="text-[10px] font-semibold text-red-600"
                  onClick={() => setExtraMaterials((prev) => prev.filter((_, idx) => idx !== i))}>Hapus</button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="space-y-2 rounded-xl border border-slate-200 p-3">
          <select className="select" value={catalogPick} onChange={(e) => pickCatalog(e.target.value)}>
            <option value="">— Pilih katalog SK 2026 atau isi manual —</option>
            {HARGA_MATERIAL_2026.map((m) => (
              <option key={`${m.nama}|${m.satuan}|${m.harga}`} value={`${m.nama}|${m.satuan}|${m.harga}`}>
                {m.nama} · {formatRupiah(m.harga)}/{m.satuan}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input className="input col-span-2" placeholder="Nama material" value={custom.nama}
              onChange={(e) => setCustom({ ...custom, nama: e.target.value })} />
            <input className="input" placeholder="Satuan" value={custom.satuan}
              onChange={(e) => setCustom({ ...custom, satuan: e.target.value })} />
            <input className="input" placeholder="Jumlah" type="number" min={0} step={0.1} value={custom.jumlah}
              onChange={(e) => setCustom({ ...custom, jumlah: e.target.value })} />
            <input className="input col-span-2 money" placeholder="Harga satuan (Rp)" type="number" min={0} value={custom.harga}
              onChange={(e) => setCustom({ ...custom, harga: e.target.value })} />
          </div>
          <button type="button" className="btn-outline w-full !px-3 !py-2 text-xs" disabled={!custom.nama.trim()} onClick={addExtra}>
            <Plus className="h-3.5 w-3.5" /> Tambah material
          </button>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="bg-navy px-5 py-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy-100">Estimasi RAB</p>
          <p className="money mt-1 text-2xl font-extrabold">{formatRupiah(rab.totalRAB)}</p>
          <p className="money mt-0.5 text-[11px] text-navy-100">
            material {formatRupiah(rab.totalMaterial)} + upah {formatRupiah(rab.totalUpah)}
          </p>
        </div>
        <div className="space-y-1.5 px-5 py-4">
          {rab.breakdown.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-3 text-xs">
              <span className="min-w-0 truncate text-slate-500">{item.label}</span>
              <span className="money shrink-0 font-semibold text-slate-800">{formatRupiah(item.subtotal)}</span>
            </div>
          ))}
          {rab.overBudget ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">Melebihi batas {formatRupiah(rab.overBudgetBy)}.</p>
          ) : (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-[11px] font-medium text-green-700">Masih di bawah batas {formatRupiah(rab.sisaAnggaran)}.</p>
          )}
        </div>
      </section>

      {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</div> : null}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        {busy ? "Menyimpan..." : "Simpan & dapatkan link publik"}
      </button>
    </form>
  );
}
