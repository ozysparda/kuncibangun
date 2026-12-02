import type { ChecklistItem } from "@/lib/constants";

export type MilestoneClient = {
  id: string;
  projectId: string;
  urutan: number;
  kode: string;
  judul: string;
  bobot: number;
  nominal: number;
  checklist: ChecklistItem[];
  fotoBuktiUrl: string | null;
  status: "LOCKED" | "READY" | "RELEASED";
  releasedAt: string | Date | null;
};

export type AuditClient = {
  id: string;
  badge: string;
  tone: "blue" | "amber" | "green";
  description: string;
  createdAt: string | Date;
};

export type TukangClient = {
  id: string;
  name: string;
  email: string;
  bankName?: string | null;
  bankAccount?: string | null;
  tukangProfile: {
    id: string;
    kategori: string;
    keahlian: string;
    lokasi: string;
    pengalamanTahun: number;
    rating: number;
    proyekSelesai: number;
    isVerified: boolean;
  } | null;
};

export type ExtraMaterialClient = {
  nama: string;
  satuan: string;
  harga: number;
  jumlah: number;
  kategori?: string;
};

export type ProjectClient = {
  id: string;
  pemilikId: string;
  tukangId: string | null;
  namaProyek: string;
  panjang: number;
  lebar: number;
  tinggi: number;
  batasAnggaran: number;
  specDinding: "bata_merah" | "hebel";
  specLantai: "keramik" | "granit";
  specCat: "cat_standar" | "cat_premium";
  rasioUpah: number;
  /** Material tambahan kustom (item RAB ekstra). */
  extraMaterials: ExtraMaterialClient[];
  /** "auto" = 5 material otomatis ikut; "custom" = kosongkan material otomatis. */
  materialMode: "auto" | "custom";
  totalMaterial: number;
  totalUpah: number;
  rabLocked: boolean;
  escrowLocked: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  pemilik: { id?: string; name: string; email: string };
  tukang: TukangClient | null;
  milestones: MilestoneClient[];
  auditLogs: AuditClient[];
};

export function mapProject(raw: any): ProjectClient {
  return {
    ...raw,
    tukang: raw.tukang ?? null,
    extraMaterials: Array.isArray(raw.extraMaterials) ? raw.extraMaterials : [],
    materialMode: raw.materialMode === "custom" ? "custom" : "auto",
    milestones: (raw.milestones ?? []).map((m: any) => ({
      ...m,
      checklist: Array.isArray(m.checklist) ? m.checklist : [],
    })),
    auditLogs: raw.auditLogs ?? [],
  };
}
