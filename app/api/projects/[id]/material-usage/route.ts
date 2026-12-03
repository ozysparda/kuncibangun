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
  canInputMaterialUsage,
} from "@/lib/authz";
import { catatAudit } from "@/lib/audit";
import { plannedMaterials, buildUsageRows, summarizeUsage } from "@/lib/material-usage";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const { id } = await params;

    const project = await prisma.project.findUnique({ where: { id }, include: { materialUsages: true } });
    if (!project) return notFound("Proyek tidak ditemukan.");
    if (!canWorkOnProject(user, project)) return forbidden();

    const planned = plannedMaterials(project);
    const usage = project.materialUsages.map((u) => ({
      nama: u.nama,
      satuan: u.satuan,
      rencana: u.rencana,
      digunakan: u.digunakan,
      catatan: u.catatan,
      dicatatOleh: u.dicatatOleh,
    }));
    const rows = buildUsageRows(planned, usage);
    return NextResponse.json({
      planned,
      usage: project.materialUsages,
      rows,
      totals: summarizeUsage(rows),
      canInput: canInputMaterialUsage(user, project),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const { id } = await params;

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return notFound("Proyek tidak ditemukan.");
    if (!canInputMaterialUsage(user, project)) {
      return forbidden("Hanya pengawas/admin/pemilik/mandor yang dapat mencatat penghabisan material.");
    }

    const body = await request.json();
    const nama = String(body.nama ?? "").trim().slice(0, 120);
    if (!nama) return badRequest("Nama material wajib diisi.");
    const satuan = String(body.satuan ?? "").trim().slice(0, 30) || "unit";
    const digunakan = Math.max(0, Number(body.digunakan) || 0);
    const rencana = body.rencana === undefined ? undefined : Math.max(0, Number(body.rencana) || 0);
    const catatan = body.catatan === undefined ? undefined : String(body.catatan ?? "").trim().slice(0, 500) || null;

    // rencana default: ambil dari material rencana proyek bila tidak dikirim.
    let rencanaValue = rencana ?? 0;
    if (rencana === undefined) {
      const planned = plannedMaterials(project);
      const match = planned.find((p) => p.nama.trim().toLowerCase() === nama.toLowerCase());
      rencanaValue = match?.rencana ?? 0;
    }

    const record = await prisma.materialUsage.upsert({
      where: { projectId_nama: { projectId: id, nama } },
      update: {
        digunakan,
        satuan,
        ...(rencana !== undefined ? { rencana: rencanaValue } : {}),
        ...(catatan !== undefined ? { catatan } : {}),
        dicatatOleh: user.name ?? user.email ?? "pengawas",
      },
      create: {
        projectId: id,
        nama,
        satuan,
        rencana: rencanaValue,
        digunakan,
        catatan: catatan ?? null,
        dicatatOleh: user.name ?? user.email ?? "pengawas",
      },
    });

    await catatAudit(
      id,
      "Penghabisan",
      "amber",
      `${user.name ?? "Pengawas"} mencatat ${nama}: ${digunakan} ${satuan} terpakai (rencana ${rencanaValue}).`,
    );

    const all = await prisma.materialUsage.findMany({ where: { projectId: id } });
    const planned = plannedMaterials(project);
    const rows = buildUsageRows(
      planned,
      all.map((u) => ({ nama: u.nama, satuan: u.satuan, rencana: u.rencana, digunakan: u.digunakan, catatan: u.catatan, dicatatOleh: u.dicatatOleh })),
    );
    return NextResponse.json({ record, rows, totals: summarizeUsage(rows) });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const { id } = await params;
    const nama = new URL(request.url).searchParams.get("nama") ?? "";

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return notFound("Proyek tidak ditemukan.");
    if (!canInputMaterialUsage(user, project)) return forbidden();

    if (!nama) return badRequest("nama wajib.");
    await prisma.materialUsage.deleteMany({ where: { projectId: id, nama } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
