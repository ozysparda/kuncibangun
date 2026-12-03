import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { ProjectWorkspace } from "@/components/project-workspace";
import { getChecklist } from "@/lib/constants";
import type { ProjectClient } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/masuk");

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      pemilik: { select: { id: true, name: true, email: true } },
      tukang: {
        select: {
          id: true,
          name: true,
          email: true,
          bankName: true,
          bankAccount: true,
          tukangProfile: true,
        },
      },
      milestones: { orderBy: { urutan: "asc" } },
      auditLogs: { orderBy: { createdAt: "desc" }, take: 60 },
    },
  });

  if (!project) notFound();

  const user = session.user;
  const bolehLihat =
    user.role === "ADMIN" ||
    user.role === "PENGAWAS" ||
    project.pemilikId === user.id ||
    (!!project.tukangId && project.tukangId === user.id);
  if (!bolehLihat) notFound();

  const initialProject: ProjectClient = {
    ...project,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    extraMaterials: Array.isArray(project.extraMaterials)
      ? (project.extraMaterials as ProjectClient["extraMaterials"])
      : [],
    materialMode: project.materialMode === "custom" ? "custom" : "auto",
    milestones: project.milestones.map((milestone) => ({
      ...milestone,
      checklist: getChecklist(milestone.checklist),
      releasedAt: milestone.releasedAt ? milestone.releasedAt.toISOString() : null,
    })),
    auditLogs: project.auditLogs.map((log) => ({
      ...log,
      createdAt: log.createdAt.toISOString(),
    })),
  };

  return (
    <AppShell user={user}>
      <ProjectWorkspace
        initialProject={initialProject}
        currentUser={{ id: user.id, name: user.name ?? null, role: user.role }}
      />
    </AppShell>
  );
}
