import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, unauthorized, serverError } from "@/lib/authz";
import { KATEGORI_TUKANG } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { searchParams } = new URL(request.url);
    const kategori = searchParams.get("kategori") ?? "";
    const sort = searchParams.get("sort") ?? "rating";

    const profiles = await prisma.tukangProfile.findMany({
      where: {
        isVerified: true,
        ...(kategori && (KATEGORI_TUKANG as readonly string[]).includes(kategori)
          ? { kategori }
          : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            bankName: true,
            bankAccount: true,
            projectsAsTukang: {
              select: { id: true, namaProyek: true, escrowLocked: true },
            },
          },
        },
      },
      orderBy:
        sort === "proyek"
          ? [{ proyekSelesai: "desc" }, { rating: "desc" }]
          : sort === "pengalaman"
            ? [{ pengalamanTahun: "desc" }, { rating: "desc" }]
            : [{ rating: "desc" }, { proyekSelesai: "desc" }],
    });

    return NextResponse.json(profiles);
  } catch (error) {
    return serverError(error);
  }
}
