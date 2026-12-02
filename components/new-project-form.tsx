"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Loader2, Ruler, Sparkles } from "lucide-react";
import {
  formatRupiah,
  hitungRAB,
} from "@/lib/rab-calculator";export function NewProjectForm({ pemilikName }: { pemilikName: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    namaProyek: "Renovasi Ruang Tamu",
    panjang: 4.5,
    lebar: 4,
    tinggi: 3.5,
    batasAnggaran: 15_000_000,
    specDinding: "bata_merah" as const,
    specLantai: "keramik" as const,
    specCat: "cat_standar" as const,
    rasioUpah: 0.35,
    materialMode: "auto" as "auto" | "custom",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rab = useMemo(() => hitungRAB(form), [form]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal membuat proyek.");
      router.push(`/proyek/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat proyek.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-5">
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-navy" />
            <h2 className="text-sm font-bold text-slate-900">Informasi proyek</h2>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="namaProyek">Nama proyek</label>
              <input
                id="namaProyek"
                className="input"
                value={form.namaProyek}
                onChange={(e) => setForm({ ...form, namaProyek: e.target.value })}
                required
                maxLength={120}
              />
              <p className="mt-1 text-[11px] text-slate-400">Pemilik: {pemilikName}</p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "panjang" as const, label: "Panjang (m)" },
                { key: "lebar" as const, label: "Lebar (m)" },
                { key: "tinggi" as const, label: "Tinggi (m)" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="label" htmlFor={field.key}>{field.label}</label>
                  <input
                    id={field.key}
                    type="number"
                    min={0.5}
                    max={field.key === "tinggi" ? 20 : 100}
                    step={0.1}
                    className="input money"
                    value={form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: Number(e.target.value) })}
                    required
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="batasAnggaran">Batas anggaran (Rp)</label>
                <input
                  id="batasAnggaran"
                  type="number"
                  min={0}
                  step={500_000}
                  className="input money"
                  value={form.batasAnggaran}
                  onChange={(e) => setForm({ ...form, batasAnggaran: Number(e.target.value) })}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="rasioUpah">
                  Rasio upah · {Math.round(form.rasioUpah * 100)}%
                </label>
                <input
                  id="rasioUpah"
                  type="range"
                  min={0.2}
                  max={0.5}
                  step={0.01}
                  className="mt-3 w-full accent-[#1E3A8A]"
                  value={form.rasioUpah}
                  onChange={(e) => setForm({ ...form, rasioUpah: Number(e.target.value) })}
                />
                <p className="mt-1 text-[11px] text-slate-400">Standar swakelola 30–40% dari material.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">Material</h2>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Secara default 5 material otomatis ikut dihitung. Kosongkan bila kamu hanya ingin memakai
            material yang kamu tambahkan sendiri (tambahkan di tab <b>Tambah material</b> setelah
            proyek dibuka). Harga acuan SK Gubernur NTB TA 2026.
          </p>
          <label className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800">
            <input
              type="checkbox"
              className="mt-0.5 accent-[#1E3A8A]"
              checked={form.materialMode === "custom"}
              onChange={(e) =>
                setForm({ ...form, materialMode: e.target.checked ? "custom" : "auto" })
              }
            />
            <span>
              <b>Kosongkan material otomatis (hanya material saya)</b> — tidak menambahkan 5 item
              otomatis (Semen, Pasir, Dinding, Lantai, Cat); RAB hanya berisi material sendiri +
              upah. <i>Biar ga double.</i>
            </span>
          </label>
        </div>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden">
          <div className="bg-navy px-5 py-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy-100">Estimasi RAB</p>
            <p className="money mt-1 text-2xl font-extrabold">{formatRupiah(rab.totalRAB)}</p>
            <p className="money mt-0.5 text-[11px] text-navy-100">
              {formatRupiah(rab.biayaPerM2)} / m² · {rab.luasDinding.toLocaleString("id-ID")} m² dinding ·{" "}
              {rab.luasLantai.toLocaleString("id-ID")} m² lantai
            </p>
          </div>

          <div className="space-y-3 px-5 py-4">
            {rab.breakdown.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-slate-500">{item.label}</span>
                <span className="money shrink-0 font-semibold text-slate-800">{formatRupiah(item.subtotal)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="font-semibold text-slate-600">Total material</span>
              <span className="money font-bold text-slate-900">{formatRupiah(rab.totalMaterial)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">Upah ({Math.round(form.rasioUpah * 100)}%)</span>
              <span className="money font-bold text-amber-700">{formatRupiah(rab.totalUpah)}</span>
            </div>
            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-medium ${
                rab.overBudget ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
              }`}
            >
              {rab.overBudget
                ? `Melebihi batas ${formatRupiah(rab.overBudgetBy)}.`
                : `Masih di bawah batas ${formatRupiah(rab.sisaAnggaran)}.`}
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        ) : null}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {busy ? "Menyimpan..." : "Simpan & buka proyek"}
        </button>
        <Link href="/dashboard" className="btn-ghost w-full">
          <ArrowLeft className="h-4 w-4" /> Kembali ke dashboard
        </Link>
      </div>
    </form>
  );
}

