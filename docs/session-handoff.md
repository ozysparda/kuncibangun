# Handoff Sesi 2 — KunciBangun (Vercel + GitHub)

> Dibuat untuk dibawa ke sesi baru. **Tidak ada rahasia di sini** (no password / token / cookie /
> session / `AUTH_SECRET` / `DATABASE_URL`). Sesi login akun Vercel & GitHub **tidak bisa**
> disalin/ditransfer; login ulang di sesi baru atau buat token baru yang bisa dicabut.

Tanggal dibuat: 2026-12-02 (WITA)

---

## 1. Akun Vercel (non-rahasia)

- **Email akun:** `afaroyzi@gmail.com`
- **Team:** `ozyyyy310304` · slug `ozyyyy310304s-projects` ("ozyyyy310304's projects")
- **Project:** `kuncibangun`
- **Project URL:** https://vercel.com/ozyyyy310304s-projects/kuncibangun
- **Deployments:** https://vercel.com/ozyyyy310304s-projects/kuncibangun/deployments
- **Production domain:** https://kuncibangun.vercel.app
- **Deployment URL terbaru:** `kuncibangun-jm1ws8ol8-ozyyyy310304s-projects.vercel.app`
- **Build:** Next 15.5 · framework Next.js · build `npm run build` (`prisma generate && next build`)
- **Source repo:** `ozysparda/kuncibangun` · branch `main` (auto-redeploy saat push ke `main`)
- **Status terakhir:** Production Deployment **Ready**, commit `0687114`

### Cara masuk lagi di sesi 2
- Browser: buka https://vercel.com → login (akun GitHub `ozysparda` / email di atas).
- CLI: `npx vercel login`, lalu `npx vercel link` di folder proyek.
- API/CLI non-interaktif: buat **Vercel token baru** di vercel.com → Settings → Tokens, simpan di env `VERCEL_TOKEN`. (token lama **tidak** disalin.)

### Environment variables (nama saja, nilainya TIDAK disertakan)
- `DATABASE_URL` (Neon pooled `-pooler`, `?sslmode=require`; runtime)
- `DATABASE_URL_UNPOOLED` / `DATABASE_URL_DIRECT` (untuk `prisma db push`, bila di-set)
- `AUTH_SECRET`
- `AUTH_TRUST_HOST` = `true`
- (`NEXTAUTH_URL`/`AUTH_URL` sesuai kebutuhan NextAuth v5; di Vercel biasanya tidak wajib)
- Nilai diambil di sesi baru dari **Vercel → Project → Settings → Environment Variables** dan/atau **Neon**, bukan dari file ini.

### Database (non-rahasia identitas saja)
- Penyedia: **Neon** (Vercel Marketplace), region **Singapore `sin1`**
- Vercel store/resource: `kuncibangun-db` · Neon project ID `floral-violet-86706903`
- DB name `neondb` · user `neondb_owner` (kata sandi **tidak** disertakan)
- Catatan per sesi sebelumnya: store belum tentu terkoneksi otomatis; `DATABASE_URL` di-set manual. Sandi DB direset di Neon bila perlu.
- **Connection string (pooled & unpooled) TIDAK disertakan.** Ambil baru dari Neon.

---

## 2. Akun GitHub (non-rahasia)

- **Pengguna:** `ozysparda`
- **Repo:** https://github.com/ozysparda/kuncibangun · branch `main`
- **Remote (origin):** `https://github.com/ozysparda/kuncibangun.git`
- **Identitas git lokal:** `ozysparda <ozysparda@users.noreply.github.com>`
- **Repo lokal:** `C:\Users\ASUS\Documents\Default Project\kuncibangun`
- **Commit terbaru:** `0687114 feat: harga material SK NTB 2026 + katalog material + admin kontrol penuh` (`de23ab4` sebelumnya = MVP)

### Cara masuk lagi di sesi 2
- Browser: login GitHub `ozysparda`.
- CLI: `gh auth login` (atau git credential manager).
- Non-interaktif: buat **Personal Access Token baru** (fine-grained atau classic, scope repo minimal), simpan sebagai env `GH_TOKEN`/`GITHUB_TOKEN`. Token lama **tidak** disalin.
- `git remote -v` di repo lokal harus menunjuk `https://github.com/ozysparda/kuncibangun.git`.

---

## 3. Login aplikasi KunciBangun (BUKAN akun Vercel/GitHub; sudah publik di README repo)

Sandi demo semua akun: **`demo123`**

- Admin: `admin@kuncibangun.id`
- Pemilik: `pemilik@kuncibangun.id`
- Mandor terverifikasi (Mataram): `budi@kuncibangun.id`, `hendra@kuncibangun.id`, `ahmad@kuncibangun.id`
  (Pak Budi Santoso, Pak Hendra Wijaya, Pak Ahmad Fauzi)
- Halaman login app: `/masuk`; admin: `/admin`; login demo cepat tersedia.
- Proyek demo: "Renovasi Ruang Tamu - Mataram" (4,5×4,0×3,5 m, batas Rp 15.000.000, total RAB Rp 15.852.375 dengan harga SK NTB 2026)

---

## 4. Keadaan kode & langkah ulang (sesi 2)

Direktori: `C:\Users\ASUS\Documents\Default Project\kuncibangun` (app di root, bukan subfolder `kuncibangun/kuncibangun`).

```powershell
npm.cmd install
npx.cmd prisma generate
npx.cmd prisma db push        # butuh DATABASE_URL (unpooled/direct)
npx.cmd tsx prisma/seed.ts    # atau npm.cmd run db:seed
npm.cmd run build             # exit 0 = bersih
npm.cmd run dev               # http://localhost:3000
```

Catatan lingkungan Windows/PowerShell:
- PowerShell memblokir skrip npm → pakai **`npm.cmd` / `npx.cmd`**.
- Jangan chain dengan `echo/printf`; tanda kutip panjang shell rapuh.
- Node lokal v26, npm 11. (Tidak memengaruhi pin app Next 15.5/React 19.)

Harga material 2026: `lib/harga-material-2026.ts` + `lib/rab-calculator.ts` (sumber Keputusan Gubernur NTB Nomor 100.3.3.1-324 Tahun 2025, SK Standar Harga Satuan Pemerintah Provinsi NTB TA 2026, varian P. Lombok/Mataram; hebel tidak ada di SK → estimasi pasar).

---

## 5. Keamanan (harus tetap dijaga)

- **Jangan** commit file `.env`, `.env.local`, secret, token, sandi DB, session cookie, `AUTH_SECRET`, `DATABASE_URL`, PAT GitHub, `VERCEL_TOKEN`, `NEXTAUTH_SECRET`.
- `.env*` sudah di-gitignore; `.env.example` hanya nama + placeholder.
- Rahasia yang sempat terlihat di chat **bukan** dianggap aman; rotasi/reset di sisi provider bila perlu.
- Repo GitHub ini **publik** — pastikan tidak ada rahasia sebelum push.

---

## 6. Fitur terakhir & status

Sudah: app KunciBangun lengkap + **harga SK NTB 2026 + katalog 70 material** + **admin kontrol penuh**, build exit 0, seed, push GitHub, redeploy Vercel production Ready.

**Belum diimplementasi:** — saat ini tidak ada.

**Fitur "Material tambahan (kustom)"** di tab RAB → kartu "Spesifikasi material":
- Pemilik/admin bisa **menambahkan material sendiri** di luar 6 spesifikasi inti: nama, satuan, harga satuan, jumlah, kategori.
- **Pilih dari katalog SK 2026** (dropdown 70 material) untuk mengisi otomatis, atau isi manual.
- Item ditampilkan, bisa **hapus**, **tersimpan otomatis**, menjadi **baris RAB ekstra** (subtotal = jumlah × harga) dan **ikut menaikkan total material + upah**; identik client & server (`sanitizeExtraMaterials` + `hitungRAB`); ikut terhitung saat **Kunci RAB** & **escrow**; admin penuh; sebelum termin dicairkan bisa diubah.
- Persistensi Prisma: `Project.extraMaterials Json @default("[]")`.
