const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

// ==================== PROFIL KLINIK ====================
const KlinikProfile = sequelize.define('KlinikProfile', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    nama: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    slug: {
        type: DataTypes.STRING(180),
        allowNull: true
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    melayani: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Keterangan siapa saja yang dilayani'
    },
    alamat: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    telepon: {
        type: DataTypes.STRING(30),
        allowNull: true
    },
    whatsapp: {
        type: DataTypes.STRING(30),
        allowNull: true
    },
    email: {
        type: DataTypes.STRING(150),
        allowNull: true
    },
    maps_embed: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'URL embed Google Maps'
    },
    akreditasi: {
        type: DataTypes.STRING(150),
        allowNull: true,
        comment: 'Status akreditasi klinik'
    },
    akreditasi_tahun: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    izin_operasional_nomor: {
        type: DataTypes.STRING(150),
        allowNull: true
    },
    izin_operasional_penerbit: {
        type: DataTypes.STRING(150),
        allowNull: true
    },
    izin_operasional_file: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    foto: {
        type: DataTypes.STRING(255),
        allowNull: true
    }
}, {
    tableName: 'klinik_profile',
    timestamps: false
});

// ==================== JAM OPERASIONAL ====================
const JamOperasional = sequelize.define('JamOperasional', {
    klinik_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    hari: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    jam_buka: {
        type: DataTypes.TIME,
        allowNull: true
    },
    jam_tutup: {
        type: DataTypes.TIME,
        allowNull: true
    },
    is_tutup: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    keterangan: {
        type: DataTypes.STRING(255),
        allowNull: true
    }
}, {
    tableName: 'jam_operasional',
    timestamps: false
});

// ==================== DOKTER ====================
const Dokter = sequelize.define('Dokter', {
    klinik_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    nama: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    spesialisasi: {
        type: DataTypes.STRING(150),
        allowNull: true
    },
    no_str: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    lulusan: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Riwayat pendidikan / lulusan dokter, tiap baris satu riwayat'
    },
    pelatihan: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Riwayat pelatihan dokter, tiap baris satu pelatihan (bisa lebih dari satu)'
    },
    foto: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    tableName: 'dokter',
    timestamps: false
});

// ==================== JADWAL PRAKTIK ====================
const JadwalPraktik = sequelize.define('JadwalPraktik', {
    klinik_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    dokter_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: Dokter, key: 'id' },
        onDelete: 'CASCADE'
    },
    hari: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    jam_mulai: {
        type: DataTypes.TIME,
        allowNull: false
    },
    jam_selesai: {
        type: DataTypes.TIME,
        allowNull: false
    },
    ruang: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    kuota_pasien: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Kuota pasien per sesi jadwal'
    },
    status_libur: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Flag libur/cuti dokter pada jadwal ini'
    },
    catatan: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    tableName: 'jadwal_praktik',
    timestamps: false
});

Dokter.hasMany(JadwalPraktik, { foreignKey: 'dokter_id', as: 'jadwal' });
JadwalPraktik.belongsTo(Dokter, { foreignKey: 'dokter_id', as: 'dokter' });

// ==================== STRUKTUR ORGANISASI ====================
const StrukturOrganisasi = sequelize.define('StrukturOrganisasi', {
    klinik_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    nama: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    tipe: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'anggota'
    },
    jabatan: {
        type: DataTypes.STRING(150),
        allowNull: true
    },
    foto: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    parent_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        comment: 'Atasan langsung untuk struktur bertingkat'
    },
    urutan: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    tableName: 'struktur_organisasi',
    timestamps: false
});

// ==================== KATEGORI ALUR BEROBAT ====================
const KategoriAlurBerobat = sequelize.define('KategoriAlurBerobat', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    klinik_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    nama: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    judul: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: false
    }
}, {
    tableName: 'kategori_alur_berobat',
    timestamps: false,
    indexes: [{ unique: true, fields: ['klinik_id', 'nama'] }]
});

// ==================== ALUR BEROBAT ====================
const AlurBerobat = sequelize.define('AlurBerobat', {
    klinik_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    kategori_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    judul: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    urutan: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    tableName: 'alur_berobat',
    timestamps: false
});

for (const model of [JamOperasional, Dokter, JadwalPraktik, StrukturOrganisasi, KategoriAlurBerobat, AlurBerobat]) {
    KlinikProfile.hasMany(model, { foreignKey: 'klinik_id', as: `${model.name}Klinik` });
    model.belongsTo(KlinikProfile, { foreignKey: 'klinik_id', as: 'klinik' });
}

KategoriAlurBerobat.hasMany(AlurBerobat, { foreignKey: 'kategori_id', as: 'alur' });
AlurBerobat.belongsTo(KategoriAlurBerobat, { foreignKey: 'kategori_id', as: 'kategori' });

module.exports = {
    KlinikProfile,
    JamOperasional,
    Dokter,
    JadwalPraktik,
    StrukturOrganisasi,
    KategoriAlurBerobat,
    AlurBerobat,
};
