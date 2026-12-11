const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

// Kategori rincian tarif (mis. Tindakan, Obat, Laboratorium, Konsultasi)
const TarifKategori = sequelize.define(
  "TarifKategori",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    nama: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
    },
    deskripsi: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    urutan: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "tarif_kategori",
    timestamps: false,
  },
);

// Item rincian tarif per kategori
const TarifItem = sequelize.define(
  "TarifItem",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    kategori_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: TarifKategori, key: "id" },
      onDelete: "CASCADE",
    },
    nama: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    tarif: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    satuan: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "tarif_item",
    timestamps: false,
  },
);

TarifKategori.hasMany(TarifItem, { foreignKey: "kategori_id", as: "items" });
TarifItem.belongsTo(TarifKategori, {
  foreignKey: "kategori_id",
  as: "kategori",
});

module.exports = { TarifKategori, TarifItem };
