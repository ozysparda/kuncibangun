"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ExternalLink,
  HardHat,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { KATEGORI_TUKANG, getChecklist } from "@/lib/constants";
import { formatRupiah, hitungRAB } from "@/lib/rab-calculator";
import { formatWITA, initials } from "@/lib/format";
import type { Role } from "@prisma/client";
import { ConfirmDialog, Modal, Toast, useNotice } from "@/components/ui";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  bankName: string | null;
  bankAccount: string | null;
  createdAt: string;
  tukangProfile: {
    id: string;
    kategori: string;
    keahlian: string;
    lokasi: string;
    pengalamanTahun: number;
    rating: number;
    proyekSelesai: number;
    isVerified: boolean;
  } | null;
  _count: { projectsAsOwner: number; projectsAsTukang: number };
};

export type AdminProject = {
  id: string;
  namaProyek: string;
  panjang: number;
  lebar: number;
  tinggi: number;
  batasAnggaran: number;
  specDinding: "bata_merah" | "hebel";
  specLantai: "keramik" | "granit";
  specCat: "cat_standar" | "cat_premium";
  rasioUpah: number;
  totalMaterial: number;
  totalUpah: number;
  rabLocked: boolean;
  escrowLocked: boolean;
  updatedAt: string;
  pemilik: { id: string; name: string; email: string };
  tukang: { id: string; name: string } | null;
  milestones: {
    id: string;
    kode: string;
    status: "LOCKED" | "READY" | "RELEASED";
    nominal: number;
    checklist: unknown;
  }[];
  _count: { auditLogs: number };
};

export function AdminPanel({
  initialUsers,
  initialProjects,
}: {
  initialUsers: AdminUser[];
  initialProjects: AdminProject[];
}) {
  const [users, setUsers] = useState(initialUsers);
  const [projects, setProjects] = useState(initialProjects);
  const [tab, setTab] = useState<"users" | "projects">("users");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [userModal, setUserModal] = useState<{ mode: "create" | "edit"; user?: AdminUser } | null>(null);
  const [projectModal, setProjectModal] = useState<AdminProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "user" | "project"; id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { notice, setNotice } = useNotice(5000);

  const reload = useCallback(async () => {
    setRefreshing(true);
    try {
      const [usersRes, projectsRes] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/projects", { cache: "no-store" }),
      ]);
      if (usersRes.ok) setUsers(await usersRes.json());
      if (projectsRes.ok) {
        const data = (await projectsRes.json()) as AdminProject[];
        setProjects(
          data.map((project) => ({
            ...project,
            milestones: project.milestones.map((m) => ({ ...m, checklist: getChecklist(m.checklist) })),
          })),
        );
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const filteredUsers = useMemo(() => {
    const term = q.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter && user.role !== roleFilter) return false;
      if (!term) return true;
      return (
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (user.tukangProfile?.kategori ?? "").toLowerCase().includes(term)
      );
    });
  }, [users, q, roleFilter]);

  const mandorTerverifikasi = users.filter((u) => u.tukangProfile?.isVerified).length;
  const totalEscrow = projects.filter((p) => p.escrowLocked).reduce((sum, p) => sum + p.totalUpah, 0);
  const totalCair = projects.reduce(
    (sum, p) =>
      sum + p.milestones.filter((m) => m.status === "RELEASED").reduce((s, m) => s + m.nominal, 0),
    0,
  );

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const url =
        deleteTarget.kind === "user"
          ? `/api/admin/users/${deleteTarget.id}`
          : `/api/admin/projects/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ message: payload.error ?? "Gagal menghapus data.", tone: "error" });
      } else {
        setNotice({ message: "Data berhasil dihapus.", tone: "success" });
        setDeleteTarget(null);
        await reload();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">Panel admin</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Kelola data aplikasi</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            Koreksi data pengguna, verifikasi mandor, dan sesuaikan proyek yang terkunci. Setiap perubahan
            proyek tercatat di audit trail.
          </p>
        </div>
        <div className="flex gap-2">
          {refreshing ? (
            <span className="badge bg-slate-100 text-slate-500">
              <Loader2 className="h-3 w-3 animate-spin" /> Menyegarkan
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setUserModal({ mode: "create" })}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> Tambah pengguna
          </button>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total pengguna" value={String(users.length)} icon={<Users className="h-4 w-4" />} />
        <Kpi label="Mandor terverifikasi" value={String(mandorTerverifikasi)} icon={<BadgeCheck className="h-4 w-4" />} />
        <Kpi label="Dana escrow aktif" value={formatRupiah(totalEscrow)} icon={<Wallet className="h-4 w-4" />} />
        <Kpi label="Upah sudah dicairkan" value={formatRupiah(totalCair)} icon={<Banknote className="h-4 w-4" />} />
      </section>

      <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1.5">
        <TabButton active={tab === "users"} onClick={() => setTab("users")} icon={<Users className="h-4 w-4" />}>
          Pengguna ({users.length})
        </TabButton>
        <TabButton
          active={tab === "projects"}
          onClick={() => setTab("projects")}
          icon={<HardHat className="h-4 w-4" />}
        >
          Proyek ({projects.length})
        </TabButton>
      </div>

      {tab === "users" ? (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
            <div className="relative min-w-[180px] flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                className="input !py-2 pl-8 text-xs"
                placeholder="Cari nama, email, atau kategori..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="select !w-auto !py-2 text-xs"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">Semua role</option>
              <option value="ADMIN">Admin</option>
              <option value="PEMILIK">Pemilik</option>
              <option value="TUKANG">Mandor</option>
              <option value="PENGAWAS">Pengawas</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Pengguna</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">Profil mandor</th>
                  <th className="px-4 py-2.5 font-semibold">Rekening</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-[10px] font-bold text-navy">
                          {initials(user.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">{user.name}</p>
                          <p className="truncate text-[10px] text-slate-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-3">
                      {user.tukangProfile ? (
                        <div>
                          <p className="font-medium text-slate-700">{user.tukangProfile.kategori}</p>
                          <p className="text-[10px] text-slate-400">
                            ⭐ {user.tukangProfile.rating.toFixed(1)} · {user.tukangProfile.proyekSelesai} proyek ·{" "}
                            {user.tukangProfile.pengalamanTahun} thn
                          </p>
                          {user.tukangProfile.isVerified ? (
                            <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-green-600">
                              <BadgeCheck className="h-3 w-3" /> Terverifikasi
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-amber-600">Belum verifikasi</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[10px] text-slate-500">
                      {user.bankName ? (
                        <>
                          {user.bankName}
                          <br />
                          <span className="font-mono">{user.bankAccount}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setUserModal({ mode: "edit", user })}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy"
                          title="Edit pengguna"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ kind: "user", id: user.id, name: user.name })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Hapus pengguna"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                      Tidak ada pengguna yang cocok.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-xs text-slate-500">
              {projects.length} proyek · buka kunci RAB/escrow hanya bila belum ada termin yang cair.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Proyek</th>
                  <th className="px-4 py-2.5 font-semibold">Pemilik / Mandor</th>
                  <th className="px-4 py-2.5 font-semibold">RAB</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((project) => {
                  const rab = hitungRAB(project);
                  return (
                    <tr key={project.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{project.namaProyek}</p>
                        <p className="text-[10px] text-slate-400">
                          {project.panjang} × {project.lebar} × {project.tinggi} m · {formatWITA(project.updatedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[11px]">
                        <p className="font-medium text-slate-700">{project.pemilik.name}</p>
                        <p className="text-[10px] text-slate-400">{project.tukang?.name ?? "Belum pilih mandor"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="money font-semibold text-slate-800">{formatRupiah(rab.totalRAB)}</p>
                        <p className={`text-[10px] ${rab.overBudget ? "text-red-600" : "text-green-600"}`}>
                          {rab.overBudget ? "Over budget" : "Dalam batas"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <span className={`badge ${project.rabLocked ? "bg-navy-50 text-navy" : "bg-slate-100 text-slate-500"}`}>
                            RAB {project.rabLocked ? "🔒" : "draft"}
                          </span>
                          <span
                            className={`badge ${project.escrowLocked ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}
                          >
                            Escrow {project.escrowLocked ? "aktif" : "—"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link
                            href={`/proyek/${project.id}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy"
                            title="Buka proyek"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setProjectModal(project)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy"
                            title="Edit proyek"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ kind: "project", id: project.id, name: project.namaProyek })
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Hapus proyek"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                      Belum ada proyek.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {userModal ? (
        <UserModal
          key={userModal.user?.id ?? "create"}
          mode={userModal.mode}
          initial={userModal.user}
          onClose={() => setUserModal(null)}
          onSaved={async (message) => {
            setUserModal(null);
            setNotice({ message, tone: "success" });
            await reload();
          }}
        />
      ) : null}

      {projectModal ? (
        <ProjectModal
          key={projectModal.id}
          project={projectModal}
          tukangOptions={users.filter((u) => u.role === "TUKANG" && u.tukangProfile)}
          pemilikOptions={users.filter((u) => u.role === "PEMILIK")}
          onClose={() => setProjectModal(null)}
          onSaved={async (message) => {
            setProjectModal(null);
            setNotice({ message, tone: "success" });
            await reload();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        tone="danger"
        title={`Hapus ${deleteTarget?.kind === "user" ? "pengguna" : "proyek"}?`}
        confirmLabel="Ya, hapus permanen"
        description={
          <div className="space-y-2">
            <p>
              <b>{deleteTarget?.name}</b> akan dihapus permanen.
            </p>
            {deleteTarget?.kind === "user" ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                Akun dengan proyek aktif tidak bisa dihapus. Pindahkan atau hapus proyeknya dulu.
              </p>
            ) : (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                Semua termin, checklist, dan audit trail proyek ini ikut terhapus.
              </p>
            )}
          </div>
        }
      />

      {notice ? (
        <div className="fixed bottom-4 right-4 z-[60] w-[calc(100%-2rem)] max-w-sm">
          <Toast message={notice.message} tone={notice.tone} />
        </div>
      ) : null}
    </div>
  );
}

function Kpi({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-50 text-navy">{icon}</span>
      </div>
      <p className="money mt-2 text-base font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
        active ? "bg-navy text-white" : "text-slate-500 hover:bg-slate-100"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function RoleBadge({ role }: { role: Role }) {
  const map: Record<Role, string> = {
    ADMIN: "bg-amber-50 text-amber-700",
    PEMILIK: "bg-navy-50 text-navy",
    TUKANG: "bg-green-50 text-green-700",
    PENGAWAS: "bg-blue-50 text-blue-700",
  };
  const label: Record<Role, string> = { ADMIN: "Admin", PEMILIK: "Pemilik", TUKANG: "Mandor", PENGAWAS: "Pengawas" };
  return (
    <span className={`badge ${map[role]}`}>
      {role === "ADMIN" ? <ShieldCheck className="h-3 w-3" /> : role === "TUKANG" ? <HardHat className="h-3 w-3" /> : null}
      {label[role]}
    </span>
  );
}

function UserModal({
  mode,
  initial,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  initial?: AdminUser;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    role: (initial?.role ?? "PEMILIK") as Role,
    password: "",
    bankName: initial?.bankName ?? "",
    bankAccount: initial?.bankAccount ?? "",
    kategori: initial?.tukangProfile?.kategori ?? "Renovasi Umum",
    keahlian: initial?.tukangProfile?.keahlian ?? "",
    lokasi: initial?.tukangProfile?.lokasi ?? "Mataram, NTB",
    pengalamanTahun: initial?.tukangProfile?.pengalamanTahun ?? 0,
    rating: initial?.tukangProfile?.rating ?? 0,
    proyekSelesai: initial?.tukangProfile?.proyekSelesai ?? 0,
    isVerified: initial?.tukangProfile?.isVerified ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        mode === "create" ? "/api/admin/users" : `/api/admin/users/${initial?.id}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            password: form.password || undefined,
          }),
        },
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Gagal menyimpan pengguna.");
      onSaved(mode === "create" ? "Pengguna baru dibuat." : "Data pengguna diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={mode === "create" ? "Tambah pengguna" : `Edit ${initial?.name}`}>
      <form onSubmit={submit} className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Nama</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Role</label>
            <select
              className="select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              <option value="PEMILIK">Pemilik</option>
              <option value="TUKANG">Mandor</option>
              <option value="PENGAWAS">Pengawas</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div>
            <label className="label">
              {mode === "create" ? "Kata sandi" : "Kata sandi baru (opsional)"}
            </label>
            <input
              type="text"
              className="input"
              placeholder={mode === "create" ? "Min. 6 karakter" : "Kosongkan bila tidak diganti"}
              required={mode === "create"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Bank</label>
            <input
              className="input"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Nomor rekening</label>
            <input
              className="input"
              value={form.bankAccount}
              onChange={(e) => setForm({ ...form, bankAccount: e.target.value })}
            />
          </div>
        </div>

        {form.role === "TUKANG" ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Profil mandor</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Kategori</label>
                <select
                  className="select"
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                >
                  {KATEGORI_TUKANG.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Lokasi</label>
                <input
                  className="input"
                  value={form.lokasi}
                  onChange={(e) => setForm({ ...form, lokasi: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="label">Keahlian</label>
              <textarea
                className="input min-h-16"
                value={form.keahlian}
                onChange={(e) => setForm({ ...form, keahlian: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="label">Pengalaman (thn)</label>
                <input
                  type="number"
                  min={0}
                  className="input money"
                  value={form.pengalamanTahun}
                  onChange={(e) => setForm({ ...form, pengalamanTahun: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Rating (0–5)</label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  className="input money"
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Proyek selesai</label>
                <input
                  type="number"
                  min={0}
                  className="input money"
                  value={form.proyekSelesai}
                  onChange={(e) => setForm({ ...form, proyekSelesai: Number(e.target.value) })}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
                checked={form.isVerified}
                onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
              />
              Tandai terverifikasi
            </label>
          </div>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-outline" disabled={busy}>
            Batal
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Simpan
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectModal({
  project,
  tukangOptions,
  pemilikOptions,
  onClose,
  onSaved,
}: {
  project: AdminProject;
  tukangOptions: AdminUser[];
  pemilikOptions: AdminUser[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState({
    namaProyek: project.namaProyek,
    panjang: project.panjang,
    lebar: project.lebar,
    tinggi: project.tinggi,
    batasAnggaran: project.batasAnggaran,
    specDinding: project.specDinding,
    specLantai: project.specLantai,
    specCat: project.specCat,
    rasioUpah: project.rasioUpah,
    tukangId: project.tukang?.id ?? "",
    pemilikId: project.pemilik.id,
    bukaRab: false,
    bukaEscrow: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rab = useMemo(() => hitungRAB(form), [form]);
  const financialDisabled = project.rabLocked && !form.bukaRab;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        namaProyek: form.namaProyek,
        pemilikId: form.pemilikId,
      };
      if (!financialDisabled) {
        body.panjang = form.panjang;
        body.lebar = form.lebar;
        body.tinggi = form.tinggi;
        body.batasAnggaran = form.batasAnggaran;
        body.specDinding = form.specDinding;
        body.specLantai = form.specLantai;
        body.specCat = form.specCat;
        body.rasioUpah = form.rasioUpah;
        body.tukangId = form.tukangId || null;
      }
      if (form.bukaRab) body.rabLocked = false;
      if (form.bukaEscrow) body.escrowLocked = false;

      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Gagal menyimpan proyek.");
      onSaved("Data proyek diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Edit ${project.namaProyek}`}>
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="label">Nama proyek</label>
          <input
            className="input"
            value={form.namaProyek}
            onChange={(e) => setForm({ ...form, namaProyek: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="label">Pemilik proyek</label>
          <select
            className="select"
            value={form.pemilikId}
            onChange={(e) => setForm({ ...form, pemilikId: e.target.value })}
          >
            {pemilikOptions.map((pemilik) => (
              <option key={pemilik.id} value={pemilik.id}>
                {pemilik.name} · {pemilik.email}
              </option>
            ))}
          </select>
        </div>

        {project.rabLocked ? (
          <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-amber-300 accent-[#D97706]"
              checked={form.bukaRab}
              onChange={(e) => setForm({ ...form, bukaRab: e.target.checked })}
            />
            <span>
              RAB terkunci. Centang untuk membuka kunci RAB (menghapus 3 termin) sebelum mengubah
              dimensi/material. Ditolak bila sudah ada termin cair.
            </span>
          </label>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["panjang", "Panjang (m)"],
              ["lebar", "Lebar (m)"],
              ["tinggi", "Tinggi (m)"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input
                type="number"
                step={0.1}
                min={0.5}
                disabled={financialDisabled}
                className="input money"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
              />
            </div>
          ))}
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <div>
            <label className="label">Dinding</label>
            <select
              className="select"
              disabled={financialDisabled}
              value={form.specDinding}
              onChange={(e) => setForm({ ...form, specDinding: e.target.value as typeof form.specDinding })}
            >
              <option value="bata_merah">Bata merah</option>
              <option value="hebel">Hebel</option>
            </select>
          </div>
          <div>
            <label className="label">Lantai</label>
            <select
              className="select"
              disabled={financialDisabled}
              value={form.specLantai}
              onChange={(e) => setForm({ ...form, specLantai: e.target.value as typeof form.specLantai })}
            >
              <option value="keramik">Keramik</option>
              <option value="granit">Granit</option>
            </select>
          </div>
          <div>
            <label className="label">Cat</label>
            <select
              className="select"
              disabled={financialDisabled}
              value={form.specCat}
              onChange={(e) => setForm({ ...form, specCat: e.target.value as typeof form.specCat })}
            >
              <option value="cat_standar">Standar</option>
              <option value="cat_premium">Premium</option>
            </select>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <div>
            <label className="label">Batas anggaran</label>
            <input
              type="number"
              disabled={financialDisabled}
              className="input money"
              value={form.batasAnggaran}
              onChange={(e) => setForm({ ...form, batasAnggaran: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label">Rasio upah</label>
            <input
              type="number"
              step={0.01}
              min={0}
              max={0.9}
              disabled={financialDisabled}
              className="input money"
              value={form.rasioUpah}
              onChange={(e) => setForm({ ...form, rasioUpah: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label">Mandor</label>
            <select
              className="select"
              disabled={financialDisabled || (project.escrowLocked && !form.bukaEscrow)}
              value={form.tukangId}
              onChange={(e) => setForm({ ...form, tukangId: e.target.value })}
            >
              <option value="">Belum dipilih</option>
              {tukangOptions.map((tukang) => (
                <option key={tukang.id} value={tukang.id}>
                  {tukang.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="money rounded-xl bg-navy-50 px-3 py-2.5 text-xs text-navy">
          RAB baru: <b>{formatRupiah(rab.totalRAB)}</b> · material {formatRupiah(rab.totalMaterial)} · upah{" "}
          {formatRupiah(rab.totalUpah)}
          {rab.overBudget ? <span className="ml-1 font-semibold text-red-600">(over budget)</span> : null}
        </div>

        {project.escrowLocked ? (
          <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-amber-300 accent-[#D97706]"
              checked={form.bukaEscrow}
              onChange={(e) => setForm({ ...form, bukaEscrow: e.target.checked })}
            />
            <span>
              Escrow sedang terkunci. Centang untuk membuka (hanya jika belum ada termin cair) dan
              mengembalikan termin aktif ke status terkunci.
            </span>
          </label>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-outline" disabled={busy}>
            Batal
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Simpan perubahan
          </button>
        </div>
      </form>
    </Modal>
  );
}
