import { hitungRAB } from "./rab-calculator";

export type PlannedMaterial = {
  nama: string;
  satuan: string;
  rencana: number;
};

export type UsageRecord = {
  nama: string;
  satuan: string;
  rencana: number;
  digunakan: number;
  catatan?: string | null;
  dicatatOleh?: string | null;
};

export type UsageRow = {
  nama: string;
  satuan: string;
  rencana: number;
  digunakan: number;
  sisa: number;
  persen: number; // % terpakai dari rencana
};

export type UsageTotals = {
  rencana: number;
  digunakan: number;
  sisa: number;
  persen: number;
  jumlahMaterial: number;
};

/** Material yang direncanakan (RAB) dari proyek — kecuali baris upah. */
export function plannedMaterials(project: {
  panjang: number;
  lebar: number;
  tinggi: number;
  batasAnggaran: number;
  rasioUpah: number;
  specDinding: string;
  specLantai: string;
  specCat: string;
  materialMode?: string | null;
  extraMaterials?: unknown;
}): PlannedMaterial[] {
  const rab = hitungRAB({
    panjang: project.panjang,
    lebar: project.lebar,
    tinggi: project.tinggi,
    batasAnggaran: project.batasAnggaran,
    rasioUpah: project.rasioUpah,
    specDinding: (project.specDinding as never) ?? "bata_merah",
    specLantai: (project.specLantai as never) ?? "keramik",
    specCat: (project.specCat as never) ?? "cat_standar",
    materialMode: project.materialMode === "custom" ? "custom" : "auto",
    extraMaterials: project.extraMaterials,
  });
  return rab.breakdown
    .filter((item) => item.key !== "upah")
    .map((item) => ({ nama: item.label, satuan: item.satuan, rencana: round(item.volume) }));
}

/** Gabungkan material rencana + catatan penghabisan yang sudah diinput pengawas. */
export function buildUsageRows(planned: PlannedMaterial[], usage: UsageRecord[]): UsageRow[] {
  const map = new Map<string, UsageRow>();

  for (const p of planned) {
    map.set(keyOf(p.nama), { nama: p.nama, satuan: p.satuan, rencana: p.rencana, digunakan: 0, sisa: p.rencana, persen: 0 });
  }

  for (const u of usage) {
    const k = keyOf(u.nama);
    const existing = map.get(k);
    const rencana = u.rencana > 0 ? u.rencana : existing?.rencana ?? 0;
    const digunakan = (existing?.digunakan ?? 0) + u.digunakan;
    const satuan = u.satuan || existing?.satuan || "unit";
    map.set(k, {
      nama: existing?.nama ?? u.nama,
      satuan,
      rencana,
      digunakan: round(digunakan),
      sisa: round(rencana - digunakan),
      persen: rencana > 0 ? Math.round((digunakan / rencana) * 100) : 0,
    });
  }

  // recompute sisa/persen untuk baris yang tidak di-update usage
  for (const [k, row] of map) {
    row.sisa = round(row.rencana - row.digunakan);
    row.persen = row.rencana > 0 ? Math.round((row.digunakan / row.rencana) * 100) : 0;
    map.set(k, row);
  }

  return Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

export function summarizeUsage(rows: UsageRow[]): UsageTotals {
  const rencana = rows.reduce((s, r) => s + r.rencana, 0);
  const digunakan = rows.reduce((s, r) => s + r.digunakan, 0);
  return {
    rencana: round(rencana),
    digunakan: round(digunakan),
    sisa: round(rencana - digunakan),
    persen: rencana > 0 ? Math.round((digunakan / rencana) * 100) : 0,
    jumlahMaterial: rows.length,
  };
}

function keyOf(nama: string) {
  return nama.trim().toLowerCase();
}

function round(n: number) {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}
