import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  getSessionUser,
  unauthorized,
  forbidden,
  badRequest,
  notFound,
  serverError,
} from "@/lib/authz";
import { KATEGORI_TUKANG } from "@/lib/constants";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const admin = await getSessionUser();
    if (!admin) return unauthorized();
    if (admin.role !== "ADMIN") return forbidden("Khusus admin.");
    const { id } = await params;

    const target = await prisma.user.findUnique({ where: { id }, include: { tukangProfile: true } });
    if (!target) return notFound("Pengguna tidak ditemukan.");

    const body = await request.json();
    const data: Record<string, any> = {};

    if (typeof body.name === "string") {
      if (!body.name.trim()) return badRequest("Nama tidak boleh kosong.");
      data.name = body.name.trim().slice(0, 80);
    }

    if (typeof body.email === "string") {
      const email = body.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest("Format email tidak valid.");
      if (email !== target.email) {
        const exists = await prisma.user.findUnique({ where: { email } });
        if (exists) return badRequest("Email sudah dipakai pengguna lain.");
      }
      data.email = email;
    }

    let role = target.role;
    if (typeof body.role === "string" && Object.values(Role).includes(body.role as Role)) {
      role = body.role as Role;
      if (target.id === admin.id && role !== Role.ADMIN) {
        return badRequest("Kamu tidak dapat menurunkan role akunmu sendiri.");
      }
      data.role = role;
    }

    if ("bankName" in body) data.bankName = body.bankName ? String(body.bankName).slice(0, 80) : null;
    if ("bankAccount" in body)
      data.bankAccount = body.bankAccount ? String(body.bankAccount).slice(0, 60) : null;

    if (typeof body.password === "string" && body.password.length > 0) {
      if (body.password.length < 6) return badRequest("Kata sandi minimal 6 karakter.");
      data.passwordHash = await bcrypt.hash(body.password, 10);
    }

    const profilePayload: Record<string, any> = {};
    if (role === Role.TUKANG) {
      if (typeof body.kategori === "string" && body.kategori) {
        if (!(KATEGORI_TUKANG as readonly string[]).includes(body.kategori)) {
          return badRequest("Kategori mandor tidak dikenal.");
        }
        profilePayload.kategori = body.kategori;
      }
      if (typeof body.keahlian === "string") profilePayload.keahlian = body.keahlian.slice(0, 400);
      if (typeof body.lokasi === "string") profilePayload.lokasi = body.lokasi.slice(0, 120);
      if ("pengalamanTahun" in body)
        profilePayload.pengalamanTahun = Math.max(0, Number(body.pengalamanTahun) || 0);
      if ("rating" in body) profilePayload.rating = Math.min(5, Math.max(0, Number(body.rating) || 0));
      if ("proyekSelesai" in body)
        profilePayload.proyekSelesai = Math.max(0, Number(body.proyekSelesai) || 0);
      if ("isVerified" in body) profilePayload.isVerified = Boolean(body.isVerified);
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: {
        ...data,
        ...(role === Role.TUKANG
          ? {
              tukangProfile: target.tukangProfile
                ? { update: profilePayload }
                : {
                    create: {
                      kategori:
                        typeof profilePayload.kategori === "string"
                          ? profilePayload.kategori
                          : "Renovasi Umum",
                      keahlian:
                        typeof profilePayload.keahlian === "string"
                          ? profilePayload.keahlian
                          : "Belum diisi",
                      lokasi: typeof profilePayload.lokasi === "string" ? profilePayload.lokasi : "Mataram, NTB",
                      pengalamanTahun: Number(profilePayload.pengalamanTahun) || 0,
                      rating: Number(profilePayload.rating) || 0,
                      proyekSelesai: Number(profilePayload.proyekSelesai) || 0,
                      isVerified: Boolean(profilePayload.isVerified),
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
        _count: { select: { projectsAsOwner: true, projectsAsTukang: true } },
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

    if (id === admin.id) return badRequest("Kamu tidak dapat menghapus akunmu sendiri.");

    const target = await prisma.user.findUnique({
      where: { id },
      include: { _count: { select: { projectsAsOwner: true, projectsAsTukang: true } } },
    });
    if (!target) return notFound("Pengguna tidak ditemukan.");

    if (target._count.projectsAsOwner > 0) {
      return NextResponse.json(
        { error: "Pengguna masih memiliki proyek. Pindahkan atau hapus proyeknya dulu." },
        { status: 409 },
      );
    }
    if (target._count.projectsAsTukang > 0) {
      return NextResponse.json(
        { error: "Pengguna masih ditugaskan pada proyek aktif. Ganti mandornya dulu." },
        { status: 409 },
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
