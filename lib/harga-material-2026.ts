// Harga material acuan 2026 — SK Gubernur NTB
// Sumber: Keputusan Gubernur Nusa Tenggara Barat Nomor 100.3.3.1-324 Tahun 2025
// tentang Standar Harga Satuan Pemerintah Provinsi NTB Tahun Anggaran 2026.
// Harga di bawah adalah harga satuan material (belum termasuk upah/ongkos kirim),
// memakai varian Pulau Lombok/Mataram bila tersedia.

export const SUMBER_HARGA_2026 = {
  judul: "Keputusan Gubernur NTB Nomor 100.3.3.1-324 Tahun 2025",
  tentang: "Standar Harga Satuan Pemerintah Provinsi Nusa Tenggara Barat Tahun Anggaran 2026",
  wilayah: "Pulau Lombok / Mataram",
  tahun: "2026",
} as const;

export const HARGA_2026 = {
  semenZak: 87_400,
  semenMortarZak: 113_500,
  pasirPasangM3: 213_000,
  pasirBetonM3: 240_300,
  pasirUrugM3: 191_200,
  bataMerahBuah: 1_400,
  batakoBuah: 4_600,
  keramikPolosM2: 85_200,
  keramikMotifM2: 124_500,
  keramik30M2: 65_600,
  keramik40M2: 92_900,
  granitIndogressM2: 199_500,
  granitGranitoM2: 300_400,
  keramikDindingM2: 171_900,
  catInteriorKg: 46_300,
  catEksteriorKg: 132_200,
  catMenengahKg: 78_200,
  catTinggiKaleng: 132_200,
  catWaterproofKg: 108_200,
  plamirKg: 43_300,
  silerKg: 90_200,
  natKg: 20_800,
  pakuKg: 25_200,
  kawatKg: 31_200,
  besiPolosKg: 21_900,
  besiUlirKg: 24_100,
  gypsumLembar: 90_200,
} as const;

export type MaterialCategory =
  | "Semen & Pasir"
  | "Dinding"
  | "Lantai"
  | "Cat & Finishing"
  | "Besi & Struktur"
  | "Atap"
  | "Plafon & Kayu"
  | "Sanitair & Lainnya";

export type MaterialPrice = {
  nama: string;
  satuan: string;
  harga: number;
  kategori: MaterialCategory;
  catatan?: string;
};

export const KATEGORI_MATERIAL: MaterialCategory[] = [
  "Semen & Pasir",
  "Dinding",
  "Lantai",
  "Cat & Finishing",
  "Besi & Struktur",
  "Atap",
  "Plafon & Kayu",
  "Sanitair & Lainnya",
];

export const HARGA_MATERIAL_2026: MaterialPrice[] = [
  // Semen & pasir
  { nama: "Semen PC", satuan: "zak", harga: HARGA_2026.semenZak, kategori: "Semen & Pasir", catatan: "P. Lombok · 50 kg" },
  { nama: "Semen Mortar", satuan: "zak", harga: HARGA_2026.semenMortarZak, kategori: "Semen & Pasir" },
  { nama: "Pasir Pasang", satuan: "m³", harga: HARGA_2026.pasirPasangM3, kategori: "Semen & Pasir", catatan: "P. Lombok" },
  { nama: "Pasir Beton", satuan: "m³", harga: HARGA_2026.pasirBetonM3, kategori: "Semen & Pasir", catatan: "P. Lombok" },
  { nama: "Pasir Urug", satuan: "m³", harga: HARGA_2026.pasirUrugM3, kategori: "Semen & Pasir", catatan: "P. Lombok" },
  { nama: "Batu Kali Alam", satuan: "m³", harga: 256_700, kategori: "Semen & Pasir", catatan: "P. Lombok" },
  { nama: "Batu Pecah 2–3 cm", satuan: "m³", harga: 442_400, kategori: "Semen & Pasir", catatan: "P. Lombok" },

  // Dinding
  { nama: "Bata Merah Klas 1", satuan: "buah", harga: HARGA_2026.bataMerahBuah, kategori: "Dinding", catatan: "P. Lombok" },
  { nama: "Batako", satuan: "buah", harga: HARGA_2026.batakoBuah, kategori: "Dinding" },
  { nama: "Keramik Dinding 30×60", satuan: "m²", harga: HARGA_2026.keramikDindingM2, kategori: "Dinding" },
  { nama: "Rooster 20×20 (PC)", satuan: "buah", harga: 16_300, kategori: "Dinding" },
  { nama: "Lubang Angin 20×20", satuan: "buah", harga: 57_500, kategori: "Dinding" },

  // Lantai
  { nama: "Ubin Keramik 30×30", satuan: "m²", harga: HARGA_2026.keramik30M2, kategori: "Lantai", catatan: "P. Lombok" },
  { nama: "Ubin Keramik 40×40", satuan: "m²", harga: HARGA_2026.keramik40M2, kategori: "Lantai", catatan: "P. Lombok" },
  { nama: "Keramik Kw I Polos", satuan: "m²", harga: HARGA_2026.keramikPolosM2, kategori: "Lantai", catatan: "P. Lombok" },
  { nama: "Keramik Kw I Motif", satuan: "m²", harga: HARGA_2026.keramikMotifM2, kategori: "Lantai", catatan: "P. Lombok" },
  { nama: "Keramik Kw II Polos", satuan: "m²", harga: 76_500, kategori: "Lantai", catatan: "P. Lombok" },
  { nama: "Ubin Granit 60×60 Indogress", satuan: "m²", harga: HARGA_2026.granitIndogressM2, kategori: "Lantai" },
  { nama: "Ubin Granit 60×60 Granito", satuan: "m²", harga: HARGA_2026.granitGranitoM2, kategori: "Lantai" },
  { nama: "Stepnosing Keramik 8×30", satuan: "buah", harga: 16_900, kategori: "Lantai" },
  { nama: "Semen Warna / Nat", satuan: "kg", harga: HARGA_2026.natKg, kategori: "Lantai", catatan: "P. Lombok" },
  { nama: "Plint Keramik Artistik 10/10", satuan: "m²", harga: 363_700, kategori: "Lantai", catatan: "P. Lombok" },

  // Cat & finishing
  { nama: "Cat Tembok Interior", satuan: "kg", harga: HARGA_2026.catInteriorKg, kategori: "Cat & Finishing" },
  { nama: "Cat Tembok Eksterior", satuan: "kg", harga: HARGA_2026.catEksteriorKg, kategori: "Cat & Finishing" },
  { nama: "Cat Tembok Mutu Menengah", satuan: "kg", harga: HARGA_2026.catMenengahKg, kategori: "Cat & Finishing", catatan: "P. Lombok" },
  { nama: "Cat Tembok Mutu Tinggi", satuan: "kaleng", harga: HARGA_2026.catTinggiKaleng, kategori: "Cat & Finishing", catatan: "P. Lombok" },
  { nama: "Cat Waterproof", satuan: "kg", harga: HARGA_2026.catWaterproofKg, kategori: "Cat & Finishing" },
  { nama: "Cat Kayu Mutu Menengah", satuan: "kg", harga: 70_600, kategori: "Cat & Finishing", catatan: "P. Lombok" },
  { nama: "Cat Besi", satuan: "kg", harga: 45_400, kategori: "Cat & Finishing", catatan: "P. Lombok" },
  { nama: "Plamir Tembok", satuan: "kg", harga: HARGA_2026.plamirKg, kategori: "Cat & Finishing" },
  { nama: "Siler / Cat Dasar Tembok", satuan: "kg", harga: HARGA_2026.silerKg, kategori: "Cat & Finishing" },
  { nama: "Vernis", satuan: "liter", harga: 74_600, kategori: "Cat & Finishing" },
  { nama: "Teak Oil", satuan: "liter", harga: 66_200, kategori: "Cat & Finishing" },
  { nama: "Roll Cat", satuan: "buah", harga: 17_000, kategori: "Cat & Finishing", catatan: "P. Lombok" },

  // Besi & struktur
  { nama: "Besi Beton Polos", satuan: "kg", harga: HARGA_2026.besiPolosKg, kategori: "Besi & Struktur", catatan: "P. Lombok" },
  { nama: "Besi Beton Ulir", satuan: "kg", harga: HARGA_2026.besiUlirKg, kategori: "Besi & Struktur", catatan: "P. Lombok" },
  { nama: "Kawat Ikat Beton / Bendrat", satuan: "kg", harga: HARGA_2026.kawatKg, kategori: "Besi & Struktur" },
  { nama: "Wiremesh M6 (2,1×5,4 m)", satuan: "lembar", harga: 564_700, kategori: "Besi & Struktur" },
  { nama: "Wiremesh M8 (2,1×5,4 m)", satuan: "lembar", harga: 1_023_500, kategori: "Besi & Struktur" },
  { nama: "Besi Hollow 20×40×0,4", satuan: "batang", harga: 33_100, kategori: "Besi & Struktur" },
  { nama: "Besi Hollow 40×40×0,4", satuan: "batang", harga: 39_800, kategori: "Besi & Struktur" },
  { nama: "Besi Profil Siku ST 37", satuan: "kg", harga: 29_600, kategori: "Besi & Struktur", catatan: "P. Lombok" },
  { nama: "Besi Canal C", satuan: "kg", harga: 29_600, kategori: "Besi & Struktur", catatan: "P. Lombok" },
  { nama: "Beton Ready Mix K-225", satuan: "m³", harga: 1_239_700, kategori: "Besi & Struktur" },
  { nama: "Beton Ready Mix K-250", satuan: "m³", harga: 1_261_400, kategori: "Besi & Struktur" },

  // Atap
  { nama: "Atap Spandek Pasir 0,35 mm", satuan: "m", harga: 98_300, kategori: "Atap" },
  { nama: "Atap Spandek Zincalume 0,35 mm", satuan: "m", harga: 76_500, kategori: "Atap" },
  { nama: "Atap Galvalume Berpasir 0,3 mm", satuan: "m²", harga: 121_300, kategori: "Atap" },
  { nama: "Genteng Keramik", satuan: "buah", harga: 27_400, kategori: "Atap", catatan: "P. Lombok" },
  { nama: "Genteng Beton Natural", satuan: "buah", harga: 9_400, kategori: "Atap" },
  { nama: "Genteng Tanah Liat Lokal Plentong", satuan: "buah", harga: 2_800, kategori: "Atap" },
  { nama: "Bubungan Genteng Beton", satuan: "buah", harga: 8_800, kategori: "Atap", catatan: "P. Lombok" },
  { nama: "Nok Galvalume Berpasir", satuan: "m", harga: 102_700, kategori: "Atap" },
  { nama: "Rangka Atap Baja Ringan", satuan: "m²", harga: 218_400, kategori: "Atap", catatan: "hitungan miring" },
  { nama: "Rangka Baja Ringan C75.70 (6 m)", satuan: "batang", harga: 92_600, kategori: "Atap" },

  // Plafon & kayu
  { nama: "Gypsum Board", satuan: "lembar", harga: HARGA_2026.gypsumLembar, kategori: "Plafon & Kayu" },
  { nama: "Kalsi Board", satuan: "lembar", harga: 90_200, kategori: "Plafon & Kayu" },
  { nama: "Plafon Gipsum Rangka Metal", satuan: "m²", harga: 147_500, kategori: "Plafon & Kayu", catatan: "tanpa les" },
  { nama: "Plafon Fiber Cement Rangka Metal", satuan: "m²", harga: 158_400, kategori: "Plafon & Kayu" },
  { nama: "Plafond PVC Shunda", satuan: "m²", harga: 336_400, kategori: "Plafon & Kayu" },
  { nama: "Lis Gipsum 7 cm", satuan: "m", harga: 24_100, kategori: "Plafon & Kayu" },
  { nama: "List Plafond Gypsum Besar", satuan: "m", harga: 35_600, kategori: "Plafon & Kayu" },
  { nama: "Triplek Kayu 3 mm", satuan: "lembar", harga: 67_600, kategori: "Plafon & Kayu" },
  { nama: "Papan Kayu Bekisting", satuan: "m³", harga: 4_914_000, kategori: "Plafon & Kayu", catatan: "P. Lombok" },

  // Sanitair & lainnya
  { nama: "Kloset Jongkok", satuan: "buah", harga: 214_900, kategori: "Sanitair & Lainnya" },
  { nama: "Kloset Duduk Keramik", satuan: "buah", harga: 3_569_800, kategori: "Sanitair & Lainnya", catatan: "P. Lombok" },
  { nama: "Wastafel INA", satuan: "buah", harga: 463_800, kategori: "Sanitair & Lainnya" },
  { nama: "Wastafel Set", satuan: "set", harga: 2_411_000, kategori: "Sanitair & Lainnya" },
  { nama: "Floor Drain", satuan: "buah", harga: 72_100, kategori: "Sanitair & Lainnya" },
  { nama: "Handle Pintu Kecil", satuan: "buah", harga: 116_600, kategori: "Sanitair & Lainnya" },
  { nama: "Kunci Tanam Biasa", satuan: "set", harga: 109_200, kategori: "Sanitair & Lainnya" },
  { nama: "Kaca Polos 5 mm", satuan: "m²", harga: 169_400, kategori: "Sanitair & Lainnya", catatan: "P. Lombok" },
  { nama: "Kusen Alumunium 4\" Silver 0,40 mm", satuan: "m", harga: 141_800, kategori: "Sanitair & Lainnya" },
  { nama: "Jendela Nako (rangka + kaca 5 mm)", satuan: "m²", harga: 322_200, kategori: "Sanitair & Lainnya", catatan: "P. Lombok" },
];
