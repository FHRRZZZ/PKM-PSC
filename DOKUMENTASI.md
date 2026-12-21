# DOKUMENTASI WEBSITE UPTD PSC 119 Dinas Kesehatan Kota Depok

Versi: Revisi Hasil Sosialisasi — 6 Desember 2026

Website ini terdiri dari **Backend** (Node.js + Express + Sequelize + MySQL) dan
**Frontend** (React + Vite + Tailwind CSS), serta halaman publik untuk masyarakat.

---

## 1. Persiapan & Instalasi

### 1.1 Kebutuhan Sistem

- Node.js >= 18
- MySQL 5.7+ / MariaDB 10.3+
- Laragon / XAMPP (opsional, untuk local development)

### 1.2 Instalasi Backend

```bash
cd Backend
npm install
# salin konfigurasi
copy .env.example .env
# isi .env: DB_NAME, DB_USERNAME, DB_PASSWORD, DB_HOST, PORT, JWT_SECRET, CORS_ORIGINS
npm run seed:admin     # buat akun admin pertama
npm run dev            # jalankan di http://localhost:5000
```

### 1.3 Instalasi Frontend

```bash
cd Frontend
npm install
# buat .env: VITE_API_URL=http://localhost:5000
npm run dev            # jalankan di http://localhost:5173
npm run build          # build produksi ke folder dist/
```

---

## 2. Struktur Proyek

```
PKM_PSC/
├── Backend/
│   ├── config/db.js          # koneksi database (Sequelize)
│   ├── controllers/          # logika tiap modul (berita, layanan, tarif, ulasan, klinik, dll.)
│   ├── middleware/protect.js # autentikasi JWT + role (admin/superadmin)
│   ├── middleware/upload.js  # multer: upload foto JPG/JPEG & file Excel
│   ├── models/               # definisi tabel (Sequelize)
│   ├── routes/               # endpoint API per modul
│   ├── scripts/              # seeder data awal
│   ├── utils/                # helper (api, sanitasi input, migrasi)
│   └── server.js             # entry point + migrasi otomatis
└── Frontend/
    ├── src/api/              # klien HTTP tiap modul
    ├── src/pages/            # halaman admin & publik
    ├── src/components/       # komponen UI bersama
    └── src/utils/validation.js # sanitasi + validasi file gambar
```

---

## 3. Endpoint API Utama

Semua endpoint berawalan `/api`. Login admin (`POST /api/auth/login`) membuat
cookie sesi `HttpOnly`; browser menggunakan cookie itu untuk endpoint admin.
Operasi yang mengubah data juga memerlukan token CSRF yang dikelola frontend.

| Modul            | Endpoint                            | Keterangan                                                      |
| ---------------- | ----------------------------------- | --------------------------------------------------------------- |
| Auth             | `POST /api/auth/login`              | login admin                                                     |
| Layanan          | `GET/POST/PUT/DELETE /api/layanan`  | layanan ambulans & klinik                                       |
| Klinik           | `GET/POST/PUT/DELETE /api/klinik/*` | profil, jam operasional, dokter, jadwal, struktur, alur berobat |
| Ulasan           | `GET/POST/PUT/DELETE /api/ulasan`   | ulasan publik (masking nama) & CMS admin                        |
| **Tarif (baru)** | `GET /api/tarif/kategori`           | daftar kategori tarif (publik)                                  |
|                  | `GET /api/tarif/item`               | daftar item tarif (publik)                                      |
|                  | `POST /api/tarif/kategori`          | tambah kategori tarif                                           |
|                  | `POST /api/tarif/item`              | tambah item tarif                                               |
|                  | `GET /api/tarif/template`           | unduh template Excel tarif                                      |
|                  | `POST /api/tarif/upload-excel`      | upload tarif otomatis dari Excel                                |

---

## 4. Fitur Revisi Hasil Sosialisasi

### 4.1 Upgrade Jadwal Dokter

Tabel `jadwal_praktik` kini memiliki 3 kolom baru:

- `kuota_pasien` (INT) — kuota pasien per sesi.
- `status_libur` (BOOLEAN) — tanda dokter libur/cuti; ditampilkan sebagai badge "Libur" di CMS dan "Dokter libur" di website publik.
- `catatan` (VARCHAR 255) — keterangan tambahan.

Form di menu **Admin > Klinik > Dokter & Jadwal Praktik** sudah memiliki
input Kuota Pasien, Catatan, dan toggle "Dokter libur / cuti".

### 4.2 Form Ulasan / Review

Halaman **Admin > Ulasan** menyediakan form tambah/edit ulasan dengan:

- validasi wajib isi (nama lengkap & teks),
- sanitasi otomatis + **alert peringatan** bila input mengandung kode HTML/script,
- rating 1–5, tag layanan, balasan PSC 119, status (draft/terbit/arsip).
  Nama pengulas otomatis di-masking saat tampil di landing page publik.

### 4.3 Kategori Rincian Tarif

Fitur baru: halaman **Admin > Klinik > Rincian Tarif** (`/admin/tarif`).

- Kelola **kategori tarif** (mis. Konsultasi, Tindakan, Laboratorium).
- Kelola **item tarif** per kategori (nama, tarif, satuan).
- Rincian tarif tampil publik pada halaman detail layanan (`/layanan/:slug`).

### 4.4 Upload Tarif Otomatis (Excel)

Pada halaman Rincian Tarif:

1. Unduh template (`/api/tarif/template`).
2. Isi kolom: `Kategori | Nama Item | Tarif | Satuan`.
3. Pilih file `.xlsx/.xls/.csv` lalu klik **Import Excel**.
   Kategori baru dibuat otomatis bila belum ada; laporan jumlah baris sukses/gagal
   ditampilkan setelah import.

### 4.5 Format Gambar Harus JPEG/JPG

- Semua input foto (layanan, berita, galeri, hero, intro, profil klinik, dokter,
  struktur) kini hanya menerima **JPG/JPEG**.
- Frontend: filter `accept=".jpg,.jpeg"` + `validateImageFile()` dengan
  **alert peringatan** bila file bukan JPG atau lebih dari 5 MB.
- Backend: filter multer hanya menerima mimetype `image/jpeg` dengan ekstensi
  `.jpg/.jpeg`.

### 4.6 Sanitasi Input + Notifikasi Alert

- Backend: middleware global `sanitizeRequest` membuang tag HTML, karakter
  kontrol, dan protokol berbahaya (`javascript:`, `data:`) dari semua body JSON.
- Frontend: util `sanitizeForm()` membersihkan input teks dan menampilkan
  **`window.alert` peringatan** kapan pun input berbahaya terdeteksi dan
  dibersihkan. Diterapkan pada form ulasan, alur berobat, profil klinik,
  dokter/jadwal, layanan, dan tarif.

### 4.7 Dokumentasi & Manual Book

- Dokumen ini (`DOKUMENTASI.md`) merangkum instalasi, struktur, API, dan fitur.
- Panduan pemakaian per fitur untuk operator: lihat `MANUAL_BOOK.md`.

---

## 5. Keamanan

1. Autentikasi JWT dengan role (`admin`, `superadmin`).
2. Password di-hash bcrypt; login dibatasi rate limit.
3. Semua input disanitasi dua lapis (frontend & backend).
4. Upload file dibatasi tipe & ukuran (foto JPG ≤ 5 MB, Excel ≤ 2 MB).
5. Semua aktivitas admin tercatat di Log Aktivitas (`/api/activity-logs`).
6. Backend API dan Vite development server mengirim security headers dasar.
   API memakai CSP ketat yang tidak mengizinkan resource; frontend memakai CSP
   enforced tanpa `unsafe-inline` atau wildcard source. Gambar frontend dibatasi
   ke origin aplikasi/backend lokal serta `data:`/`blob:` untuk pratinjau lokal;
   tambahkan hostname spesifik ke allowlist jika domain gambar eksternal digunakan.
7. Font Plus Jakarta Sans disajikan dari aset frontend lokal, bukan stylesheet
   Google Fonts eksternal.
8. Field multipart disanitasi setelah Multer mem-parsing request. Sanitasi bukan
   pengganti validasi bisnis atau query terparameterisasi untuk mencegah SQL injection.

## 6. Build & Deploy

```bash
# backend
cd Backend && npm start          # port 5000
# frontend
cd Frontend && npm run build     # hasil di Frontend/dist
```

Sajikan `Frontend/dist` lewat Nginx/Apache, arahkan proxy `/api` dan `/uploads`
ke backend. Vite dev server sudah menyediakan fallback SPA dan security headers
untuk pengujian lokal. Karena `Frontend/dist` disajikan oleh web server saat
production, pasang header yang sama pada konfigurasi Nginx/Apache; HSTS hanya
aktif melalui HTTPS production. Jika TLS berakhir di reverse proxy, atur HSTS
di proxy tersebut karena backend tidak mempercayai forwarded-proto secara default.
