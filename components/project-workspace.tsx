"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  HardHat,
  Lock,
  Printer,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { Role } from "@prisma/client";
import type { ProjectClient } from "@/lib/types";
import { mapProject } from "@/lib/types";
import { formatWITA } from "@/lib/format";
import { hitungRAB, formatRupiah } from "@/lib/rab-calculator";
import { Toast, useNotice } from "@/components/ui";
import { RabTab } from "@/components/tabs/rab-tab";
import { TukangTab } from "@/components/tabs/tukang-tab";
import { ProgresTab } from "@/components/tabs/progres-tab";

export type ActionResult = { ok: boolean; error?: string };

type TabKey = "rab" | "tukang" | "progres";

export function ProjectWorkspace({
  initialProject,
  currentUser,
}: {
  initialProject: ProjectClient;
  currentUser: { id: string; name: string | null; role: Role };
}) {
  const [project, setProject] = useState<ProjectClient>(initialProject);
  const [tab, setTab] = useState<TabKey>("rab");
  const { notice, setNotice } = useNotice(5000);

  const projectId = initialProject.id;
  const isAdmin = currentUser.role === "ADMIN";
  const isOwner = project.pemilikId === currentUser.id;
  const isAssignedTukang = project.tukangId === currentUser.id;

  const canManage = isAdmin || isOwner;
  const canVerify = isAdmin || isOwner;
  const canUpload = isAdmin || isAssignedTukang;

  const notify = useCallback(
    (message: string, tone: "success" | "error") => setNotice({ message, tone }),
    [setNotice],
  );

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/projects/${projectId}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setProject(mapProject(data));
    }
  }, [projectId]);

  const saveProject = useCallback(
    async (data: Record<string, unknown>): Promise<ActionResult> => {
      try {
        const res = await fetch(`/api/projects/${projectId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) return { ok: false, error: payload.error ?? "Gagal menyimpan." };
        await refresh();
        return { ok: true };
      } catch {
        return { ok: false, error: "Koneksi bermasalah. Coba lagi." };
      }
    },
    [projectId, refresh],
  );

  const lockRab = useCallback(async (): Promise<ActionResult> => {
    try {
      const res = await fetch(`/api/projects/${projectId}/lock-rab`, { method: "POST" });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: payload.error ?? "Gagal mengunci RAB." };
      setProject(mapProject(payload));
      return { ok: true };
    } catch {
      return { ok: false, error: "Koneksi bermasalah. Coba lagi." };
    }
  }, [projectId]);

  const lockEscrow = useCallback(async (): Promise<ActionResult> => {
    try {
      const res = await fetch(`/api/projects/${projectId}/lock-escrow`, { method: "POST" });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: payload.error ?? "Gagal mengunci escrow." };
      setProject(mapProject(payload));
      return { ok: true };
    } catch {
      return { ok: false, error: "Koneksi bermasalah. Coba lagi." };
    }
  }, [projectId]);

  const updateMilestone = useCallback(
    async (id: string, body: Record<string, unknown>): Promise<ActionResult> => {
      try {
        const res = await fetch(`/api/milestones/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) return { ok: false, error: payload.error ?? "Gagal memperbarui termin." };
        await refresh();
        return { ok: true };
      } catch {
        return { ok: false, error: "Koneksi bermasalah. Coba lagi." };
      }
    },
    [refresh],
  );

  const rab = hitungRAB(project);
  const cair = project.milestones
    .filter((m) => m.status === "RELEASED")
    .reduce((sum, m) => sum + m.nominal, 0);

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; hint?: string }[] = [
    {
      key: "rab",
      label: "RAB & Material",
      icon: <ClipboardList className="h-4 w-4" />,
      hint: project.rabLocked ? "Terkunci" : "Draft",
    },
    {
      key: "tukang",
      label: "Tukangku & Escrow",
      icon: <HardHat className="h-4 w-4" />,
      hint: project.escrowLocked ? "Escrow aktif" : undefined,
    },
    {
      key: "progres",
      label: "Progres & Audit",
      icon: <ShieldCheck className="h-4 w-4" />,
      hint: `${project.milestones.filter((m) => m.status === "RELEASED").length}/3 cair`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={isAdmin ? "/admin" : "/dashboard"}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {isAdmin ? "Panel admin" : "Dashboard"}
          </Link>
          <h1 className="mt-1.5 truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {project.namaProyek}
          </h1>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Pemilik {project.pemilik.name} · Mandor {project.tukang?.name ?? "belum dipilih"} · diperbarui{" "}
            {formatWITA(project.updatedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="badge bg-slate-100 text-slate-600">
            {project.panjang} × {project.lebar} × {project.tinggi} m
          </span>
          <span className={`badge ${project.rabLocked ? "bg-navy-50 text-navy" : "bg-slate-100 text-slate-500"}`}>
            <Lock className="h-3 w-3" /> {project.rabLocked ? "RAB terkunci" : "RAB draft"}
          </span>
          <span
            className={`badge ${project.escrowLocked ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}
          >
            <Wallet className="h-3 w-3" /> {project.escrowLocked ? "Escrow aktif" : "Escrow belum"}
          </span>
          <button
            type="button"
            onClick={() => {
              setTab("progres");
              setTimeout(() => window.print(), 250);
            }}
            className="btn-outline !px-3 !py-2 text-xs"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak PDF
          </button>
        </div>
      </div>

      <div className="print-only mb-4 rounded-xl border border-slate-300 p-4">
        <p className="text-sm font-extrabold">KunciBangun — Kendali RAB & Escrow Upah</p>
        <p className="text-xs">
          {project.namaProyek} · Pemilik {project.pemilik.name} · Mandor {project.tukang?.name ?? "-"}
        </p>
        <p className="money text-xs">
          Total RAB {formatRupiah(rab.totalRAB)} · Batas {formatRupiah(project.batasAnggaran)} · Upah cair{" "}
          {formatRupiah(cair)} · Dicetak {formatWITA(new Date())}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Total RAB", value: formatRupiah(rab.totalRAB), tone: rab.overBudget ? "text-red-600" : "text-slate-900" },
          { label: "Upah escrow", value: formatRupiah(project.totalUpah), tone: "text-amber-700" },
          { label: "Upah cair", value: formatRupiah(cair), tone: "text-green-700" },
        ].map((item) => (
          <div key={item.label} className="card px-3 py-2.5">
            <p className="truncate text-[9px] font-bold uppercase tracking-wide text-slate-400 sm:text-[10px]">
              {item.label}
            </p>
            <p className={`money mt-0.5 truncate text-xs font-extrabold sm:text-sm ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="no-print flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                active ? "bg-navy text-white shadow-sm" : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
              {item.hint ? (
                <span
                  className={`hidden rounded-full px-1.5 py-0.5 text-[9px] sm:inline ${
                    active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {item.hint}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="tab-panel">
        {tab === "rab" ? (
          <RabTab
            project={project}
            canEdit={canManage}
            allowLockedEdit={isAdmin}
            saveProject={saveProject}
            lockRab={lockRab}
            onLocked={() => setTab("tukang")}
            notify={notify}
          />
        ) : null}

        {tab === "tukang" ? (
          <TukangTab
            project={project}
            canManage={canManage}
            isAdmin={isAdmin}
            saveProject={saveProject}
            lockEscrow={lockEscrow}
            onEscrowLocked={() => setTab("progres")}
            notify={notify}
          />
        ) : null}

        {tab === "progres" ? (
          <ProgresTab
            project={project}
            canVerify={canVerify}
            canUpload={canUpload}
            updateMilestone={updateMilestone}
            notify={notify}
          />
        ) : null}
      </div>

      {!canManage ? (
        <p className="no-print flex items-center gap-1.5 text-[11px] text-slate-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Kamu melihat proyek ini sebagai mandor. Checklist dan pencairan hanya dapat dilakukan pemilik/admin.
        </p>
      ) : null}

      {notice ? (
        <div className="no-print fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-sm">
          <Toast message={notice.message} tone={notice.tone} />
        </div>
      ) : null}
    </div>
  );
}
