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
import { rupiah } from "@/lib/format";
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
      include: {
        milestones: { orderBy: { urutan: "asc" } },
        tukang: { select: { id: true, name: true, bankName: true, bankAccount: true } },
      },
    });
    if (!project) return notFound("Proyek tidak ditemukan.");
    if (!canManageProject(user, project)) {
      return forbidden("Hanya pemilik proyek atau admin yang dapat mengunci escrow.");
    }
    if (!project.rabLocked) {
      return NextResponse.json({ error: "Kunci RAB terlebih dahulu sebelum mengunci escrow." }, { status: 409 });
    }
    if (!project.tukangId) {
      return NextResponse.json({ error: "Pilih mandor terlebih dahulu." }, { status: 409 });
    }
    if (project.escrowLocked) {
      return NextResponse.json({ error: "Dana escrow proyek ini sudah dikunci." }, { status: 409 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id: project.id },
        data: { escrowLocked: true },
      });
      await tx.milestone.updateMany({
        where: { projectId: project.id, urutan: 1 },
        data: { status: "READY" },
      });
      await tx.auditLog.create({
        data: {
          projectId: project.id,
          badge: "Escrow",
          tone: "amber",
          description: `Dana upah ${rupiah(project.totalUpah)} dikunci di rekening bersama untuk ${project.tukang?.name ?? "mandor"}. Termin 1 siap diverifikasi.`,
        },
      });
    });

    const updated = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        pemilik: { select: { id: true, name: true, email: true } },
        tukang: { select: { id: true, name: true, email: true, bankName: true, bankAccount: true } },
        milestones: { orderBy: { urutan: "asc" } },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 60 },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return serverError(error);
  }
}
