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
  parseNumber,
} from "@/lib/authz";
import { hitungRAB, sanitizeExtraMaterials, type SpecCat, type SpecDinding, type SpecLantai } from "@/lib/rab-calculator";
import { catatAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        pemilik: { select: { id: true, name: true, email: true, bankName: true, bankAccount: true } },
        tukang: {
          select: {
            id: true,
            name: true,
            email: true,
            bankName: true,
            bankAccount: true,
            tukangProfile: true,
          },
        },
        milestones: { orderBy: { urutan: "asc" } },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 60 },
      },
    });

    if (!project) return notFound("Proyek tidak ditemukan.");
    if (!canWorkOnProject(user, project)) return forbidden();

    return NextResponse.json(project);
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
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
      return forbidden("Hanya pemilik proyek atau admin yang dapat mengubah RAB.");
    }

    const body = await request.json();
    const data: Record<string, any> = {};

    if (typeof body.namaProyek === "string" && body.namaProyek.trim()) {
      data.namaProyek = body.namaProyek.trim().slice(0, 120);
    }

    const isAdmin = user.role === "ADMIN";
    const financialKeys = ["panjang", "lebar", "tinggi", "batasAnggaran", "specDinding", "specLantai", "specCat", "rasioUpah", "extraMaterials", "materialMode"];
    const wantsFinancialChange = financialKeys.some((key) => key in body);

    if (wantsFinancialChange && project.rabLocked && !isAdmin) {
      return NextResponse.json(
        { error: "RAB sudah dikunci. Buka kunci lewat panel admin sebelum mengubah dimensi/material." },
        { status: 409 },
      );
    }

    if (wantsFinancialChange && project.rabLocked && isAdmin) {
      const released = project.milestones.some((m) => m.status === "RELEASED");
      if (released) {
        return NextResponse.json(
          { error: "Tidak bisa mengubah data finansial: sudah ada termin yang dicairkan." },
          { status: 409 },
        );
      }
    }

    const panjang = clamp(parseNumber(body.panjang, project.panjang), 0.5, 100);
    const lebar = clamp(parseNumber(body.lebar, project.lebar), 0.5, 100);
    const tinggi = clamp(parseNumber(body.tinggi, project.tinggi), 0.5, 20);
    const batasAnggaran = Math.max(0, Math.round(parseNumber(body.batasAnggaran, project.batasAnggaran)));
    const rasioUpah = clamp(parseNumber(body.rasioUpah, project.rasioUpah), 0, 0.9);

    const specDinding = (["bata_merah", "hebel"] as const).includes(body.specDinding)
      ? (body.specDinding as SpecDinding)
      : (project.specDinding as SpecDinding);
    const specLantai = (["keramik", "granit"] as const).includes(body.specLantai)
      ? (body.specLantai as SpecLantai)
      : (project.specLantai as SpecLantai);
    const specCat = (["cat_standar", "cat_premium"] as const).includes(body.specCat)
      ? (body.specCat as SpecCat)
      : (project.specCat as SpecCat);

    if ("panjang" in body) data.panjang = panjang;
    if ("lebar" in body) data.lebar = lebar;
    if ("tinggi" in body) data.tinggi = tinggi;
    if ("batasAnggaran" in body) data.batasAnggaran = batasAnggaran;
    if ("rasioUpah" in body) data.rasioUpah = rasioUpah;
    if ("specDinding" in body) data.specDinding = specDinding;
    if ("specLantai" in body) data.specLantai = specLantai;
    if ("specCat" in body) data.specCat = specCat;

    const extraMaterials = sanitizeExtraMaterials(
      "extraMaterials" in body ? body.extraMaterials : (project.extraMaterials as unknown),
    );
    if ("extraMaterials" in body) data.extraMaterials = extraMaterials;

    const materialMode =
      ("materialMode" in body ? body.materialMode : (project.materialMode as unknown)) === "custom"
        ? "custom"
        : "auto";
    if ("materialMode" in body) data.materialMode = materialMode;

    let tukangId = project.tukangId;
    if ("tukangId" in body) {
      if (project.escrowLocked && !isAdmin) {
        return NextResponse.json(
          { error: "Dana escrow sudah dikunci. Mandor tidak dapat diganti." },
          { status: 409 },
        );
      }
      if (project.escrowLocked && isAdmin) {
        const released = project.milestones.some((m) => m.status === "RELEASED");
        if (released) {
          return NextResponse.json(
            { error: "Tidak bisa mengganti mandor: sudah ada termin yang dicairkan." },
            { status: 409 },
          );
        }
      }
      const nextTukangId = body.tukangId ? String(body.tukangId) : null;
      if (nextTukangId) {
        const calon = await prisma.user.findUnique({
          where: { id: nextTukangId },
          include: { tukangProfile: true },
        });
        if (!calon || calon.role !== "TUKANG" || !calon.tukangProfile) {
          return badRequest("Mandor yang dipilih tidak valid.");
        }
        if (nextTukangId !== project.tukangId) {
          await catatAudit(
            project.id,
            "Tukangku",
            "blue",
            `Mandor ${calon.name} dipilih untuk mengerjakan proyek ini.`,
          );
        }
      }
      tukangId = nextTukangId;
      data.tukangId = nextTukangId;
    }

    const rab = hitungRAB({
      panjang,
      lebar,
      tinggi,
      batasAnggaran,
      rasioUpah,
      specDinding,
      specLantai,
      specCat,
      extraMaterials,
      materialMode,
    });
    data.totalMaterial = rab.totalMaterial;
    data.totalUpah = rab.totalUpah;

    if (wantsFinancialChange && project.rabLocked && isAdmin) {
      const updated = await prisma.$transaction(async (tx) => {
        const next = await tx.project.update({
          where: { id },
          data: {
            ...data,
            rabLocked: false,
            escrowLocked: false,
          },
        });
        await tx.milestone.deleteMany({ where: { projectId: id } });
        await tx.auditLog.create({
          data: {
            projectId: id,
            badge: "Admin",
            tone: "amber",
            description: `Admin ${user.name ?? ""} mengubah data finansial saat RAB terkunci. RAB/escrow dibuka dan termin direset untuk dikunci ulang.`.trim(),
          },
        });
        return next;
      });
      return NextResponse.json({ ...updated, rab, tukangId });
    }

    const updated = await prisma.project.update({ where: { id }, data });

    return NextResponse.json({ ...updated, rab, tukangId });
  } catch (error) {
    return serverError(error);
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
