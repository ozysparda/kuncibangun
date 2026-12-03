import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { serverError, badRequest } from "@/lib/authz";
import { catatAudit } from "@/lib/audit";
import { hitungRAB, sanitizeExtraMaterials } from "@/lib/rab-calculator";

export const dynamic = "force-dynamic";

const PUBLIC_OWNER_EMAIL = "publik@kuncibangun.id";

async function getPublicOwnerId() {
  const owner = await prisma.user.upsert({
    where: { email: PUBLIC_OWNER_EMAIL },
    update: {},
    create: {
      name: "Publik / Pelanggan",
      email: PUBLIC_OWNER_EMAIL,
      role: "PEMILIK",
      passwordHash: bcrypt.hashSync(randomBytes(24).toString("hex"), 10),
    },
  });
  return owner.id;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const namaProyek = String(body.namaProyek ?? "").trim();
    if (!namaProyek) return badRequest("Nama proyek wajib diisi.");

    const contactName = String(body.contactName ?? "").trim().slice(0, 120) || null;
    const contactPhone = String(body.contactPhone ?? "").trim().slice(0, 40) || null;

    const panjang = clamp(Number(body.panjang) || 4.5, 0.5, 100);
    const lebar = clamp(Number(body.lebar) || 4, 0.5, 100);
    const tinggi = clamp(Number(body.tinggi) || 3.5, 0.5, 20);
    const batasAnggaran = Math.max(0, Math.round(Number(body.batasAnggaran) || 15_000_000));
    const rasioUpah = clamp(Number(body.rasioUpah) || 0.35, 0, 0.9);
    const materialMode = body.materialMode === "custom" ? "custom" : "auto";

    const extraMaterials = sanitizeExtraMaterials(body.extraMaterials);

    const specDinding = ["bata_merah", "hebel"].includes(body.specDinding) ? body.specDinding : "bata_merah";
    const specLantai = ["keramik", "granit"].includes(body.specLantai) ? body.specLantai : "keramik";
    const specCat = ["cat_standar", "cat_premium"].includes(body.specCat) ? body.specCat : "cat_standar";

    const rab = hitungRAB({
      panjang,
      lebar,
      tinggi,
      batasAnggaran,
      rasioUpah,
      specDinding,
      specLantai,
      specCat,
      materialMode,
      extraMaterials,
    });

    const pemilikId = await getPublicOwnerId();
    const publicToken = randomBytes(9).toString("hex");

    const project = await prisma.project.create({
      data: {
        namaProyek,
        pemilikId,
        panjang,
        lebar,
        tinggi,
        batasAnggaran,
        rasioUpah,
        specDinding,
        specLantai,
        specCat,
        materialMode,
        extraMaterials,
        totalMaterial: rab.totalMaterial,
        totalUpah: rab.totalUpah,
        isPublic: true,
        contactName,
        contactPhone,
        publicToken,
      },
    });

    await catatAudit(
      project.id,
      "Publik",
      "blue",
      `Order publik "${project.namaProyek}" dibuat tanpa akun oleh ${contactName ?? "pelanggan"}${
        contactPhone ? ` (${contactPhone})` : ""
      }. Estimasi RAB Rp ${rab.totalRAB.toLocaleString("id-ID")}.`,
    );

    return NextResponse.json(
      {
        id: project.id,
        publicToken,
        publicUrl: `/proyek/publik/${publicToken}`,
        rab,
      },
      { status: 201 },
    );
  } catch (error) {
    return serverError(error);
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
