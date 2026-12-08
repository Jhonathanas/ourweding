# Deploy OurWeding ke Dokploy

Panduan deploy produksi memakai Dokploy. Ada dua jalur "gratis":

| Jalur | Biaya | Cocok untuk |
| --- | --- | --- |
| **Dokploy Self-Hosted (OSS)** | Software gratis, kamu bayar server/VPS sendiri | Produksi jangka panjang, kontrol penuh |
| **Dokploy Cloud (trial)** | Trial 7 hari tanpa kartu, lalu $4.50/bln (tanpa server) | Coba cepat / demo |

Dokploy Cloud **tidak punya free tier permanen** — yang gratis adalah versi self-hosted. Panduan di bawah memakai jalur self-hosted karena itu yang benar-benar gratis biaya platform.

## 1. Yang dibutuhkan

- VPS Ubuntu 22.04/24.04, **minimal 2 GB RAM & 30 GB disk** (lebih aman 4 GB untuk build Next.js).
  - Opsi hemat/gratis: Oracle Cloud **Always Free** (Ampere ARM, total 4 OCPU / 24 GB RAM).
- Domain. Kalau belum punya, bisa pakai domain gratis dari `sslip.io`, misalnya
  `ourweding.203-0-113-10.sslip.io` (ganti dengan IP server, titik jadi strip).
- Repo Git (GitHub/GitLab/Gitea) berisi project ini.

## 2. Install Dokploy di server

Di VPS (fresh Ubuntu/Debian):

```bash
curl -sSL https://dokploy.com/install.sh | sh
```

Setelah selesai, buka `http://IP-SERVER:3000`, buat akun admin pertama, lalu ganti password.

> Port 80/443 dipakai Traefik milik Dokploy. Jangan jalankan web server lain (nginx/apache) di server yang sama.

## 3. Push project ke Git

Project ini belum berupa repo Git. Dari folder project:

```bash
git init
git add .
git commit -m "chore: siapkan deploy Dokploy"
git branch -M main
git remote add origin git@github.com:USER/ourweding.git
git push -u origin main
```

Pastikan `.env` **tidak** ikut ter-commit (sudah ada di `.gitignore`). Hanya `.env.example` dan `.env.dokploy.example` yang ikut.

File yang dipakai saat deploy:

- `Dockerfile` — 2 stage: `builder` (next build) + `runner` (standalone), sesuai limit SnapDeploy free.
- `Dockerfile.migrate` — image sekali jalan untuk `prisma migrate deploy` (dipakai compose Dokploy, tidak dipakai SnapDeploy).
- `docker-compose.dokploy.yml` — stack `db` + `migrate` + `web`.
- `.env.dokploy.example` — referensi variabel environment.

## 4. Buat service di Dokploy

1. **Create Project** (mis. `ourweding`).
2. **Create Service → Compose**.
3. Pilih provider Git (GitHub/GitLab/Gitea atau Git URL), isi repo & branch `main`.
4. **Compose Path**: `./docker-compose.dokploy.yml`.
5. Buka tab **Environment**, isi variabel berikut (contoh di `.env.dokploy.example`):

   ```env
   POSTGRES_USER=ourweding
   POSTGRES_PASSWORD=<password-kuat>
   POSTGRES_DB=ourweding
   DATABASE_URL=postgresql://ourweding:<password-kuat>@db:5432/ourweding?schema=public
   AUTH_SECRET=<openssl rand -base64 48>
   AUTH_URL=https://undangan.domainmu.com
   NEXT_PUBLIC_APP_URL=https://undangan.domainmu.com
   ```

   Catatan:
   - Host database **`db`** (nama service compose), bukan `localhost`.
   - `NEXT_PUBLIC_APP_URL` dipakai untuk membuat link undangan personal per tamu dan **di-bake saat build**. Jika nilainya berubah, lakukan **Redeploy/Rebuild**, bukan sekadar restart.
   - `AUTH_SECRET` harus acak dan panjang; jangan pakai nilai contoh.

6. Buka tab **Domains → Add Domain**:
   - Service: `web`
   - Port: `3000`
   - Domain: domain kamu
   - HTTPS: aktifkan Let's Encrypt
   - Arahkan DNS `A` record domain ke IP server **sebelum** deploy agar sertifikat langsung terbit.

7. Klik **Deploy**.

Urutan start otomatis:
`db` (healthcheck) → `migrate` (`prisma migrate deploy`) → `web` (`node server.js`).

## 5. Verifikasi

- Buka `https://undangan.domainmu.com` → landing page tampil.
- Register akun, buat undangan, tambah tamu, coba link personal + RSVP.
- Cek log service `migrate` harus berakhir "All migrations have been successfully applied".
- Opsional, jalankan E2E dari mesin yang bisa akses DB & URL publik:

  ```bash
  DATABASE_URL='postgresql://ourweding:<password>@HOST:PORT/ourweding?schema=public' \
  E2E_BASE_URL='https://undangan.domainmu.com' \
  npm run test:e2e
  ```

## 6. Update aplikasi

Push ke branch `main`, lalu klik **Deploy** (atau aktifkan **Auto Deploy** lewat webhook GitHub). Migrasi baru akan otomatis dijalankan oleh service `migrate` sebelum web restart.

## 7. Operasional

- **Data Postgres** tersimpan di volume Docker `ourweding_pgdata`. Jangan hapus service dengan opsi "delete volumes".
- Aktifkan **Volume Backups** di Dokploy (S3/kompatibel) untuk backup rutin.
- Service `db` sengaja tidak membuka port ke host; hanya bisa diakses dari network compose.
- Jangan set `container_name` di compose — Dokploy butuh nama container default untuk log, metrics, dan domain.
- Build Next.js butuh RAM. Jika build gagal/OOM di VPS 2 GB, tambahkan swap 2 GB atau pakai VPS 4 GB.

## Alternatif: Dokploy Cloud (trial)

1. Daftar di Dokploy Cloud, pilih **Dokploy Connect** (pakai server sendiri) atau server bawaan.
2. Trial 7 hari tanpa kartu; setelah itu Hobby $4.50/bln per server (belum termasuk biaya server jika pakai server sendiri).
3. Setelah server terhubung, langkah deploy sama seperti bagian 4 di atas.

Kesimpulan: untuk "free tier", gunakan **Dokploy Self-Hosted + VPS free/hemat** (mis. Oracle Always Free). Biaya platform Rp0.
