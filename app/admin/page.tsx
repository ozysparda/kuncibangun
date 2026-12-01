import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { AdminPanel, type AdminProject, type AdminUser } from "@/components/admin-panel";
import { getChecklist } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel Admin" };

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/masuk");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const [users, projects] = await Promise.all([
    prisma.user.findMany({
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
    }),
    prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        pemilik: { select: { id: true, name: true, email: true } },
        tukang: { select: { id: true, name: true } },
        milestones: { orderBy: { urutan: "asc" } },
        _count: { select: { auditLogs: true } },
      },
    }),
  ]);

  const initialUsers: AdminUser[] = users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
  }));

  const initialProjects: AdminProject[] = projects.map((project) => ({
    ...project,
    updatedAt: project.updatedAt.toISOString(),
    milestones: project.milestones.map((milestone) => ({
      id: milestone.id,
      kode: milestone.kode,
      status: milestone.status,
      nominal: milestone.nominal,
      checklist: getChecklist(milestone.checklist),
    })),
  }));

  return (
    <AppShell user={session.user}>
      <AdminPanel initialUsers={initialUsers} initialProjects={initialProjects} />
    </AppShell>
  );
}
