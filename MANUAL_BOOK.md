# MANUAL BOOK — CMS PSC 119 Dinkes Kota Depok

Panduan penggunaan untuk operator/admin website. Login melalui
`http://<domain>/portal-psc-119` menggunakan akun admin.

---

## 1. Login & Dasbor

1. Buka halaman portal admin, masukkan username & password.
2. Dasbor menampilkan ringkasan konten. Klik menu di sidebar kiri.

> Role **superadmin** memiliki akses penuh termasuk Log Aktivitas & Manajemen Admin.

---

## 2. Mengelola Layanan (Ambulans & Klinik)

Menu **Layanan**:

1. Klik **+ Tambah Layanan**, isi nama, deskripsi, dan tarif (opsional).
2. Foto: **wajib JPG/JPEG, maksimal 5 MB** — bila file bukan JPG akan muncul
   alert peringatan dan file ditolak.
3. Aktifkan toggle "Aktifkan tarif" bila ingin tarif tampil publik.
4. Tombol ← → mengatur urutan tampil; **Edit** / **Hapus** tersedia pada kartu.

---

## 3. Klinik

### 3.1 Profil Klinik

Menu **Klinik > Profil Klinik**: isi nama, deskripsi, kontak, alamat, pilih
layanan yang tersedia, akreditasi, dan izin operasional. Klik **Simpan Profil**.

### 3.2 Jam Operasional

Menu **Klinik > Jam Operasional**: tambah/edit jam per hari. Centang
"Klinik tutup" bila tutup. Badge "Hari ini" dan status "Buka/Tutup" tampil
otomatis di website.

### 3.3 Dokter & Jadwal Praktik (Upgrade Baru)

Menu **Klinik > Dokter & Jadwal Praktik** — dua tab:

**Tab Dokter**: tambah/edit dokter (nama, spesialisasi, No. STR, foto JPG/JPEG).

**Tab Jadwal Praktik** (fleksibel, multi-hari): pilih dokter, **centang satu
atau beberapa hari sekaligus** (atau pakai preset cepat seperti "Senin–Jumat"),
lalu jam mulai/selesai, ruang, lalu:

- **Kuota Pasien** (opsional): jumlah pasien maksimal per sesi.
- **Catatan** (opsional): keterangan tambahan.
- **Dokter libur / cuti**: aktifkan bila dokter berhalangan; jadwal ditandai
  badge **Libur** dan di website publik tampil "Dokter libur".
- **Aktif**: jadwal nonaktif tidak tampil di website.
- **Multi-hari**: bila beberapa hari dicentang, sistem otomatis membuat
  jadwal terpisah untuk setiap hari dengan jam yang sama — tidak perlu
  input satu per satu. Mengedit baris jadwal hanya mengubah hari itu saja.

### 3.4 Rincian Tarif (Fitur Baru)

Menu **Klinik > Rincian Tarif**:

1. **Tambah kategori** (mis. Konsultasi, Tindakan, Laboratorium) di panel kiri.
2. Pilih kategori, lalu **tambah item tarif** (nama, tarif angka, satuan).
3. **Upload otomatis via Excel**:
   - Klik "Unduh template Excel" di panel atas.
   - Isi: kolom A = Kategori, B = Nama Item, C = Tarif (angka), D = Satuan.
   - Kategori baru otomatis dibuat bila belum ada.
   - Pilih file (.xlsx/.xls/.csv, maks 2 MB) → klik **Import Excel**.
   - Laporan sukses/gagal per baris tampil setelah proses.
4. Hasil tarif tampil publik di halaman **Layanan** (tabel per kategori).

### 3.5 Alur Berobat

Menu **Klinik > Alur Berobat**: kelola langkah per **kategori alur** (tombol
"Kelola Kategori"). Urutan kecil tampil lebih dulu.

### 3.6 Struktur Organisasi

Menu **Klinik > Struktur Organisasi**: tambah pengurus (nama, jabatan, foto
JPG/JPEG, atasan langsung via parent untuk struktur bertingkat).

---

## 4. Berita, FAQ, Galeri, Hero, Intro

- **Berita**: tambah/edit artikel + foto JPG/JPEG, status draft/terbit.
- **FAQ**: pasangan pertanyaan–jawaban.
- **Galeri PSC**: unggah foto kegiatan (JPG/JPEG) dengan judul & deskripsi.
- **Banner Awal (Hero)** & **Intro**: gambar background JPG/JPEG + teks.

> Semua unggahan gambar di seluruh CMS **hanya menerima JPG/JPEG**; file lain
> ditolak dengan alert peringatan.

---

## 5. Ulasan (Review)

Menu **Ulasan**:

1. Isi **Nama Lengkap** dan **Teks Ulasan** (wajib).
2. Lengkapi rating (1–5), lokasi, tag layanan, jumlah apresiasi.
3. Isi **Balasan PSC 119** bila ingin menampilkan tanggapan resmi.
4. Status: **draft** (belum tampil), **terbit** (tampil di landing page),
   **arsip** (disimpan, tidak tampil).
5. **Seleksi cepat tanpa buka form**: di setiap kartu ulasan tersedia tombol
   **“Tampilkan di Landing Page”** / **“Sembunyikan”** — klik sekali untuk
   menyetujui/menyembunyikan ulasan. Ulasan dari pengunjung ditandai label
   **“Baru · dari pengunjung”** dan status “Menunggu seleksi”.
6. Bila input mengandung kode HTML/script, muncul **alert peringatan** dan
   input dibersihkan otomatis sebelum disimpan.
5. Bila input mengandung kode HTML/script, muncul **alert peringatan** dan
   input dibersihkan otomatis sebelum disimpan.

Nama pengulas otomatis di-masking di halaman publik (contoh: "Ibu R\*\*\*").

### 5.1 Form Ulasan dari Pengunjung (Landing Page)
Di bagian **Survey Kepuasan Masyarakat** pada landing page (`/`) tersedia
form **"Tulis Ulasan Anda"** yang bisa diisi masyarakat secara langsung:

- Pengunjung mengisi nama (opsional dijaga kerahasiaan — otomatis di-masking),
  lokasi/kelurahan, rating 1–5, dan isi ulasan (maks. 2000 karakter).
- Ulasan masuk dengan status **draft** — belum tampil publik sampai admin
  menyetujuinya di menu **Ulasan** (ubah status menjadi **terbit**).
- Input disanitasi otomatis; bila mengandung kode HTML/script muncul
  **alert peringatan**.
- Endpoint: `POST /api/ulasan/publik` (tanpa login).

---

## 6. Log Aktivitas (Superadmin)

Menu **Log Aktivitas** mencatat setiap aksi admin: metode, path, status HTTP,
waktu, dan alamat IP. Gunakan untuk audit.

---

## 7. Halaman Publik

| Halaman        | Isi                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `/`            | Landing page: hero, intro, layanan, ulasan warga, kontak                                                                  |
| `/layanan`     | Daftar & detail layanan + tabel **rincian tarif** per kategori                                                            |
| `/berita`      | Daftar & detail berita                                                                                                    |
| `/tentang/...` | Profil klinik, jam operasional, dokter & jadwal (termasuk tanda libur & kuota), struktur organisasi, alur berobat, galeri |
| `/panduan`     | Panduan/FAQ publik                                                                                                        |

---

## 8. Masalah Umum

| Masalah                                       | Solusi                                                |
| --------------------------------------------- | ----------------------------------------------------- |
| "Foto harus berformat JPG atau JPEG"          | Konversi foto ke .jpg sebelum unggah                  |
| "Ukuran foto maksimal 5 MB"                   | Kompres foto terlebih dahulu                          |
| "File harus berformat .xlsx, .xls, atau .csv" | Gunakan template Excel yang disediakan                |
| Import Excel gagal per baris                  | Pastikan kolom Tarif berupa angka tanpa teks tambahan |
| Sesi berakhir / 401                           | Login ulang                                           |
