# Rencana Deploy ke SnapDeploy (free tier)

Dokumen ini menggantikan rencana Dokploy sebagai target utama. Konfigurasi Docker
yang sudah ada (`Dockerfile`, `output: "standalone"`, `.dockerignore`) dipakai
langsung oleh SnapDeploy.

## Ringkasan rencana

```
GitHub  ──push──▶  SnapDeploy free (1 container: FE + BE Next.js, ARM64)
                         │
                         └── DATABASE_URL ──▶ Neon / Supabase (Postgres gratis)
```

**FE dan BE tidak dipisah.** Aplikasi ini fullstack Next.js (App Router +
Server Actions): halaman UI dan logika backend berjalan di proses/container yang
sama. Yang terpisah hanya database. Jadi 1 container SnapDeploy sudah cukup —
tidak perlu deploy frontend statis dan backend terpisah. Kalau nanti pindah ke
backend Go (di luar MVP), baru bisa jadi container kedua dengan database yang sama.

- **Web** : SnapDeploy free container (512 MB RAM, 0.25 vCPU), build dari `Dockerfile`.
- **DB**  : Postgres eksternal gratis. Add-on database SnapDeploy **berbayar**
  ($29/bln), jadi jangan dipakai untuk free tier.
- **File** : tidak ada upload file di MVP, jadi filesystem ephemeral SnapDeploy tidak masalah.
- **Migrasi** : dijalankan dari mesin lokal/CI ke DB produksi sebelum deploy
  (`prisma migrate deploy`), bukan dari dalam container.

## Batasan free tier yang harus diterima

| Hal | Free tier | Dampak untuk OurWeding |
| --- | --- | --- |
| RAM / vCPU | 512 MB / 0.25 | Cukup untuk Next.js + Prisma versi MVP |
| Sleep | Tidur setelah ~15 menit tanpa traffic | Tamu pertama menunggu 60–90 detik saat bangun |
| Running time | 100 jam/bulan | Tidak bisa 24/7; habis jika dipakai terus |
| Deploy | 5×/12 jam (maks 10/hari), gagal ikut dihitung | Test build lokal dulu sebelum push |
| Domain | `<nama>.containers.snapdeploy.app` | Custom domain hanya Always-On |
| Database | Tidak termasuk | Wajib bawa DB eksternal |
| Persistent disk | Tidak ada | Semua state harus di DB (sudah begitu) |
| Arsitektur | Build ARM64 | `Dockerfile` kita multi-arch, aman |
| WebSocket | Always-On only | MVP tidak pakai WebSocket, aman |
| Dockerfile | Maks 2 stage | `Dockerfile` kita sengaja 2 stage: `builder` + `runner` |

**Kesimpulan:** free tier cocok untuk demo/testing dan masa pengembangan. Untuk
undangan pernikahan yang benar-benar dibagikan, pertimbangkan **Always-On Small
$12/bln** (tidak tidur + custom domain) atau VPS + Dokploy/Coolify.

## Pilihan database gratis

Rekomendasi utama: **Neon** (Postgres standar, port 5432, Prisma-compatible,
auto-suspend, ada free tier). Alternatif: **Supabase** free (500 MB, project
pause setelah lama tidak aktif), atau Postgres gratis lain yang **port-nya
standar (≤27017)** — SnapDeploy memblokir port acak seperti Aiven.

Yang dibutuhkan: connection string bentuknya

```
postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require&schema=public
```

Untuk Neon, pakai **direct connection** (bukan `-pooler`) agar migrasi aman.
Untuk Supabase, pakai **Session pooler** (port 5432), bukan transaction pooler
port 6543.

## Langkah deploy

### 0. Prasyarat

- Repo GitHub: `https://github.com/Jhonathanas/ourweding.git` (branch `main`).
- Akun SnapDeploy (daftar dengan GitHub/email, tanpa kartu): <https://snapdeploy.dev/register>.
- Akun Neon/Supabase.

### 1. Push kode ke GitHub

```bash
cd /home/js/project/ourweding
git push -u origin main
```

Kalau repo sudah berisi commit lain, `git pull --rebase origin main` dulu.

### 2. Siapkan database produksi (Neon)

1. Buat project Postgres, salin connection string (host tanpa `-pooler`).
2. Terapkan migrasi dari mesin lokal:

   ```bash
   DATABASE_URL='postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require&schema=public' \
     npx prisma migrate deploy
   ```

   Harus berakhir `All migrations have been successfully applied.`

### 3. Deploy di SnapDeploy

1. Buka SnapDeploy → **+ Deploy → GitHub repository**.
2. Hubungkan GitHub bila diminta, pilih repo `Jhonathanas/ourweding`, branch `main`.
3. Nama container: `ourweding` → URL `https://ourweding.containers.snapdeploy.app`.
4. Saat layar **Environment Variables Detected**, isi:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require&schema=public
   AUTH_SECRET=<openssl rand -base64 48>
   AUTH_URL=https://ourweding.containers.snapdeploy.app
   NEXT_PUBLIC_APP_URL=https://ourweding.containers.snapdeploy.app
   ```

   `NEXT_PUBLIC_APP_URL` adalah **build-time**: harus benar sebelum build dan
   perlu redeploy kalau diubah (dipakai untuk link personal tamu).

5. Klik **Deploy** (build ARM64 ±2–4 menit), lalu buka URL-nya.

### 4. Verifikasi

- Health check: `https://ourweding.containers.snapdeploy.app/health` harus balas
  `ok` (HTTP 200). Route ini ada di `src/app/health/route.ts`.
- Landing page, register, login.
- Buat undangan, tambah tamu, buka link personal, submit/ubah RSVP.
- Cek dashboard statistik.
- Cek logs container di SnapDeploy bila ada error.

## Deploy lewat API (opsional, untuk otomasi)

Butuh token scope `deploy` dari halaman API Keys, dan GitHub sudah terhubung ke
akun SnapDeploy.

```bash
curl -X POST https://snapdeploy.dev/api/mobile/deploy \
  -H "X-API-Key: sd_pat_xxx" \
  -H "X-SnapDeploy-Client: mcp/ci" \
  -H "Content-Type: application/json" \
  -d '{
    "repo": "Jhonathanas/ourweding",
    "name": "ourweding",
    "branch": "main",
    "size": "small",
    "env": {
      "DATABASE_URL": "postgresql://...",
      "AUTH_SECRET": "...",
      "AUTH_URL": "https://ourweding.containers.snapdeploy.app",
      "NEXT_PUBLIC_APP_URL": "https://ourweding.containers.snapdeploy.app"
    }
  }'
```

Poll `GET /api/mobile/deployments/{deploymentId}` sampai `COMPLETED`.

## Update aplikasi

- Push ke `main` → SnapDeploy build & deploy otomatis.
- Jika ada perubahan `prisma/schema.prisma`:
  1. `npx prisma migrate dev --name <nama>` di lokal (buat file migrasi).
  2. `DATABASE_URL='...produksi...' npx prisma migrate deploy`.
  3. Commit + push.
- Catatan free tier: kalau tidak login 15 hari, deploy-on-push dijeda; sambungkan GitHub lagi.
- Deploy limit 5×/12 jam; baca log sebelum retry karena gagal pun dihitung.

## Naik ke Always-On (kalau dipakai sungguhan)

$12/bln per container (Small) memberi:

- tidak pernah tidur (tidak ada wake 60–90 detik),
- custom domain + HTTPS,
- WebSocket,
- tanpa batas deploy.

Bisa dibeli per container tanpa mengubah container lain.
