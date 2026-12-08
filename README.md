# OurWeding

Platform SaaS undangan pernikahan digital (MVP).

## Fitur MVP
- 1 akun = 1 undangan
- Kelola detail undangan
- Link undangan unik per tamu
- RSVP berbasis token tamu
- Dashboard ringkasan RSVP

## Tech Stack
- Next.js (App Router) + TypeScript
- PostgreSQL + Prisma ORM

## Menjalankan secara lokal

> Catatan: lingkungan pengembangan ini belum memiliki runtime Node.js/npm. Pastikan Node.js 20+ terpasang.

```bash
npm install
cp .env.example .env

# jalankan PostgreSQL lokal (opsional, butuh Docker)
docker compose up -d

# generate client & migrasi database
npm run db:generate
npm run db:migrate -- --name init

npm run dev
```

Buka `http://localhost:3000`.

## Pengujian

Dengan database aktif:

```bash
npm run test:e2e
```

Suite ini menguji alur utama sekaligus isolasi data antar-tenant dan kasus token invalid.

## Dokumen
- Rencana MVP: [`docs/rencana-mvp.md`](docs/rencana-mvp.md)
- Setup database: [`docs/setup-db.md`](docs/setup-db.md)
- Panduan pengujian: [`docs/pengujian.md`](docs/pengujian.md)
- Deploy SnapDeploy (utama, free tier): [`docs/deploy-snapdeploy.md`](docs/deploy-snapdeploy.md)
- Deploy Dokploy (alternatif self-hosted): [`docs/deploy-dokploy.md`](docs/deploy-dokploy.md)
