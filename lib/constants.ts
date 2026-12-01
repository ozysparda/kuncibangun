export const KATEGORI_TUKANG = [
  "Pasang Dinding & Plester",
  "Keramik & Lantai",
  "Renovasi Umum",
] as const;

export type KategoriTukang = (typeof KATEGORI_TUKANG)[number];

export const DEMO_PASSWORD = "demo123";

export const DEMO_ACCOUNTS = {
  pemilik: { email: "pemilik@kuncibangun.id", label: "Masuk sebagai Pemilik" },
  tukang: { email: "budi@kuncibangun.id", label: "Masuk sebagai Mandor" },
  admin: { email: "admin@kuncibangun.id", label: "Masuk sebagai Admin" },
} as const;

export const MILESTONE_TEMPLATE = [
  {
    urutan: 1,
    kode: "TERMIN-1",
    judul: "Termin 1 — Persiapan & Struktur (30%)",
    bobot: 0.3,
    checklist: [
      { label: "Material dinding & semen tiba di lokasi", checked: false },
      { label: "Pondasi/struktur diperiksa sesuai gambar", checked: false },
      { label: "Foto progres 0–30% diunggah mandor", checked: false },
    ],
  },
  {
    urutan: 2,
    kode: "TERMIN-2",
    judul: "Termin 2 — Pasang Dinding, Plester & Lantai (40%)",
    bobot: 0.4,
    checklist: [
      { label: "Dinding terpasang lurus dan plester rapi", checked: false },
      { label: "Lantai/keramik terpasang tanpa siar kosong", checked: false },
      { label: "Foto progres 30–70% diunggah mandor", checked: false },
    ],
  },
  {
    urutan: 3,
    kode: "TERMIN-3",
    judul: "Termin 3 — Finishing & Serah Terima (30%)",
    bobot: 0.3,
    checklist: [
      { label: "Pengecatan rata dan finishing rapi", checked: false },
      { label: "Pembersihan akhir lokasi selesai", checked: false },
      { label: "Foto serah terima diunggah mandor", checked: false },
    ],
  },
] as const;

export type ChecklistItem = { label: string; checked: boolean };

export function getChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .map((item) => ({
      label: String(item.label ?? ""),
      checked: Boolean(item.checked),
    }));
}

export function checklistProgress(value: unknown) {
  const list = getChecklist(value);
  const done = list.filter((i) => i.checked).length;
  return { done, total: list.length, percent: list.length ? Math.round((done / list.length) * 100) : 0 };
}

export const SAMPLE_PHOTOS = [
  "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=900&q=70",
];
