import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSessionUser, unauthorized, forbidden, badRequest, serverError } from "@/lib/authz";
import { KATEGORI_TUKANG } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    if (user.role !== "ADMIN") return forbidden("Khusus admin.");

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const role = searchParams.get("role") ?? "";

    const users = await prisma.user.findMany({
      where: {
        ...(role && Object.values(Role).includes(role as Role) ? { role: role as Role } : {}),
        ...(q
          ? {
              OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }],
            }
          : {}),
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        bankName: true,
        bankAccount: true,
        createdAt: true,
        tukangProfile: true,
        _count: { select: { projectsAsOwner: true, projectsAsTukang: true } },
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    if (user.role !== "ADMIN") return forbidden("Khusus admin.");

    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const role = Object.values(Role).includes(body.role) ? (body.role as Role) : Role.PEMILIK;
    const kategori = String(body.kategori ?? "");
    const keahlian = String(body.keahlian ?? "");
    const lokasi = String(body.lokasi ?? "");

    if (!name || !email) return badRequest("Nama dan email wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest("Format email tidak valid.");
    if (password.length < 6) return badRequest("Kata sandi minimal 6 karakter.");
    if (role === Role.TUKANG && !(KATEGORI_TUKANG as readonly string[]).includes(kategori)) {
      return badRequest("Kategori mandor wajib dipilih.");
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return badRequest("Email sudah dipakai.");

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        bankName: body.bankName ? String(body.bankName) : null,
        bankAccount: body.bankAccount ? String(body.bankAccount) : null,
        ...(role === Role.TUKANG
          ? {
              tukangProfile: {
                create: {
                  kategori,
                  keahlian: keahlian || "Belum diisi",
                  lokasi: lokasi || "Mataram, NTB",
                  pengalamanTahun: Math.max(0, Number(body.pengalamanTahun) || 0),
                  rating: Math.min(5, Math.max(0, Number(body.rating) || 0)),
                  proyekSelesai: Math.max(0, Number(body.proyekSelesai) || 0),
                  isVerified: Boolean(body.isVerified),
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        bankName: true,
        bankAccount: true,
        createdAt: true,
        tukangProfile: true,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
