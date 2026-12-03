import { NextResponse } from "next/server";
import { auth } from "@/auth";
import type { Role } from "@prisma/client";

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: Role;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };
}

export function unauthorized() {
  return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
}

export function forbidden(message = "Kamu tidak punya akses ke aksi ini.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(message = "Data tidak ditemukan.") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function serverError(error: unknown) {
  console.error(error);
  return NextResponse.json(
    { error: "Terjadi kesalahan server. Coba lagi sebentar." },
    { status: 500 },
  );
}

export function canManageProject(
  user: SessionUser,
  project: { pemilikId: string; tukangId: string | null },
) {
  return user.role === "ADMIN" || project.pemilikId === user.id;
}

export function canWorkOnProject(
  user: SessionUser,
  project: { pemilikId: string; tukangId: string | null },
) {
  return (
    user.role === "ADMIN" ||
    user.role === "PENGAWAS" ||
    project.pemilikId === user.id ||
    (!!project.tukangId && project.tukangId === user.id)
  );
}

/** Boleh mencatat penghabisan material (pengawas/admin/pemilik/mandor). */
export function canInputMaterialUsage(
  user: SessionUser,
  project: { pemilikId: string; tukangId: string | null },
) {
  return canManageProject(user, project) || canWorkOnProject(user, project);
}

export function parseNumber(value: unknown, fallback: number) {
  if (value === "" || value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
