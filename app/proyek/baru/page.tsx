import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppShell } from "@/components/app-shell";
import { NewProjectForm } from "@/components/new-project-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Proyek Baru" };

export default async function NewProjectPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/masuk");
  if (session.user.role === "ADMIN") redirect("/admin");
  if (session.user.role === "TUKANG") redirect("/dashboard");

  return (
    <AppShell user={session.user}>
      <div className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">Proyek baru</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Hitung RAB swakelola</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
          Isi dimensi dan spesifikasi. RAB dihitung otomatis di browser dan dihitung ulang di server saat disimpan.
        </p>
      </div>
      <NewProjectForm pemilikName={session.user.name ?? "Pemilik"} />
    </AppShell>
  );
}
