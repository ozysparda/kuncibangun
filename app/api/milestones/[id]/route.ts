import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getSessionUser,
  unauthorized,
  forbidden,
  notFound,
  badRequest,
  serverError,
  canWorkOnProject,
  canManageProject,
} from "@/lib/authz";
import { getChecklist } from "@/lib/constants";
import { rupiah, formatWITA } from "@/lib/format";
import { catatAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const { id } = await params;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        project: { include: { tukang: { select: { id: true, name: true } } } },
      },
    });
    if (!milestone) return notFound("Termin tidak ditemukan.");
    if (!canWorkOnProject(user, milestone.project)) return forbidden();

    const body = await request.json().catch(() => ({}));

    if (body.action === "release") {
      if (!canManageProject(user, milestone.project)) {
        return forbidden("Hanya pemilik proyek atau admin yang dapat mencairkan termin.");
      }
      if (!milestone.project.escrowLocked) {
        return NextResponse.json({ error: "Kunci dana escrow terlebih dahulu." }, { status: 409 });
      }
      if (milestone.status === "RELEASED") {
        return NextResponse.json({ error: "Termin ini sudah dicairkan." }, { status: 409 });
      }
      const checklist = getChecklist(milestone.checklist);
      if (!checklist.length || checklist.some((item) => !item.checked)) {
        return NextResponse.json(
          { error: "Semua checklist mutu lapangan harus tercentang sebelum pencairan." },
          { status: 409 },
        );
      }
      const belumCair = await prisma.milestone.count({
        where: {
          projectId: milestone.projectId,
          urutan: { lt: milestone.urutan },
          status: { not: "RELEASED" },
        },
      });
      if (belumCair > 0) {
        return NextResponse.json(
          { error: "Termin sebelumnya belum dicairkan. Cairkan secara berurutan." },
          { status: 409 },
        );
      }

      const releasedAt = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.milestone.update({
          where: { id: milestone.id },
          data: { status: "RELEASED", releasedAt },
        });
        await tx.milestone.updateMany({
          where: {
            projectId: milestone.projectId,
            urutan: milestone.urutan + 1,
            status: "LOCKED",
          },
          data: { status: "READY" },
        });
        await tx.auditLog.create({
          data: {
            projectId: milestone.projectId,
            badge: "Cair",
            tone: "green",
            description: `${milestone.kode} ${milestone.judul.split("—")[0].trim()} dicairkan ${rupiah(milestone.nominal)} ke ${milestone.project.tukang?.name ?? "mandor"} pada ${formatWITA(releasedAt)}.`,
          },
        });
      });

      const updated = await prisma.milestone.findUnique({ where: { id: milestone.id } });
      return NextResponse.json(updated);
    }

    const data: Record<string, any> = {};

    if ("fotoBuktiUrl" in body) {
      const isTukang = milestone.project.tukangId === user.id;
      if (!isTukang && user.role !== "ADMIN") {
        return forbidden("Hanya mandor yang ditugaskan (atau admin) yang dapat mengunggah bukti.");
      }
      const url = String(body.fotoBuktiUrl ?? "").trim();
      if (url && !/^https?:\/\//i.test(url) && !url.startsWith("data:image/")) {
        return badRequest("URL foto harus diawali http(s):// atau berupa data URL.");
      }
      data.fotoBuktiUrl = url || null;
      if (url) {
        await catatAudit(
          milestone.projectId,
          "Bukti",
          "blue",
          `Mandor mengunggah bukti progres untuk ${milestone.kode}.`,
        );
      }
    }

    if ("checklist" in body) {
      if (!canManageProject(user, milestone.project) && user.role !== "ADMIN") {
        return forbidden("Checklist mutu hanya dapat dicentang oleh pemilik proyek.");
      }
      if (!Array.isArray(body.checklist)) return badRequest("Format checklist tidak valid.");
      data.checklist = getChecklist(body.checklist);
    }

    if (Object.keys(data).length === 0) return badRequest("Tidak ada perubahan yang dikirim.");

    const updated = await prisma.milestone.update({ where: { id: milestone.id }, data });
    return NextResponse.json(updated);
  } catch (error) {
    return serverError(error);
  }
}
