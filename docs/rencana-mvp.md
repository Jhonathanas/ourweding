# Dokumen Rencana MVP — OurWeding (SaaS Undangan Pernikahan)

## 1. Ringkasan
- **Produk:** OurWeding, platform SaaS untuk membuat dan membagikan undangan pernikahan digital.
- **Target MVP:** pasangan bisa membuat 1 undangan, mengelola daftar tamu, membagikan link unik per tamu, dan menerima RSVP.
- **Prinsip:** sederhana dulu, cepat rilis, mudah dikembangkan.

## 2. Keputusan Produk
- Bentuk: **SaaS multi-tenant** (banyak akun/pasangan).
- Batas akun: **1 akun = 1 undangan**.
- RSVP: **unik per tamu** (setiap tamu punya link/token sendiri).
- Monetisasi: **gratis dulu** (tanpa paket/billing di MVP).
- Bahasa UI: **Bahasa Indonesia** (default).
- Tech stack utama: **Next.js + PostgreSQL**.
- Catatan stack: backend terpisah **Go** dipertimbangkan untuk fase lanjutan jika dibutuhkan; MVP diprioritaskan fullstack Next.js agar lebih cepat.

## 3. Ruang Lingkup MVP

### A. Auth & Akun
- Register, login, logout.
- Profil dasar akun (nama/email).
- Enforce aturan: 1 user hanya boleh punya 1 undangan.

### B. Kelola Undangan (Dashboard)
- Form detail undangan: nama pasangan, judul acara, tanggal, waktu, lokasi, link Google Maps, pesan/catatan.
- Pengaturan slug undangan (unik, mis. `/u/budi-ani`).
- Status: `draft` / `publik`.
- Preview undangan.

### C. Kelola Tamu (Wajib karena RSVP unik)
- Tambah/edit/hapus tamu.
- Field tamu: nama, no. WhatsApp (opsional), jumlah undangan (`quota/pax`, default 1), catatan (opsional).
- Sistem otomatis membuat **token unik** per tamu.
- Tombol salin link undangan personal per tamu.
- Daftar tamu dengan status RSVP.

### D. Halaman Undangan Publik (Personal per Tamu)
- URL: `/u/[slug]?t=[tokenTamu]`.
- Menampilkan: sapaan nama tamu, detail acara, tombol buka Maps, countdown sederhana.
- Form RSVP terikat ke token tamu (bukan input bebas tanpa identitas).
- Jika token tidak ada/tidak valid: halaman tetap bisa menampilkan undangan umum, tetapi **RSVP hanya bisa lewat link personal**.
- Setelah submit: tampilkan status terkirim & bisa ubah jawaban selama link sama (update RSVP).

### E. RSVP
- Field: konfirmasi kehadiran (`Hadir` / `Tidak Hadir` / `Ragu`), jumlah yang hadir (maks = quota tamu), ucapan/pesan.
- 1 tamu = 1 data RSVP aktif (bisa diperbarui).

### F. Dashboard Ringkasan
- Statistik: total tamu, sudah respons, hadir, tidak hadir, ragu, estimasi total orang hadir.
- Daftar RSVP/ucapan terbaru.

## 4. Di Luar MVP (Fase Berikut)
- Template/tema beragam, musik latar, galeri foto.
- Multi-acara (akad & resepsi terpisah).
- Kirim undangan otomatis via WhatsApp.
- Amplop digital, QR check-in, ekspor CSV/Excel.
- Custom domain, paket premium/billing.
- Multi-undangan per akun.
- Backend Go terpisah (jika skala/arsitektur membutuhkan).

## 5. Alur Pengguna
1. **Pasangan** daftar/login → buat undangan → isi detail acara → publish.
2. **Pasangan** tambah daftar tamu → sistem generate link unik tiap tamu.
3. **Pasangan** salin & kirim link personal ke tiap tamu (manual via WhatsApp/chat).
4. **Tamu** buka link personal → lihat undangan → isi/update RSVP.
5. **Pasangan** pantau statistik dan daftar RSVP di dashboard.

## 6. Model Data Minimal (PostgreSQL)
Semua data milik tenant diisolasi lewat relasi `user_id` / `invitation_id`.

### `users`
- `id` (pk)
- `name`
- `email` (unik)
- `password_hash`
- `created_at`

### `invitations`
- `id` (pk)
- `user_id` (fk, **unik** → enforce 1 akun 1 undangan)
- `slug` (unik)
- `couple_name`
- `title` (opsional)
- `event_date`
- `event_time`
- `location`
- `maps_url`
- `message`
- `is_published` (bool)
- `created_at`
- `updated_at`

### `guests`
- `id` (pk)
- `invitation_id` (fk)
- `name`
- `phone` (opsional)
- `quota` (int, default 1)
- `note` (opsional)
- `token` (unik, random aman)
- `created_at`

### `rsvps`
- `id` (pk)
- `guest_id` (fk, **unik** → 1 RSVP per tamu)
- `invitation_id` (fk)
- `status` (`hadir` | `tidak_hadir` | `ragu`)
- `pax` (int)
- `message` (opsional)
- `created_at`
- `updated_at`

**Catatan:** `invitation_id` di `rsvps` memudahkan agregasi dashboard; tetap harus konsisten dengan `guest.invitation_id`.

## 7. Struktur Halaman / Route (Usulan)

### Publik
- `/` — landing sederhana (penjelasan produk + CTA daftar/login)
- `/login`, `/register`
- `/u/[slug]` — undangan publik (RSVP aktif jika `?t=` token valid)

### Dashboard (wajib login)
- `/dashboard` — ringkasan statistik + RSVP terbaru
- `/dashboard/undangan` — edit detail undangan & publish
- `/dashboard/tamu` — kelola tamu + salin link personal

## 8. Keamanan & Isolasi Tenant
- Setiap query dashboard memfilter berdasarkan `user_id` dari session (jangan percaya id dari client).
- Token tamu: random, tidak mudah ditebak; jangan pakai id berurutan.
- Validasi: slug unik, `pax <= quota`, status RSVP hanya nilai yang diizinkan.
- Halaman `/dashboard/*` diproteksi auth guard.
- Rate limit dasar pada submit RSVP untuk mengurangi spam.
- Jangan ekspos data tamu lain ke publik; endpoint RSVP hanya menerima token valid milik tamu terkait.

## 9. Milestone Implementasi
1. **M1 — Fondasi**
   - Init Next.js + TypeScript, koneksi PostgreSQL, setup ORM & migrasi.
   - Skema `users`, `invitations`, `guests`, `rsvps`.
   - Auth register/login + proteksi route dashboard.
2. **M2 — Undangan**
   - Buat/edit undangan (enforce 1 per akun).
   - Halaman publik `/u/[slug]` (mobile-first, mode draft/publik).
3. **M3 — Tamu & Link Unik**
   - CRUD tamu + generate token unik.
   - Tampilkan & salin link personal `/u/[slug]?t=...`.
4. **M4 — RSVP & Dashboard**
   - Form RSVP berbasis token (create/update).
   - Statistik ringkasan + daftar RSVP/ucapan.
5. **M5 — Polish & Rilis**
   - Validasi form, empty state, pesan error/sukses (Bahasa Indonesia).
   - Uji isolasi tenant & kasus token invalid.
   - Deploy.

## 10. Kriteria Selesai (Definition of Done)
- Pengguna bisa daftar, login, dan membuat 1 undangan.
- Pengguna bisa menambah tamu dan mendapatkan link unik per tamu.
- Tamu dengan link valid bisa submit/update RSVP.
- Dashboard menampilkan statistik dan daftar RSVP dengan benar.
- Data antar akun tidak saling bocor.
