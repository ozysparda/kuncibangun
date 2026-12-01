import type { AuditTone } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function catatAudit(
  projectId: string,
  badge: string,
  tone: AuditTone,
  description: string,
) {
  return prisma.auditLog.create({
    data: { projectId, badge, tone, description },
  });
}
