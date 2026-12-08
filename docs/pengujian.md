# Pengujian End-to-End

Suite E2E menguji alur nyata lewat HTTP terhadap aplikasi Next.js dan database PostgreSQL.

## Prasyarat

- Node.js 20+
- PostgreSQL berjalan dan `DATABASE_URL` di `.env` valid
- Migrasi sudah diterapkan

Jika memakai Docker:

```bash
docker compose up -d
npm run db:migrate -- --name init
```

## Menjalankan

```bash
npm run test:e2e
```

Secara default script akan:

1. Menyalakan Next.js dev server di port `3100` bila belum ada server yang berjalan.
2. Menjalankan seluruh skenario pengujian.
3. Menghapus data uji.
4. Mematikan server yang tadi dinyalakan script.

Jika ingin memakai server yang sudah berjalan:

```bash
E2E_BASE_URL=http://localhost:3000 npm run test:e2e
```

Port khusus untuk server otomatis:

```bash
E2E_PORT=3200 npm run test:e2e
```

## Skenario yang diuji

- Registrasi dua tenant dan pembuatan undangan masing-masing
- Tenant B ditolak saat mencoba memakai slug undangan tenant A
- Penambahan tamu dan pembuatan token unik
- Submit RSVP lewat link personal
- Update RSVP lewat link yang sama
- Penolakan jumlah hadir melebihi kuota
- Dashboard tenant B tidak menampilkan RSVP tenant A
- Tenant B ditolak saat mencoba mengubah atau menghapus tamu tenant A
- Token invalid tidak membuka form RSVP dan tidak membocorkan nama tamu
- Token tamu tenant A tidak berlaku pada undangan tenant B

## Catatan

- Data uji memakai email dan slug unik berawalan `e2e-<timestamp>`, lalu dihapus otomatis.
- Jika pengujian gagal di tengah jalan, data uji tetap aman karena tidak menimpa data pengguna lain.
