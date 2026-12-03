import type { Metadata } from "next";
import { PublicOrderForm } from "@/components/public-order-form";

export const metadata: Metadata = {
  title: "Pesan RAB Publik · KunciBangun",
  description:
    "Buat estimasi RAB renovasi sendiri dari HP. Tidak perlu akun. KunciBangun menghitung material & upah.",
};

export default function PesanPage() {
  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">KunciBangun · Publik</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">Buat RAB sendiri</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <b>Tidak perlu akun.</b> Isi sendiri dari HP kamu, pilih atau tambahkan material, lihat
            estimasi, lalu simpan. Setelah disimpan kamu dapat <b>link publik</b> untuk melihat RAB
            &amp; penghabisan material. Harga acuan <b>SK Gubernur NTB TA 2026</b> (P. Lombok).
          </p>
        </header>
        <PublicOrderForm />
      </div>
    </main>
  );
}
