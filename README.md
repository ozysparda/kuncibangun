# KunciBangun

**Kendali RAB Swakelola & Escrow Upah Tukang** — Mataram, NTB.

Aplikasi full-stack Next.js (App Router, TypeScript) untuk menghitung RAB secara konsisten, memilih mandor terverifikasi, mengunci upah di escrow, dan mencairkan termin hanya setelah checklist mutu lapangan terpenuhi.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS (palet navy `#1E3A8A`, amber `#D97706`, canvas `#F8FAFC`)
- Prisma ORM + PostgreSQL (Neon)
- NextAuth v5 (Credentials) — login form + tombol mode demo
- `lucide-react` untuk ikon

## Peran & akses

| Peran | Bisa melakukan |
| --- | --- |
| **Admin** | Kelola pengguna (buat/edit/hapus, reset sandi, ubah role), verifikasi & koreksi profil mandor, edit/hapus proyek, buka kunci RAB/escrow selama belum ada termin cair |
| **Pemilik** | Hitung & simpan RAB (debounce), pilih mandor, kunci RAB, kunci escrow, centang checklist mutu, cairkan termin, cetak PDF |
| **Mandor** | Melihat proyek yang ditugaskan, mengunggah URL/simulasi foto bukti progres tiap termin |

## Akun demo (sandi `demo123`)

| Peran | Email |
| --- | --- |
| Admin | `admin@kuncibangun.id` |
| Pemilik | `pemilik@kuncibangun.id` |
| Mandor | `budi@kuncibangun.id` |

Tombol **Mode Demo Cepat** di halaman masuk langsung memakai akun di atas.

## Setup lokal

```bash
npm install
cp .env.example .env      # isi DATABASE_URL Neon + AUTH_SECRET
npx prisma db push        # buat tabel
npm run db:seed           # data awal: 3 mandor + 1 proyek demo
npm run dev
```

Buka `http://localhost:3000`.

### Variabel lingkungan

```env
DATABASE_URL="postgresql://...@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
AUTH_SECRET="hasil dari: npx auth secret"
AUTH_TRUST_HOST="true"
```

Untuk Neon + Prisma di Vercel, gunakan connection string **pooled** (`-pooler`) dan tambahkan `&pgbouncer=true` bila perlu. Jalankan `prisma db push` dengan connection string **direct** (tanpa `-pooler`) bila pooler menolak DDL.

## Alur uji cepat

1. Masuk sebagai **Pemilik** → buka proyek demo "Renovasi Ruang Tamu - Mataram".
2. Tab **RAB & Material**: ubah dimensi/spesifikasi, angka tersimpan otomatis (debounce 0,7 dtk).
3. Klik **Kunci RAB & buat 3 termin** (30% / 40% / 30% dari total upah).
4. Tab **Tukangku & Escrow**: pilih salah satu mandor terverifikasi → **Kunci Dana Escrow**.
5. Tab **Progres & Audit**: centang checklist Termin 1 → **Verifikasi & cairkan termin**.
6. Masuk sebagai **Mandor** (Budi) untuk mengunggah foto bukti pada proyek yang sama.
7. Masuk sebagai **Admin** untuk mengoreksi data pengguna/proyek.
8. Tombol **Cetak PDF** memakai gaya `@media print` (A4, audit trail ikut tercetak).

## Rumus RAB (`lib/rab-calculator.ts`)

- `luasDinding = 2 × (panjang + lebar) × tinggi`
- `luasLantai = panjang × lebar`
- `semenZak = ceil(luasDinding × 0,22 + luasLantai × 0,18)` → Rp 68.000/zak
- `pasirM3 = round((luasDinding × 0,045 + luasLantai × 0,04) × 10) / 10` → Rp 260.000/m³
- Dinding: bata merah Rp 115.000/m², hebel Rp 145.000/m²
- Lantai: keramik Rp 135.000/m², granit Rp 245.000/m²
- Cat: standar Rp 42.000/m², premium Rp 68.000/m²
- `totalUpah = round(totalMaterial × rasioUpah)`, `totalRAB = totalMaterial + totalUpah`
- Over-budget otomatis + saran penghematan material

Rumus yang sama dipakai di client (preview) dan server (penyimpanan).

## API utama

- `POST /api/auth/[...nextauth]` — NextAuth Credentials
- `GET/POST /api/projects`, `GET/PATCH /api/projects/[id]`
- `POST /api/projects/[id]/lock-rab`
- `POST /api/projects/[id]/lock-escrow`
- `GET /api/tukang?kategori=&sort=rating|proyek|pengalaman`
- `PATCH /api/milestones/[id]` (checklist, fotoBuktiUrl, `action: "release"`)
- `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/[id]`
- `GET /api/admin/projects`, `PATCH/DELETE /api/admin/projects/[id]`

## Deploy Vercel (database gratis via Marketplace)

1. Push repo ke GitHub.
2. Import project di Vercel.
3. Buka **Storage → Marketplace → Neon**, buat database gratis di region terdekat (Singapore). Vercel otomatis menyuntikkan `DATABASE_URL` (dan `DATABASE_URL_UNPOOLED`).
4. Set env `AUTH_SECRET` (`npx auth secret`) dan `AUTH_TRUST_HOST=true`.
5. Build command `npm run build` (sudah termasuk `prisma generate`).
6. Arahkan `DATABASE_URL` ke varian **pooled** untuk runtime, dan jalankan `prisma db push` + `npm run db:seed` memakai varian **unpooled/direct** dari lokal:

```bash
# PowerShell
$env:DATABASE_URL="<connection string unpooled>"
npx.cmd prisma db push
npm.cmd run db:seed
```

Semua timestamp pencairan ditampilkan dalam **WITA** (`Asia/Makassar`).
