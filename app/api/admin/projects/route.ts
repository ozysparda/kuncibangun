import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, unauthorized, forbidden, serverError } from "@/lib/authz";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    if (user.role !== "ADMIN") return forbidden("Khusus admin.");

    const projects = await prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        pemilik: { select: { id: true, name: true, email: true } },
        tukang: { select: { id: true, name: true } },
        milestones: { orderBy: { urutan: "asc" } },
        _count: { select: { auditLogs: true } },
      },
    });

    return NextResponse.json(projects);
  } catch (error) {
    return serverError(error);
  }
}
