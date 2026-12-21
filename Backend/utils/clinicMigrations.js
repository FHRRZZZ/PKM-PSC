async function ensureAlurBerobatKategori(sequelize) {
    const [categoryColumns] = await sequelize.query('SHOW COLUMNS FROM kategori_alur_berobat');
    const categoryByName = new Map(categoryColumns.map((column) => [column.Field, column]));
    const needsCategoryBackfill =
        !categoryByName.has('judul') ||
        !categoryByName.has('deskripsi') ||
        categoryByName.get('judul').Null === 'YES' ||
        categoryByName.get('deskripsi').Null === 'YES';

    if (!categoryByName.has('judul')) {
        await sequelize.query('ALTER TABLE kategori_alur_berobat ADD COLUMN judul VARCHAR(200) NULL');
    }
    if (!categoryByName.has('deskripsi')) {
        await sequelize.query('ALTER TABLE kategori_alur_berobat ADD COLUMN deskripsi TEXT NULL');
    }
    if (needsCategoryBackfill) {
        await sequelize.query(`
            UPDATE kategori_alur_berobat
            SET judul = COALESCE(judul, nama),
                deskripsi = COALESCE(deskripsi, '')
        `);
        await sequelize.query('ALTER TABLE kategori_alur_berobat MODIFY judul VARCHAR(200) NOT NULL');
        await sequelize.query('ALTER TABLE kategori_alur_berobat MODIFY deskripsi TEXT NOT NULL');
    }

    const [columns] = await sequelize.query('SHOW COLUMNS FROM alur_berobat');
    const names = new Set(columns.map((column) => column.Field));
    if (!names.has('klinik_id')) {
        await sequelize.query('ALTER TABLE alur_berobat ADD COLUMN klinik_id INT UNSIGNED NULL');
    }
    await sequelize.query('UPDATE alur_berobat SET klinik_id = 1 WHERE klinik_id IS NULL');

    if (!names.has('kategori_id')) {
        await sequelize.query('ALTER TABLE alur_berobat ADD COLUMN kategori_id INT UNSIGNED NULL');
    }
    await sequelize.query(`
        INSERT INTO kategori_alur_berobat (klinik_id, nama, judul, deskripsi)
        SELECT DISTINCT alur.klinik_id, 'Umum', 'Alur Berobat Umum', 'Informasi alur berobat umum.'
        FROM alur_berobat alur
        LEFT JOIN kategori_alur_berobat kategori
            ON kategori.klinik_id = alur.klinik_id AND kategori.nama = 'Umum'
        WHERE alur.kategori_id IS NULL AND kategori.id IS NULL
    `);
    await sequelize.query(`
        UPDATE alur_berobat alur
        JOIN kategori_alur_berobat kategori
            ON kategori.klinik_id = alur.klinik_id AND kategori.nama = 'Umum'
        SET alur.kategori_id = kategori.id
        WHERE alur.kategori_id IS NULL
    `);
    await sequelize.query('ALTER TABLE alur_berobat MODIFY kategori_id INT UNSIGNED NOT NULL');

    const [foreignKeys] = await sequelize.query(`
        SELECT CONSTRAINT_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'alur_berobat'
            AND COLUMN_NAME = 'kategori_id'
            AND REFERENCED_TABLE_NAME = 'kategori_alur_berobat'
    `);
    if (foreignKeys.length === 0) {
        await sequelize.query(`
            ALTER TABLE alur_berobat
            ADD CONSTRAINT fk_alur_berobat_kategori
            FOREIGN KEY (kategori_id) REFERENCES kategori_alur_berobat(id)
            ON UPDATE CASCADE ON DELETE RESTRICT
        `);
    }
}

async function ensureStrukturUnit(sequelize) {
    const [columns] = await sequelize.query('SHOW COLUMNS FROM struktur_organisasi');
    const byName = new Map(columns.map((column) => [column.Field, column]));

    if (!byName.has('tipe')) {
        await sequelize.query(
            "ALTER TABLE struktur_organisasi ADD COLUMN tipe VARCHAR(20) NOT NULL DEFAULT 'anggota'"
        );
    }
    if (byName.has('jabatan') && byName.get('jabatan').Null === 'NO') {
        await sequelize.query(
            'ALTER TABLE struktur_organisasi MODIFY jabatan VARCHAR(150) NULL'
        );
    }
}

async function ensureDokterProfil(sequelize) {
    const [columns] = await sequelize.query('SHOW COLUMNS FROM dokter');
    const names = new Set(columns.map((column) => column.Field));
    if (!names.has('lulusan')) {
        await sequelize.query("ALTER TABLE dokter ADD COLUMN lulusan TEXT NULL COMMENT 'Riwayat pendidikan / lulusan dokter'");
    }
    if (!names.has('pelatihan')) {
        await sequelize.query("ALTER TABLE dokter ADD COLUMN pelatihan TEXT NULL COMMENT 'Riwayat pelatihan dokter, satu per baris'");
    }
}

async function ensureJadwalPraktikSchema(sequelize) {
    const [columns] = await sequelize.query('SHOW COLUMNS FROM jadwal_praktik');
    const names = new Set(columns.map((column) => column.Field));
    const missingColumns = [
        ['kuota_pasien', 'INT NULL'],
        ['status_libur', 'TINYINT(1) NOT NULL DEFAULT 0'],
        ['catatan', 'VARCHAR(255) NULL']
    ];

    for (const [name, definition] of missingColumns) {
        if (!names.has(name)) {
            await sequelize.query(`ALTER TABLE jadwal_praktik ADD COLUMN ${name} ${definition}`);
        }
    }
}

module.exports = {
    ensureAlurBerobatKategori,
    ensureJadwalPraktikSchema,
    ensureStrukturUnit,
    ensureDokterProfil
};
