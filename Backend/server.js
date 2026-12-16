const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { sequelize } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const beritaRoutes = require('./routes/beritaRoutes');
const faqRoutes = require('./routes/faqRoutes');
const kontakRoutes = require('./routes/kontakRoutes');
const layananRoutes = require('./routes/layananRoutes');
const klinikRoutes = require('./routes/klinikRoutes');
const heroRoutes = require('./routes/heroRoutes');
const homepageIntroRoutes = require('./routes/homepageIntroRoutes');
const activityRoutes = require('./routes/activityRoutes');
const galeriPscRoutes = require('./routes/galeriPscRoutes');
const ulasanRoutes = require('./routes/ulasanRoutes');
const tarifRoutes = require('./routes/tarifRoutes');
const Ulasan = require('./models/Ulasan');
const ActivityLog = require('./models/ActivityLog');
const { ensureAlurBerobatKategori, ensureStrukturUnit, ensureDokterProfil } = require('./utils/clinicMigrations');
const { dropRemovedHeroColumns } = require('./utils/heroMigrations');
const { sanitizeRequest } = require('./utils/inputSanitizer');
const { ensureHomepageIntroSchema } = require('./utils/homepageIntroMigrations');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
// Sanitasi semua input JSON/urlencoded (buang tag HTML/script, karakter kontrol)
app.use(sanitizeRequest);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Catat request admin setelah middleware proteksi selesai mengisi req.user.
// Logging dilakukan saat response selesai agar status HTTP ikut tersimpan.
app.use((req, res, next) => {
    res.on('finish', () => {
        if (!req.user || req.path === '/api/activity-logs' || req.method === 'OPTIONS') return;
        ActivityLog.create({
            admin_id: req.user.id,
            admin_username: req.user.username,
            admin_role: req.user.role,
            action: req.method === 'GET' ? 'VIEW' : req.method,
            method: req.method,
            path: req.path,
            status: res.statusCode,
            ip_address: req.ip,
        }).catch((error) => console.error('Activity log failed:', error.message));
    });
    next();
});

app.use('/api/auth', authRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/berita', beritaRoutes);
app.use('/api/faq', faqRoutes);
app.use('/api/kontak', kontakRoutes);
app.use('/api/layanan', layananRoutes);
app.use('/api/klinik', klinikRoutes);
app.use('/api/hero', heroRoutes);
app.use('/api/homepage-intro', homepageIntroRoutes);
app.use('/api/activity-logs', activityRoutes);
app.use('/api/galeri-psc', galeriPscRoutes);
app.use('/api/ulasan', ulasanRoutes);
app.use('/api/tarif', tarifRoutes);

app.get('/api/health', (req, res) => {
    return res.status(200).json({ status: 'ok' });
});

app.use((req, res) => {
    return res.status(404).json({ message: 'Endpoint not found' });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    const status = Number(error.status || error.statusCode);
    if (status >= 400 && status < 500) {
        return res.status(status).json({ message: 'Invalid request body' });
    }
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            const isExcel = error.field === 'file';
            return res.status(413).json({ message: isExcel ? 'Ukuran file Excel maksimal 2 MB' : 'Ukuran foto maksimal 5 MB' });
        }
        if (error.field === 'file') return res.status(400).json({ message: 'File harus berformat .xlsx, .xls, atau .csv' });
        return res.status(400).json({ message: 'Foto harus berformat JPG atau JPEG' });
    }
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
});

async function startServer() {
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    await sequelize.sync();
    const [ulasanColumns] = await sequelize.query('SHOW COLUMNS FROM ulasan');
    if (ulasanColumns.some((column) => column.Field === 'nama_tampil')) {
        await sequelize.query('ALTER TABLE ulasan DROP COLUMN nama_tampil');
    }
    if (!ulasanColumns.some((column) => column.Field === 'apresiasi_pengunjung')) {
        await sequelize.query('ALTER TABLE ulasan ADD COLUMN apresiasi_pengunjung INT NOT NULL DEFAULT 0');
    }
    const ulasanAwal = [
        {
            nama_lengkap: 'Ibu Rahmawati',
            lokasi: 'Pancoran Mas',
            rating: 5,
            teks: 'Masya Allah terima kasih banyak PSC 119 Depok! Tadi malam bapak tiba-tiba sesak nafas parah, telepon 119 langsung diangkat tanpa nada tunggu. Dalam 12 menit ambulans dan dokter sudah tiba di rumah kami. Pelayanan sangat ramah dan benar-benar GRATIS tanpa dipungut biaya apapun!',
            tag: 'Rujukan ke RSUD KISA',
            jumlah_apresiasi: 142,
            balasan: 'Sama-sama Ibu Rahmawati. Semoga bapak lekas pulih dan sehat selalu. Tim medis PSC 119 senantiasa siap siaga untuk kesehatan warga Depok kapan pun dibutuhkan. Salam sehat!',
            warna_biru: false,
            status: 'terbit',
            urutan: 0,
        },
        {
            nama_lengkap: 'Pak Budi Santoso',
            lokasi: 'Sawangan',
            rating: 5,
            teks: 'Waktu ada kecelakaan motor di jalan Raya Sawangan, saya langsung telepon 119. Operatornya sangat tenang dan membimbing cara pertolongan pertama sebelum petugas tiba agar korban tidak dipindahkan sembarangan. Ambulans datang cepat, tindakan evakuasi profesional dan hati-hati. Bangga sama Dinkes Depok!',
            tag: 'Evakuasi Trauma',
            jumlah_apresiasi: 98,
            balasan: 'Terima kasih Pak Budi Santoso sudah mau bekerja sama membantu pelaporan perihal kecelakaan lalu lintas. Jangan ragu menghubungi kami untuk kondisi gawat darurat. Kami selalu siaga 24 jam. Jaga keselamatan selalu.',
            warna_biru: true,
            status: 'terbit',
            urutan: 1,
        },
    ];
    for (const ulasan of ulasanAwal) {
        await Ulasan.findOrCreate({
            where: { nama_lengkap: ulasan.nama_lengkap },
            defaults: ulasan,
        });
    }
    const [layananTypeColumns] = await sequelize.query('SHOW COLUMNS FROM layanan');
    if (!layananTypeColumns.some((column) => column.Field === 'jenis')) {
        await sequelize.query("ALTER TABLE layanan ADD COLUMN jenis VARCHAR(20) NOT NULL DEFAULT 'ambulans'");
    }
    const [layananColumns] = await sequelize.query('SHOW COLUMNS FROM layanan');
    const layananNames = new Set(layananColumns.map((column) => column.Field));
    const layananMetadata = [
        ['akreditasi', 'VARCHAR(150) NULL'],
        ['akreditasi_tahun', 'VARCHAR(10) NULL'],
        ['izin_operasional_nomor', 'VARCHAR(150) NULL'],
        ['izin_operasional_penerbit', 'VARCHAR(150) NULL'],
        ['izin_operasional_file', 'VARCHAR(255) NULL'],
    ];
    for (const [name, definition] of layananMetadata) {
        if (!layananNames.has(name)) await sequelize.query(`ALTER TABLE layanan ADD COLUMN ${name} ${definition}`);
    }
    const [activityColumns] = await sequelize.query('SHOW COLUMNS FROM ActivityLog');
    if (!activityColumns.some((column) => column.Field === 'admin_role')) {
        await sequelize.query("ALTER TABLE ActivityLog ADD COLUMN admin_role VARCHAR(20) NOT NULL DEFAULT 'admin'");
        await sequelize.query("UPDATE ActivityLog l JOIN Admin a ON a.id = l.admin_id SET l.admin_role = a.role");
    }
    // Menambahkan metadata katalog klinik pada database lama tanpa menghapus data.
    const [columns] = await sequelize.query('SHOW COLUMNS FROM klinik_profile');
    const names = new Set(columns.map((column) => column.Field));
    if (!names.has('slug')) await sequelize.query('ALTER TABLE klinik_profile ADD COLUMN slug VARCHAR(180) NULL');
    if (!names.has('is_active')) await sequelize.query('ALTER TABLE klinik_profile ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1');
    await sequelize.query("UPDATE klinik_profile SET slug = 'klinik-psc-119' WHERE id = 1 AND (slug IS NULL OR slug = '')");
    for (const table of ['jam_operasional', 'dokter', 'jadwal_praktik', 'struktur_organisasi', 'alur_berobat']) {
        const [childColumns] = await sequelize.query(`SHOW COLUMNS FROM ${table}`);
        if (!childColumns.some((column) => column.Field === 'klinik_id')) {
            await sequelize.query(`ALTER TABLE ${table} ADD COLUMN klinik_id INT UNSIGNED NULL`);
        }
        await sequelize.query(`UPDATE ${table} SET klinik_id = 1 WHERE klinik_id IS NULL`);
    }
    await ensureStrukturUnit(sequelize);
    await ensureDokterProfil(sequelize);
    // Tabel kategori & item rincian tarif (fitur revisi web) sudah dibuat oleh sync() di atas
    await ensureAlurBerobatKategori(sequelize);
    await ensureHomepageIntroSchema(sequelize);
    await dropRemovedHeroColumns(sequelize);
    console.log('Database synchronized successfully.');

    return app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error('Unable to start the server:', error);
        process.exitCode = 1;
    });
}

module.exports = { app, startServer };
