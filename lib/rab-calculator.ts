// KunciBangun — kalkulator RAB bersama (client & server)
// Semua rumus koefisien sipil, harga satuan, dan deteksi over-budget
// WAJIB identik antara tampilan client dan penyimpanan server.
//
// Harga satuan material mengacu pada Standar Harga Satuan Pemerintah
// Provinsi NTB Tahun Anggaran 2026 (Keputusan Gubernur NTB Nomor
// 100.3.3.1-324 Tahun 2025), varian Pulau Lombok/Mataram.
// Lihat lib/harga-material-2026.ts untuk daftar lengkap + sumbernya.

import { HARGA_2026 } from "./harga-material-2026";

export const HARGA_SEMEN_ZAK = HARGA_2026.semenZak; // Semen PC (P. Lombok) Rp 87.400/zak
export const HARGA_PASIR_M3 = HARGA_2026.pasirPasangM3; // Pasir pasang (P. Lombok) Rp 213.000/m³

// Harga terpasang per m² (material saja, upah dihitung terpisah).
// Bata merah: 70 bh/m² × Rp 1.400 = Rp 98.000 (mortar dihitung di baris semen & pasir).
// Hebel tidak tercantum di SK 2026 — memakai estimasi pasar Mataram.
export const HARGA_DINDING = {
  bata_merah: 98_000,
  hebel: 145_000,
} as const;

// Keramik kw I polos Rp 85.200 + nat Rp 20.800 + perekat Rp 17.000 ≈ Rp 123.000/m².
// Granit Indogress Rp 199.500 + nat Rp 20.800 + perekat Rp 17.000 ≈ Rp 237.000/m².
export const HARGA_LANTAI = {
  keramik: 123_000,
  granit: 237_000,
} as const;

// Cat interior Rp 46.300/kg (≈5 m²/kg) + plamir + siler ≈ Rp 25.000/m².
// Mutu menengah Rp 78.200/kg + plamir + siler ≈ Rp 31.000/m².
export const HARGA_CAT = {
  cat_standar: 25_000,
  cat_premium: 31_000,
} as const;

export const SPEC_DINDING_LABEL: Record<keyof typeof HARGA_DINDING, string> = {
  bata_merah: "Bata Merah",
  hebel: "Hebel / AAC",
};

export const SPEC_LANTAI_LABEL: Record<keyof typeof HARGA_LANTAI, string> = {
  keramik: "Keramik",
  granit: "Granit",
};

export const SPEC_CAT_LABEL: Record<keyof typeof HARGA_CAT, string> = {
  cat_standar: "Cat Standar",
  cat_premium: "Cat Premium",
};

export type SpecDinding = keyof typeof HARGA_DINDING;
export type SpecLantai = keyof typeof HARGA_LANTAI;
export type SpecCat = keyof typeof HARGA_CAT;

export type RabInput = {
  panjang: number;
  lebar: number;
  tinggi: number;
  batasAnggaran: number;
  specDinding: SpecDinding;
  specLantai: SpecLantai;
  specCat: SpecCat;
  rasioUpah: number;
};

export type RabBreakdownItem = {
  key: string;
  label: string;
  volume: number;
  satuan: string;
  hargaSatuan: number;
  subtotal: number;
};

export type RabResult = {
  luasDinding: number;
  luasLantai: number;
  kebutuhanSemenZak: number;
  kebutuhanPasirM3: number;
  biayaSemen: number;
  biayaPasir: number;
  biayaDinding: number;
  biayaLantai: number;
  biayaCat: number;
  totalMaterial: number;
  totalUpah: number;
  totalRAB: number;
  batasAnggaran: number;
  sisaAnggaran: number;
  overBudget: boolean;
  overBudgetBy: number;
  biayaPerM2: number;
  breakdown: RabBreakdownItem[];
  saranHemat: string[];
};

export function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function hitungRAB(input: RabInput): RabResult {
  const panjang = Math.max(0, safeNumber(input.panjang));
  const lebar = Math.max(0, safeNumber(input.lebar));
  const tinggi = Math.max(0, safeNumber(input.tinggi));
  const batasAnggaran = Math.max(0, Math.round(safeNumber(input.batasAnggaran)));
  const rasioUpah = Math.min(0.9, Math.max(0, safeNumber(input.rasioUpah, 0.35)));

  const specDinding: SpecDinding = input.specDinding in HARGA_DINDING ? input.specDinding : "bata_merah";
  const specLantai: SpecLantai = input.specLantai in HARGA_LANTAI ? input.specLantai : "keramik";
  const specCat: SpecCat = input.specCat in HARGA_CAT ? input.specCat : "cat_standar";

  const luasDinding = round2(2 * (panjang + lebar) * tinggi);
  const luasLantai = round2(panjang * lebar);

  // Koefisien kebutuhan material
  const kebutuhanSemenZak = Math.ceil(luasDinding * 0.22 + luasLantai * 0.18);
  const kebutuhanPasirM3 = Math.round((luasDinding * 0.045 + luasLantai * 0.04) * 10) / 10;

  const biayaSemen = kebutuhanSemenZak * HARGA_SEMEN_ZAK;
  const biayaPasir = Math.round(kebutuhanPasirM3 * HARGA_PASIR_M3);
  const biayaDinding = Math.round(luasDinding * HARGA_DINDING[specDinding]);
  const biayaLantai = Math.round(luasLantai * HARGA_LANTAI[specLantai]);
  const biayaCat = Math.round(luasDinding * HARGA_CAT[specCat]);

  const totalMaterial = biayaSemen + biayaPasir + biayaDinding + biayaLantai + biayaCat;
  const totalUpah = Math.round(totalMaterial * rasioUpah);
  const totalRAB = totalMaterial + totalUpah;

  const overBudget = totalRAB > batasAnggaran;
  const overBudgetBy = Math.max(0, totalRAB - batasAnggaran);
  const luasTotal = luasDinding + luasLantai;

  const breakdown: RabBreakdownItem[] = [
    {
      key: "semen",
      label: "Semen",
      volume: kebutuhanSemenZak,
      satuan: "zak",
      hargaSatuan: HARGA_SEMEN_ZAK,
      subtotal: biayaSemen,
    },
    {
      key: "pasir",
      label: "Pasir Pasang",
      volume: kebutuhanPasirM3,
      satuan: "m³",
      hargaSatuan: HARGA_PASIR_M3,
      subtotal: biayaPasir,
    },
    {
      key: "dinding",
      label: `Dinding ${SPEC_DINDING_LABEL[specDinding]}`,
      volume: luasDinding,
      satuan: "m²",
      hargaSatuan: HARGA_DINDING[specDinding],
      subtotal: biayaDinding,
    },
    {
      key: "lantai",
      label: `Lantai ${SPEC_LANTAI_LABEL[specLantai]}`,
      volume: luasLantai,
      satuan: "m²",
      hargaSatuan: HARGA_LANTAI[specLantai],
      subtotal: biayaLantai,
    },
    {
      key: "cat",
      label: `Cat ${SPEC_CAT_LABEL[specCat]}`,
      volume: luasDinding,
      satuan: "m²",
      hargaSatuan: HARGA_CAT[specCat],
      subtotal: biayaCat,
    },
    {
      key: "upah",
      label: "Upah Tukang",
      volume: rasioUpah,
      satuan: "rasio",
      hargaSatuan: totalUpah,
      subtotal: totalUpah,
    },
  ];

  const saranHemat: string[] = [];
  if (overBudget) {
    if (specLantai === "granit") {
      saranHemat.push(
        `Ganti granit ke keramik: hemat Rp ${formatRupiah(luasLantai * (HARGA_LANTAI.granit - HARGA_LANTAI.keramik))}.`,
      );
    }
    if (specDinding === "hebel") {
      saranHemat.push(
        `Ganti hebel ke bata merah: hemat Rp ${formatRupiah(luasDinding * (HARGA_DINDING.hebel - HARGA_DINDING.bata_merah))}.`,
      );
    }
    if (specCat === "cat_premium") {
      saranHemat.push(
        `Turun ke cat standar: hemat Rp ${formatRupiah(luasDinding * (HARGA_CAT.cat_premium - HARGA_CAT.cat_standar))}.`,
      );
    }
    saranHemat.push(
      `Negosiasi rasio upah dari ${Math.round(rasioUpah * 100)}% ke 30%: hemat Rp ${formatRupiah(
        Math.max(0, totalUpah - Math.round(totalMaterial * 0.3)),
      )}.`,
    );
    saranHemat.push(
      `Kurangi tinggi dinding 0,2 m atau luas lantai bila memungkinkan, lalu hitung ulang RAB.`,
    );
    if (saranHemat.length === 0) {
      saranHemat.push("Naikkan batas anggaran atau kurangi volume pekerjaan.");
    }
  }

  return {
    luasDinding,
    luasLantai,
    kebutuhanSemenZak,
    kebutuhanPasirM3,
    biayaSemen,
    biayaPasir,
    biayaDinding,
    biayaLantai,
    biayaCat,
    totalMaterial,
    totalUpah,
    totalRAB,
    batasAnggaran,
    sisaAnggaran: batasAnggaran - totalRAB,
    overBudget,
    overBudgetBy,
    biayaPerM2: luasTotal > 0 ? Math.round(totalRAB / luasTotal) : 0,
    breakdown,
    saranHemat,
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function formatRupiah(value: number): string {
  const n = Math.round(safeNumber(value));
  return "Rp " + n.toLocaleString("id-ID");
}

export function formatNumber(value: number, digits = 1): string {
  return safeNumber(value).toLocaleString("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}
