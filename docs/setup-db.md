# Setup Database (Langkah 2)

Dokumen ini menjelaskan cara menyiapkan PostgreSQL + Prisma untuk OurWeding.

## Prasyarat
- Node.js 20+ dan npm terpasang
- Docker (opsional, untuk menjalankan PostgreSQL lokal)

## 1. Jalankan PostgreSQL (opsi Docker)

```bash
docker compose up -d
```

Konfigurasi default ada di `docker-compose.yml`:
- user: `ourweding`
- password: `ourweding`
- database: `ourweding`
- port: `5432`

## 2. Siapkan environment

```bash
cp .env.example .env
```

Sesuaikan `DATABASE_URL` jika memakai database selain Docker lokal.

## 3. Install dependensi

```bash
npm install
```

## 4. Generate Prisma Client & migrasi skema

```bash
npm run db:generate
npm run db:migrate -- --name init
```

Alternatif (tanpa file migrasi, untuk prototyping cepat):

```bash
npm run db:push
```

## 5. (Opsional) Buka Prisma Studio

```bash
npm run db:studio
```

## Skema yang dibuat (MVP)
- `users` — akun pengguna (1 akun = 1 undangan)
- `invitations` — detail undangan, `user_id` unik & `slug` unik
- `guests` — tamu + `token` unik untuk link personal
- `rsvps` — RSVP per tamu (`guest_id` unik, bisa diupdate)

Lihat definisi lengkap di `prisma/schema.prisma`.
