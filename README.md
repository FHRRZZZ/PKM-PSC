# Portal Web & CMS UPTD PSC 119 Kota Depok

Sistem informasi publik dan Content Management System (CMS) untuk **UPTD Public Safety Center (PSC) 119 Dinas Kesehatan Kota Depok**. Aplikasi ini menyediakan informasi layanan kegawatdaruratan medis 24 jam, layanan ambulans, katalog layanan klinik, panduan pertolongan pertama, berita edukasi, serta panel admin terpadu untuk pengelolaan konten.

---

## Fitur Utama

### Halaman Publik
- **Beranda & Hero Slider**: Informasi layanan darurat 119, pencarian layanan, dan statistik layanan.
- **Layanan & Katalog Klinik**: Detail setiap layanan kegawatdaruratan dan layanan klinik secara terpisah, lengkap dengan informasi jadwal dokter, jam operasional, dan struktur organisasi.
- **Panduan & FAQ**: Alur berobat, panduan pertolongan pertama, dan daftar pertanyaan yang sering diajukan.
- **Berita & Galeri Kegiatan**: Artikel edukasi kesehatan, informasi terkini, serta galeri dokumentasi PSC 119.
- **Optimasi SEO & Performa**: Meta tag dinamis per rute, Open Graph, Twitter Card, JSON-LD (`EmergencyService`, `Service`, `NewsArticle`, `FAQPage`), `robots.txt`, serta code-splitting berbasis rute.

### Panel Admin (CMS)
- **Autentikasi & Otorisasi Berbasis Peran**: Login berbasis JWT dengan pemisahan hak akses (`admin` dan `superadmin`).
- **Manajemen Konten**: Pengelolaan Hero, Intro, Layanan, Klinik, Dokter & Jadwal, Berita & Kategori, Galeri, Ulasan, FAQ, dan Kontak.
- **Log Aktivitas**: Pencatatan aktivitas pengelolaan konten oleh admin (khusus `superadmin`).

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React 19, Vite 8, React Router DOM 7, Tailwind CSS 4 |
| Backend | Node.js, Express 5, Sequelize 6, MySQL2 |
| Keamanan & Upload | JSON Web Token (JWT), Bcrypt, Multer, CORS |

---

## Struktur Direktori

```text
PKM_PSC/
├── Backend/
│   ├── config/          # Konfigurasi database & Sequelize
│   ├── controllers/     # Logika endpoint API
│   ├── middleware/      # Autentikasi JWT, otorisasi role, & upload file
│   ├── models/          # Definisi model database Sequelize
│   ├── routes/          # Routing REST API
│   ├── scripts/         # Skrip seeder (admin, demo, klinik)
│   ├── test/            # Unit/integration test backend
│   ├── uploads/         # Direktori penyimpanan media unggahan
│   └── server.js        # Entry point server Express
├── Frontend/
│   ├── public/          # Aset statis (logo, favicon, robots.txt, gambar)
│   ├── src/
│   │   ├── components/  # Komponen UI reusable, layout, & halaman panduan
│   │   ├── context/     # Auth context
│   │   ├── pages/       # Halaman publik & modul CMS admin
│   │   ├── services/    # Klien HTTP API
│   │   └── utils/       # Utilitas SEO & helper lainnya
│   └── vite.config.js   # Konfigurasi build & chunking Vite
└── package.json         # Skrip orkestrasi root (backend & frontend)
```

---

## Prasyarat

- **Node.js** (disarankan versi 20 LTS atau lebih baru)
- **npm**
- **MySQL** / MariaDB aktif (misalnya melalui Laragon atau MySQL Server)

---

## Instalasi & Menjalankan Aplikasi

### 1. Kloning Repositori & Instalasi Dependensi

Dari direktori root repositori:

```bash
npm install
npm install --prefix Backend
npm install --prefix Frontend
```

### 2. Konfigurasi Environment Backend

Salin berkas contoh environment dan sesuaikan kredensial MySQL, `JWT_SECRET`,
serta `CORS_ORIGINS` (gunakan origin frontend yang tepat; pisahkan beberapa origin
dengan koma):

```bash
cp Backend/.env.example Backend/.env
```

Pastikan database MySQL yang namanya sesuai dengan `DB_NAME` pada `Backend/.env` sudah dibuat.

### 3. Inisialisasi Data Awal (Opsional)

Untuk membuat akun `superadmin` pertama dan mengisi data awal:

```bash
npm run seed:admin --prefix Backend
npm run seed:demo --prefix Backend
npm run seed:clinics --prefix Backend
```

`seed:admin` membaca variabel `ADMIN_USERNAME`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` dari `Backend/.env` tanpa menimpa akun yang sudah ada.

### 4. Menjalankan Mode Development

Jalankan backend dan frontend secara bersamaan dari root:

```bash
npm run dev
```

Atau jalankan secara terpisah:

```bash
npm run backend    # Server Express (default: http://localhost:5000)
npm run frontend   # Vite dev server (default: http://localhost:5173)
```

---

## Build & Produksi

Untuk membuat build produksi frontend dan meninjaunya secara lokal:

```bash
npm run build
npm start
```

- `npm run build`: Menghasilkan berkas statis teroptimasi di `Frontend/dist`.
- `npm start`: Menjalankan server produksi backend dan `vite preview` frontend secara bersamaan.

---

## Perintah Lainnya

| Perintah | Keterangan |
|---|---|
| `npm run lint --prefix Frontend` | Menjalankan pemeriksaan ESLint pada kode frontend |
| `npm test --prefix Backend` | Menjalankan pengujian backend (`node --test`) |
| `npm run preview --prefix Frontend` | Meninjau hasil build produksi frontend pada port `4173` |

---

## Ringkasan Endpoint API

Pemeriksaan kesehatan server tersedia pada `GET /api/health`.

| Resource | Akses Publik | Akses Admin (HttpOnly Session Cookie) |
|---|---|---|
| Auth | `POST /api/auth/login` | `GET /api/auth/me` |
| Akun Admin | - | `GET`, `POST`, `PUT`, `DELETE /api/admins` (khusus `superadmin`) |
| Berita & Kategori | `GET /api/berita`, `GET /api/berita/slug/:slug`, `GET /api/berita/kategori` | `GET /api/berita/admin`, `POST`, `PUT`, `DELETE /api/berita` |
| Layanan & Klinik | `GET /api/layanan`, `GET /api/layanan/slug/:slug` | `GET /api/layanan/admin`, `POST`, `PUT`, `DELETE /api/layanan` |
| FAQ | `GET /api/faq` | `GET /api/faq/admin`, `POST`, `PUT`, `DELETE /api/faq` |
| Kontak | `GET /api/kontak` | `POST`, `PUT`, `DELETE /api/kontak` |
