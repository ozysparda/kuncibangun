import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, unauthorized, serverError, badRequest } from "@/lib/authz";
import { hitungRAB } from "@/lib/rab-calculator";
import { catatAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const where =
      user.role === "ADMIN" || user.role === "PENGAWAS"
        ? {}
        : user.role === "TUKANG"
          ? { tukangId: user.id }
          : { pemilikId: user.id };

    const projects = await prisma.project.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        pemilik: { select: { id: true, name: true, email: true } },
        tukang: { select: { id: true, name: true, email: true } },
        milestones: { orderBy: { urutan: "asc" } },
        _count: { select: { auditLogs: true } },
      },
    });

    return NextResponse.json(projects);
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    if (user.role === "TUKANG") {
      return NextResponse.json({ error: "Mandor tidak dapat membuat proyek." }, { status: 403 });
    }

    const body = await request.json();
    const namaProyek = String(body.namaProyek ?? "").trim();
    if (!namaProyek) return badRequest("Nama proyek wajib diisi.");

    const panjang = Math.min(100, Math.max(0.5, Number(body.panjang) || 4.5));
    const lebar = Math.min(100, Math.max(0.5, Number(body.lebar) || 4));
    const tinggi = Math.min(20, Math.max(0.5, Number(body.tinggi) || 3.5));
    const batasAnggaran = Math.max(0, Math.round(Number(body.batasAnggaran) || 15_000_000));

    const specs = {
      specDinding: ["bata_merah", "hebel"].includes(body.specDinding) ? body.specDinding : "bata_merah",
      specLantai: ["keramik", "granit"].includes(body.specLantai) ? body.specLantai : "keramik",
      specCat: ["cat_standar", "cat_premium"].includes(body.specCat) ? body.specCat : "cat_standar",
    } as const;

    const materialMode = body.materialMode === "custom" ? "custom" : "auto";

    const rab = hitungRAB({
      panjang,
      lebar,
      tinggi,
      batasAnggaran,
      rasioUpah: Number(body.rasioUpah) || 0.35,
      ...specs,
      materialMode,
    });

    const pemilikId = user.role === "PEMILIK" ? user.id : String(body.pemilikId ?? "");
    if (!pemilikId) return badRequest("Pemilik proyek wajib ditentukan oleh admin.");
    const pemilik = await prisma.user.findUnique({ where: { id: pemilikId } });
    if (!pemilik) return badRequest("Pemilik proyek tidak valid.");

    const project = await prisma.project.create({
      data: {
        namaProyek,
        pemilikId,
        panjang,
        lebar,
        tinggi,
        batasAnggaran,
        rasioUpah: Math.min(0.9, Math.max(0, Number(body.rasioUpah) || 0.35)),
        ...specs,
        materialMode,
        totalMaterial: rab.totalMaterial,
        totalUpah: rab.totalUpah,
      },
    });

    await catatAudit(
      project.id,
      "Proyek",
      "blue",
      `Proyek "${project.namaProyek}" dibuat dengan estimasi RAB Rp ${rab.totalRAB.toLocaleString("id-ID")}.`,
    );

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
