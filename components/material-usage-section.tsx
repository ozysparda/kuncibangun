"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { formatNumber } from "@/lib/rab-calculator";
import type { UsageRow } from "@/lib/material-usage";

type Totals = { rencana: number; digunakan: number; sisa: number; persen: number; jumlahMaterial: number };

export function MaterialUsageSection({ projectId }: { projectId: string }) {
  const [rows, setRows] = useState<UsageRow[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [canInput, setCanInput] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [note, setNote] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/material-usage`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRows(data.rows ?? []);
        setTotals(data.totals ?? null);
        setCanInput(Boolean(data.canInput));
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(row: UsageRow) {
    setSaving(row.nama);
    const digunakan = Number(draft[row.nama] ?? row.digunakan) || 0;
    try {
      await fetch(`/api/projects/${projectId}/material-usage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: row.nama,
          satuan: row.satuan,
          rencana: row.rencana,
          digunakan,
          catatan: note[row.nama] ?? "",
        }),
      });
      await load();
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="card p-5 lg:col-span-2 print-break">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Penghabisan material (pengawas)</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
            Pengawas mencatat berapa material yang <b>sudah dipakai</b>. Bandingkan dengan rencana;
            <b> sisa = rencana − terpakai</b>. Input terbuka untuk pengawas/admin/pemilik/mandor.
          </p>
        </div>
        {canInput ? <span className="badge bg-amber-50 text-amber-700">Bisa input</span> : <span className="badge bg-slate-100 text-slate-500">Read-only</span>}
      </div>

      {totals ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Rencana" value={formatNumber(totals.rencana)} />
          <Stat label="Terpakai" value={formatNumber(totals.digunakan)} />
          <Stat label="Sisa" value={formatNumber(totals.sisa)} />
          <Stat label="% terpakai" value={`${totals.persen}%`} />
        </div>
      ) : null}

      {loading ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat…</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-left text-[10px] uppercase tracking-wide text-slate-400">
                <th className="px-3 py-2">Material</th>
                <th className="px-3 py-2 text-right">Rencana</th>
                <th className="px-3 py-2 text-right">Terpakai</th>
                <th className="px-3 py-2 text-right">Sisa</th>
                <th className="px-3 py-2 text-right">%</th>
                {canInput ? <th className="px-3 py-2">Catat pakai</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.nama}>
                  <td className="px-3 py-2 font-medium text-slate-700">
                    {row.nama}<span className="text-slate-400"> · {row.satuan}</span>
                  </td>
                  <td className="money px-3 py-2 text-right">{formatNumber(row.rencana)}</td>
                  <td className="money px-3 py-2 text-right">{formatNumber(row.digunakan)}</td>
                  <td className={`money px-3 py-2 text-right ${row.sisa < 0 ? "font-bold text-red-600" : ""}`}>{formatNumber(row.sisa)}</td>
                  <td className="money px-3 py-2 text-right">{row.persen}%</td>
                  {canInput ? (
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number" min={0} step={0.1}
                          className="input !w-20 !px-2 !py-1.5 money"
                          value={draft[row.nama] ?? String(row.digunakan)}
                          onChange={(e) => setDraft((p) => ({ ...p, [row.nama]: e.target.value }))}
                        />
                        <input
                          className="input !w-24 !px-2 !py-1.5"
                          placeholder="catatan"
                          value={note[row.nama] ?? ""}
                          onChange={(e) => setNote((p) => ({ ...p, [row.nama]: e.target.value }))}
                        />
                        <button
                          type="button"
                          className="btn-outline !px-2 !py-1.5"
                          disabled={saving === row.nama}
                          onClick={() => save(row)}
                        >
                          {saving === row.nama ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="money mt-0.5 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}
