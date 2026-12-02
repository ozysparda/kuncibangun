import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getSessionUser,
  unauthorized,
  forbidden,
  notFound,
  serverError,
  canManageProject,
} from "@/lib/authz";
import { hitungRAB, sanitizeExtraMaterials } from "@/lib/rab-calculator";
import { MILESTONE_TEMPLATE } from "@/lib/constants";
import { catatAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { milestones: true },
    });
    if (!project) return notFound("Proyek tidak ditemukan.");
    if (!canManageProject(user, project)) {
      return forbidden("Hanya pemilik proyek atau admin yang dapat mengunci RAB.");
    }
    if (project.rabLocked) {
      return NextResponse.json({ error: "RAB proyek ini sudah dikunci." }, { status: 409 });
    }

    const rab = hitungRAB({
      panjang: project.panjang,
      lebar: project.lebar,
      tinggi: project.tinggi,
      batasAnggaran: project.batasAnggaran,
      rasioUpah: project.rasioUpah,
      specDinding: project.specDinding,
      specLantai: project.specLantai,
      specCat: project.specCat,
      extraMaterials: sanitizeExtraMaterials(project.extraMaterials),
      materialMode: project.materialMode === "custom" ? "custom" : "auto",
    });

    const milestones = MILESTONE_TEMPLATE.map((tpl) => ({
      projectId: project.id,
      urutan: tpl.urutan,
      kode: tpl.kode,
      judul: tpl.judul,
      bobot: tpl.bobot,
      nominal: Math.round(rab.totalUpah * tpl.bobot),
      checklist: tpl.checklist.map((item) => ({ ...item })),
    }));

    await prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id: project.id },
        data: {
          totalMaterial: rab.totalMaterial,
          totalUpah: rab.totalUpah,
          rabLocked: true,
        },
      });
      await tx.milestone.deleteMany({ where: { projectId: project.id } });
      await tx.milestone.createMany({ data: milestones });
      await tx.auditLog.create({
        data: {
          projectId: project.id,
          badge: "RAB",
          tone: "blue",
          description: `RAB dikunci: total material Rp ${rab.totalMaterial.toLocaleString("id-ID")}, upah Rp ${rab.totalUpah.toLocaleString("id-ID")}, total Rp ${rab.totalRAB.toLocaleString("id-ID")}.`,
        },
      });
    });

    const updated = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        pemilik: { select: { id: true, name: true, email: true } },
        tukang: { select: { id: true, name: true, email: true } },
        milestones: { orderBy: { urutan: "asc" } },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 60 },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return serverError(error);
  }
}
