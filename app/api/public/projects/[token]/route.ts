import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serverError, notFound } from "@/lib/authz";
import { hitungRAB } from "@/lib/rab-calculator";
import { plannedMaterials, buildUsageRows, summarizeUsage } from "@/lib/material-usage";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { token } = await params;
    const project = await prisma.project.findUnique({
      where: { publicToken: token },
      include: { materialUsages: true, milestones: { orderBy: { urutan: "asc" } } },
    });
    if (!project || !project.isPublic) return notFound("Proyek publik tidak ditemukan.");

    const rab = hitungRAB(project);
    const planned = plannedMaterials(project);
    const rows = buildUsageRows(
      planned,
      project.materialUsages.map((u) => ({
        nama: u.nama,
        satuan: u.satuan,
        rencana: u.rencana,
        digunakan: u.digunakan,
        catatan: u.catatan,
        dicatatOleh: u.dicatatOleh,
      })),
    );

    // tidak bocorkan id internal pemilik / data sensitif
    return NextResponse.json({
      id: project.id,
      namaProyek: project.namaProyek,
      contactName: project.contactName,
      contactPhone: project.contactPhone,
      panjang: project.panjang,
      lebar: project.lebar,
      tinggi: project.tinggi,
      batasAnggaran: project.batasAnggaran,
      rasioUpah: project.rasioUpah,
      materialMode: project.materialMode === "custom" ? "custom" : "auto",
      extraMaterials: Array.isArray(project.extraMaterials) ? project.extraMaterials : [],
      totalMaterial: project.totalMaterial,
      totalUpah: project.totalUpah,
      rabLocked: project.rabLocked,
      escrowLocked: project.escrowLocked,
      createdAt: project.createdAt,
      rab,
      materialUsage: { rows, totals: summarizeUsage(rows) },
      milestones: project.milestones.map((m) => ({
        urutan: m.urutan,
        kode: m.kode,
        judul: m.judul,
        bobot: m.bobot,
        nominal: m.nominal,
        status: m.status,
      })),
    });
  } catch (error) {
    return serverError(error);
  }
}
