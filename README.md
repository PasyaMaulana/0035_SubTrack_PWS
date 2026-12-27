# SubTrack API (PWS)

REST API untuk mencatat langganan digital dan mengelola patungan. Project Akhir Pengembangan Web Service (PWS) 2026, individu.

Backend ini dikembangkan dari backend [SubTrack PAM](https://github.com/PasyaMaulana/0035_API_SubTrack). Fiturnya mengikuti SRS SubTrack, dengan database PostgreSQL, pemisahan lapisan service dan repository, dokumentasi Swagger, dan deployment ke Vercel.

| | |
|---|---|
| Nama | Pasya Achmadinedja Maulana |
| NIM | 20240140035 |
| Kelas | B |
| Link API (Vercel) | https://0035-sub-track-pws.vercel.app/api/v1/health |
| Web | https://0035-sub-track-pws.vercel.app |
| Swagger UI | https://0035-sub-track-pws.vercel.app/api-docs |
| ERD | https://docs.google.com/document/d/1nYqGeWxZ65W9qmTsE6TQnhc4KEJAezuucp5oO250TkE/edit?usp=sharing |
| Use Case Diagram | https://docs.google.com/document/d/1nYqGeWxZ65W9qmTsE6TQnhc4KEJAezuucp5oO250TkE/edit?usp=sharing |

## Teknologi

| Kebutuhan | Teknologi |
|---|---|
| Server | Node.js, Express 5 |
| Database dan ORM | PostgreSQL, Sequelize, sequelize-cli |
| Validasi | Zod |
| Keamanan | JWT (access dan refresh token), bcrypt |
| Chatbot | Gemini API |
| Frontend | HTML, CSS, JavaScript (tanpa framework) |
| Upload file | Multer, Supabase Storage |
| Rate limiting | express-rate-limit |
| Pengujian | Jest, Supertest |
| Dokumentasi | OpenAPI 3, Swagger UI |
| Deployment | Vercel dan Supabase |

## Struktur

```
src/
  config/        konfigurasi database lokal dan cloud
  routes/        definisi endpoint
  middlewares/   autentikasi, role, validasi, rate limiting, error handler
  controllers/   menerima request dan mengirim response
  services/      logika bisnis
  repositories/  query database
  models/        model Sequelize dan relasi
  validations/   schema Zod
  docs/          dokumen OpenAPI
  utils/         response, token, tanggal, query
database/
  migrations/    migration 6 tabel
  seeders/       data awal
public/
  index.html     halaman web
  css/, fonts/, img/
  js/            api, chat, komponen, dan halaman (pages/)
tests/
  fixtures/      data contoh dan mock database
  unit/          fungsi dan query
  integration/   endpoint lewat Supertest
```

Alur request: routes → middleware → controller → service → repository → model → PostgreSQL.

## Fitur

- Autentikasi: register, login, rotasi refresh token, logout, profil
- Role ADMIN dan USER
- Lima fitur CRUDS: katalog layanan, langganan, pembayaran, grup patungan, anggota grup
- Periode iuran baru dan dashboard sesuai role
- Upload bukti pembayaran (JPG, PNG, PDF maksimal 2 MB) ke Supabase Storage
- Chatbot Asisten SubTrack yang menjawab dari data milik pengguna (hanya membaca)

## Menjalankan di Lokal

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Isi `DB_PASSWORD`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET` di `.env`. Untuk chatbot, isi `GEMINI_API_KEY`. Untuk upload bukti, isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`, lalu buat bucket private `payment-proofs` di Supabase Storage. Setelah itu:

```bash
npx sequelize-cli db:create
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```

- Web: `http://localhost:3000`
- API: `http://localhost:3000/api/v1`
- Swagger UI: `http://localhost:3000/api-docs`

## Pengujian

```bash
npm test                  # semua test
npm run test:unit         # unit test saja
npm run test:integration  # integration test saja
npm run test:coverage     # test beserta laporan coverage
```

Database dan Gemini diganti tiruan (mock), jadi test bisa dijalankan tanpa PostgreSQL dan tanpa memakai kuota Gemini. Route, middleware, controller, service, dan repository yang diuji tetap kode asli.

## Rate Limiting

| Berlaku untuk | Batas |
|---|---|
| Semua endpoint `/api/v1` | 100 request per menit per IP |
| `POST /auth/login` | 10 percobaan gagal per 15 menit per IP |
| `POST /chat` | 10 pesan per menit per akun |

Request yang melewati batas dibalas status 429.

## Deployment

API berjalan di Vercel dengan database PostgreSQL dari Supabase (Vercel Storage).

- Base URL: `https://0035-sub-track-pws.vercel.app/api/v1`
- Environment variable di Vercel: `POSTGRES_URL` (otomatis dari Storage), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES`, `JWT_REFRESH_EXPIRES`, `GEMINI_API_KEY`, `GEMINI_MODEL`, serta `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (otomatis dari Storage)
- Membuat tabel dan data awal di database cloud (isi `POSTGRES_URL` di `.env` lebih dulu):

```bash
npx sequelize-cli db:migrate --env production
npx sequelize-cli db:seed:all --env production
```

## Akun Demo

| Role | Email | Password |
|---|---|---|
| Admin | admin@subtrack.id | Admin123 |
| User | user@subtrack.id | User1234 |

## Penggunaan API

1. Buka [Swagger UI](https://0035-sub-track-pws.vercel.app/api-docs), jalankan `POST /auth/login`, lalu salin `accessToken`.
2. Klik **Authorize** dan tempel tokennya.
3. Jalankan endpoint lain. Di Postman, kirim header `Authorization: Bearer <accessToken>`.

| Metode | Endpoint | Keterangan | Akses |
|---|---|---|---|
| GET | `/health` | Cek server dan database | Publik |
| POST | `/auth/register`, `/auth/login`, `/auth/refresh` | Daftar, login, perbarui token | Publik |
| POST, GET | `/auth/logout`, `/auth/me` | Logout, data akun | Login |
| GET | `/services`, `/services/:id` | Katalog layanan (`?q=`, `?category=`) | Login |
| POST, PUT, DELETE | `/services`, `/services/:id` | Kelola katalog | Admin |
| CRUDS | `/subscriptions` | Langganan (`?q=`, `?status=`) | Pemilik |
| CRUDS | `/subscriptions/:subscriptionId/payments` | Pembayaran (`?q=`, `?month=YYYY-MM`) | Pemilik |
| POST, GET | `/subscriptions/:subscriptionId/payments/:id/proof` | Upload dan lihat bukti (form-data, field `proof`) | Pemilik |
| CRUDS | `/groups` | Grup patungan (`?q=`) | Pemilik |
| POST | `/groups/:id/new-period` | Mulai periode iuran baru | Pemilik |
| CRUDS | `/groups/:groupId/members` | Anggota (`?q=`, `?status=`) | Pemilik |
| GET | `/dashboard` | Ringkasan sesuai role (`?days=`) | Login |
| POST | `/chat` | Tanya Asisten SubTrack | Login |

Format response:

```json
{ "success": true, "message": "...", "data": {} }
{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }
```

Status code: 200, 201, 400 (data tidak valid), 401 (belum login), 403 (role tidak sesuai), 404 (tidak ditemukan), 409 (data bentrok), 429 (terlalu banyak request), 500 (kesalahan server), 503 (chatbot atau penyimpanan file tidak tersedia).

## Progress Mingguan

### Minggu 1: 14 - 20 Desember 2026

- **14 Desember**: setup project, instalasi dependency, contoh environment, dan konfigurasi PostgreSQL.

### Minggu 2: 21 - 27 Desember 2026

- **21 Desember**: migration 6 tabel, model dan relasi, error handler, serta autentikasi JWT dengan rotasi refresh token.
- **23 Desember**: perbaikan parser DECIMAL, seeder, validasi ID, lima fitur CRUDS, periode iuran baru, dashboard, dokumentasi Swagger di `/api-docs`, dan konfigurasi database cloud.
- **24 Desember**: deployment ke Vercel dengan database Supabase, termasuk perbaikan koneksi SSL.
- **27 Desember**:
  - Backend chatbot Asisten SubTrack di `/api/v1/chat` dengan Gemini API.
  - Rate limiting untuk API, login, dan chatbot.
  - Unit test dan integration test dengan Jest dan Supertest.
  - Upload bukti pembayaran dengan Multer dan Supabase Storage.
  - Tampilan web: login, dashboard, langganan, patungan, katalog, dan bubble chat Asisten SubTrack.
