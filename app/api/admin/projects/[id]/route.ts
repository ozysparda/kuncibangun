import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getSessionUser,
  unauthorized,
  forbidden,
  badRequest,
  notFound,
  serverError,
} from "@/lib/authz";
import { hitungRAB, sanitizeExtraMaterials, type SpecCat, type SpecDinding, type SpecLantai } from "@/lib/rab-calculator";
import { catatAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const admin = await getSessionUser();
    if (!admin) return unauthorized();
    if (admin.role !== "ADMIN") return forbidden("Khusus admin.");
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { milestones: { orderBy: { urutan: "asc" } } },
    });
    if (!project) return notFound("Proyek tidak ditemukan.");

    const body = await request.json();
    const data: Record<string, any> = {};
    const changes: string[] = [];

    if (typeof body.namaProyek === "string" && body.namaProyek.trim()) {
      data.namaProyek = body.namaProyek.trim().slice(0, 120);
      changes.push("nama proyek");
    }

    if ("pemilikId" in body && body.pemilikId) {
      const nextPemilikId = String(body.pemilikId);
      if (nextPemilikId !== project.pemilikId) {
        const calon = await prisma.user.findUnique({ where: { id: nextPemilikId } });
        if (!calon || calon.role !== "PEMILIK") {
          return badRequest("Pemilik proyek yang dipilih tidak valid.");
        }
        data.pemilikId = nextPemilikId;
        changes.push(`pemilik → ${calon.name}`);
      }
    }

    let unlockRab = false;
    if ("rabLocked" in body && body.rabLocked === false && project.rabLocked) {
      const released = project.milestones.filter((m) => m.status === "RELEASED").length;
      if (released > 0) {
        return NextResponse.json(
          { error: `Tidak bisa membuka kunci RAB: ${released} termin sudah dicairkan.` },
          { status: 409 },
        );
      }
      unlockRab = true;
      data.rabLocked = false;
      data.escrowLocked = false;
      changes.push("kunci RAB dibuka");
    }

    const financialKeys = ["panjang", "lebar", "tinggi", "batasAnggaran", "specDinding", "specLantai", "specCat", "rasioUpah", "extraMaterials", "materialMode"];
    const wantsFinancial = financialKeys.some((key) => key in body);
    if (wantsFinancial && project.rabLocked && !unlockRab) {
      return NextResponse.json(
        { error: "Buka kunci RAB terlebih dahulu sebelum mengubah dimensi, material, atau mandor." },
        { status: 409 },
      );
    }

    let finalTukangId = project.tukangId;
    if ("tukangId" in body) {
      if (project.escrowLocked && body.escrowLocked !== false) {
        return NextResponse.json(
          { error: "Escrow sudah terkunci. Buka kunci escrow sebelum mengganti mandor." },
          { status: 409 },
        );
      }
      const nextId = body.tukangId ? String(body.tukangId) : null;
      if (nextId) {
        const calon = await prisma.user.findUnique({ where: { id: nextId }, include: { tukangProfile: true } });
        if (!calon || calon.role !== "TUKANG" || !calon.tukangProfile) {
          return badRequest("Mandor yang dipilih tidak valid.");
        }
      }
      finalTukangId = nextId;
      data.tukangId = nextId;
      changes.push(`mandor → ${nextId ? "dipilih" : "dikosongkan"}`);
    }

    if ("escrowLocked" in body) {
      if (body.escrowLocked === false && project.escrowLocked) {
        const released = project.milestones.some((m) => m.status === "RELEASED");
        if (released) {
          return NextResponse.json(
            { error: "Escrow tidak bisa dibuka karena sudah ada termin yang dicairkan." },
            { status: 409 },
          );
        }
        data.escrowLocked = false;
        changes.push("kunci escrow dibuka");
      } else if (body.escrowLocked === true && !project.escrowLocked) {
        if (!project.rabLocked) return badRequest("Kunci RAB terlebih dahulu.");
        if (!finalTukangId) return badRequest("Pilih mandor terlebih dahulu.");
        data.escrowLocked = true;
        changes.push("dana escrow dikunci");
      }
    }

    if ("panjang" in body) {
      data.panjang = clamp(Number(body.panjang) || project.panjang, 0.5, 100);
      changes.push("panjang");
    }
    if ("lebar" in body) {
      data.lebar = clamp(Number(body.lebar) || project.lebar, 0.5, 100);
      changes.push("lebar");
    }
    if ("tinggi" in body) {
      data.tinggi = clamp(Number(body.tinggi) || project.tinggi, 0.5, 20);
      changes.push("tinggi");
    }
    if ("batasAnggaran" in body) {
      data.batasAnggaran = Math.max(0, Math.round(Number(body.batasAnggaran) || 0));
      changes.push("batas anggaran");
    }
    if ("rasioUpah" in body) {
      data.rasioUpah = clamp(Number(body.rasioUpah) || project.rasioUpah, 0, 0.9);
      changes.push("rasio upah");
    }
    if (["bata_merah", "hebel"].includes(body.specDinding)) {
      data.specDinding = body.specDinding as SpecDinding;
      changes.push("spesifikasi dinding");
    }
    if (["keramik", "granit"].includes(body.specLantai)) {
      data.specLantai = body.specLantai as SpecLantai;
      changes.push("spesifikasi lantai");
    }
    if (["cat_standar", "cat_premium"].includes(body.specCat)) {
      data.specCat = body.specCat as SpecCat;
      changes.push("spesifikasi cat");
    }

    const extraMaterials = sanitizeExtraMaterials(
      "extraMaterials" in body ? body.extraMaterials : (project.extraMaterials as unknown),
    );
    if ("extraMaterials" in body) {
      data.extraMaterials = extraMaterials;
      changes.push("material tambahan");
    }

    const materialMode =
      ("materialMode" in body ? body.materialMode : (project.materialMode as unknown)) === "custom"
        ? "custom"
        : "auto";
    if ("materialMode" in body) {
      data.materialMode = materialMode;
      changes.push(materialMode === "custom" ? "material otomatis dikosongkan" : "material otomatis aktif");
    }

    const rab = hitungRAB({
      panjang: Number(data.panjang ?? project.panjang),
      lebar: Number(data.lebar ?? project.lebar),
      tinggi: Number(data.tinggi ?? project.tinggi),
      batasAnggaran: Number(data.batasAnggaran ?? project.batasAnggaran),
      rasioUpah: Number(data.rasioUpah ?? project.rasioUpah),
      specDinding: (data.specDinding as SpecDinding) ?? project.specDinding,
      specLantai: (data.specLantai as SpecLantai) ?? project.specLantai,
      specCat: (data.specCat as SpecCat) ?? project.specCat,
      extraMaterials,
      materialMode,
    });
    data.totalMaterial = rab.totalMaterial;
    data.totalUpah = rab.totalUpah;

    if (Object.keys(data).length === 0) return badRequest("Tidak ada perubahan yang dikirim.");

    await prisma.$transaction(async (tx) => {
      await tx.project.update({ where: { id: project.id }, data });

      if (unlockRab) {
        await tx.milestone.deleteMany({ where: { projectId: project.id } });
      } else if (data.escrowLocked === false && project.escrowLocked) {
        await tx.milestone.updateMany({
          where: { projectId: project.id, status: "READY" },
          data: { status: "LOCKED" },
        });
      } else if (data.escrowLocked === true && !project.escrowLocked) {
        await tx.milestone.updateMany({
          where: { projectId: project.id, urutan: 1 },
          data: { status: "READY" },
        });
      }

      await tx.auditLog.create({
        data: {
          projectId: project.id,
          badge: "Admin",
          tone: "amber",
          description: `Admin ${admin.name ?? ""} memperbarui proyek: ${changes.join(", ") || "data proyek"}.`.trim(),
        },
      });
    });

    const updated = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        pemilik: { select: { id: true, name: true, email: true } },
        tukang: { select: { id: true, name: true } },
        milestones: { orderBy: { urutan: "asc" } },
        _count: { select: { auditLogs: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const admin = await getSessionUser();
    if (!admin) return unauthorized();
    if (admin.role !== "ADMIN") return forbidden("Khusus admin.");
    const { id } = await params;

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return notFound("Proyek tidak ditemukan.");

    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
