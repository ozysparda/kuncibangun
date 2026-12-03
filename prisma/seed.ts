import { PrismaClient, Role, SpecDinding, SpecLantai, SpecCat } from "@prisma/client";
import bcrypt from "bcryptjs";
import { hitungRAB } from "../lib/rab-calculator";
import { DEMO_PASSWORD, MILESTONE_TEMPLATE } from "../lib/constants";

const prisma = new PrismaClient();

async function main() {
  console.log("Menanam data awal KunciBangun...");

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@kuncibangun.id" },
    update: { name: "Admin KunciBangun", role: Role.ADMIN, passwordHash },
    create: {
      name: "Admin KunciBangun",
      email: "admin@kuncibangun.id",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const pemilik = await prisma.user.upsert({
    where: { email: "pemilik@kuncibangun.id" },
    update: { name: "Rizky Pratama", role: Role.PEMILIK, passwordHash },
    create: {
      name: "Rizky Pratama",
      email: "pemilik@kuncibangun.id",
      passwordHash,
      role: Role.PEMILIK,
      bankName: "Bank NTB Syariah",
      bankAccount: "7201-8899-1023",
    },
  });

  const pengawas = await prisma.user.upsert({
    where: { email: "pengawas@kuncibangun.id" },
    update: { name: "Pak Pengawas", role: Role.PENGAWAS, passwordHash },
    create: {
      name: "Pak Pengawas",
      email: "pengawas@kuncibangun.id",
      passwordHash,
      role: Role.PENGAWAS,
    },
  });
  console.log("Pengawas:", pengawas.email);

  await prisma.user.upsert({
    where: { email: "publik@kuncibangun.id" },
    update: {},
    create: { name: "Publik / Pelanggan", email: "publik@kuncibangun.id", passwordHash, role: Role.PEMILIK },
  });

  const tukangSeeds = [
    {
      name: "Pak Budi Santoso",
      email: "budi@kuncibangun.id",
      kategori: "Pasang Dinding & Plester",
      keahlian: "Pasang bata merah, hebel, plester & acian halus",
      pengalamanTahun: 14,
      rating: 4.9,
      proyekSelesai: 42,
      bankName: "Bank Mandiri",
      bankAccount: "1600-0912-3344",
    },
    {
      name: "Pak Hendra Wijaya",
      email: "hendra@kuncibangun.id",
      kategori: "Keramik & Lantai",
      keahlian: "Keramik 60x60, granit, nat presisi, screed lantai",
      pengalamanTahun: 11,
      rating: 4.8,
      proyekSelesai: 37,
      bankName: "BRI",
      bankAccount: "0081-0199-7722",
    },
    {
      name: "Pak Ahmad Fauzi",
      email: "ahmad@kuncibangun.id",
      kategori: "Renovasi Umum",
      keahlian: "Renovasi rumah, plafon, pengecatan, perbaikan atap",
      pengalamanTahun: 9,
      rating: 4.7,
      proyekSelesai: 29,
      bankName: "Bank NTB Syariah",
      bankAccount: "7201-4411-8877",
    },
  ];

  for (const seed of tukangSeeds) {
    const user = await prisma.user.upsert({
      where: { email: seed.email },
      update: {
        name: seed.name,
        role: Role.TUKANG,
        passwordHash,
        bankName: seed.bankName,
        bankAccount: seed.bankAccount,
      },
      create: {
        name: seed.name,
        email: seed.email,
        passwordHash,
        role: Role.TUKANG,
        bankName: seed.bankName,
        bankAccount: seed.bankAccount,
      },
    });

    await prisma.tukangProfile.upsert({
      where: { userId: user.id },
      update: {
        kategori: seed.kategori,
        keahlian: seed.keahlian,
        lokasi: "Mataram, NTB",
        pengalamanTahun: seed.pengalamanTahun,
        rating: seed.rating,
        proyekSelesai: seed.proyekSelesai,
        isVerified: true,
      },
      create: {
        userId: user.id,
        kategori: seed.kategori,
        keahlian: seed.keahlian,
        lokasi: "Mataram, NTB",
        pengalamanTahun: seed.pengalamanTahun,
        rating: seed.rating,
        proyekSelesai: seed.proyekSelesai,
        isVerified: true,
      },
    });
  }

  const existing = await prisma.project.findFirst({
    where: { pemilikId: pemilik.id, namaProyek: "Renovasi Ruang Tamu - Mataram" },
  });

  if (!existing) {
    const dimensi = {
      panjang: 4.5,
      lebar: 4.0,
      tinggi: 3.5,
      batasAnggaran: 15_000_000,
      specDinding: SpecDinding.bata_merah,
      specLantai: SpecLantai.keramik,
      specCat: SpecCat.cat_standar,
      rasioUpah: 0.35,
    };
    const rab = hitungRAB(dimensi);

    const project = await prisma.project.create({
      data: {
        pemilikId: pemilik.id,
        namaProyek: "Renovasi Ruang Tamu - Mataram",
        ...dimensi,
        totalMaterial: rab.totalMaterial,
        totalUpah: rab.totalUpah,
      },
    });

    await prisma.auditLog.create({
      data: {
        projectId: project.id,
        badge: "Proyek",
        tone: "blue",
        description: `Proyek demo "${project.namaProyek}" dibuat untuk ${pemilik.name}.`,
      },
    });
    console.log(`Proyek demo dibuat: ${project.namaProyek} (RAB Rp ${rab.totalRAB.toLocaleString("id-ID")})`);
  } else {
    const rab = hitungRAB({
      panjang: existing.panjang,
      lebar: existing.lebar,
      tinggi: existing.tinggi,
      batasAnggaran: existing.batasAnggaran,
      specDinding: existing.specDinding,
      specLantai: existing.specLantai,
      specCat: existing.specCat,
      rasioUpah: existing.rasioUpah,
      extraMaterials: existing.extraMaterials,
      materialMode: existing.materialMode === "custom" ? "custom" : "auto",
    });
    if (!existing.rabLocked && !existing.escrowLocked) {
      await prisma.project.update({
        where: { id: existing.id },
        data: { totalMaterial: rab.totalMaterial, totalUpah: rab.totalUpah },
      });
      console.log(
        `Proyek demo diperbarui dengan harga 2026: RAB Rp ${rab.totalRAB.toLocaleString("id-ID")}`,
      );
    } else {
      console.log("Proyek demo sudah ada dan terkunci, total RAB tidak diubah.");
    }
  }

  // Pastikan template milestone tersedia di konstanta; dipakai saat lock RAB.
  console.log(`Template milestone siap: ${MILESTONE_TEMPLATE.length} termin.`);
  console.log(`Admin: ${admin.email} | Pemilik: ${pemilik.email} | Sandi demo: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
