const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

module.exports = sequelize.define('Ulasan', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
  nama_lengkap: { type: DataTypes.STRING(150), allowNull: false },
  lokasi: { type: DataTypes.STRING(150), allowNull: true },
  rating: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
  teks: { type: DataTypes.TEXT, allowNull: false },
  tag: { type: DataTypes.STRING(150), allowNull: true },
  jumlah_apresiasi: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  apresiasi_pengunjung: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  balasan: { type: DataTypes.TEXT, allowNull: true },
  warna_biru: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  status: { type: DataTypes.ENUM('draft', 'terbit', 'arsip'), allowNull: false, defaultValue: 'draft' },
  urutan: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { tableName: 'ulasan', timestamps: true });
