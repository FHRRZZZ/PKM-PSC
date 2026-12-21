const { TarifKategori, TarifItem } = require("../models/TarifModels");
const { handleError, parseId } = require("../utils/api");
const XLSX = require("xlsx");
const fs = require("fs");
const { sanitizeText } = require("../utils/inputSanitizer");

const MAX_EXCEL_ROWS = 5000;
const MAX_EXCEL_COLUMNS = 20;

// ==================== KATEGORI TARIF ====================
exports.listKategori = async (req, res) => {
  try {
    const where = req.user ? {} : { is_active: true };
    const rows = await TarifKategori.findAll({
      where,
      include: req.user ? undefined : undefined,
      order: [
        ["urutan", "ASC"],
        ["id", "ASC"],
      ],
    });
    return res.status(200).json(rows);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.createKategori = async (req, res) => {
  try {
    const nama = sanitizeText(req.body?.nama);
    if (!nama)
      return res.status(400).json({ message: "nama kategori wajib diisi" });
    const lastUrutan = await TarifKategori.max("urutan");
    const row = await TarifKategori.create({
      nama,
      deskripsi: sanitizeText(req.body?.deskripsi) || null,
      urutan: Number.isSafeInteger(Number(req.body?.urutan))
        ? Number(req.body.urutan)
        : lastUrutan === null
          ? 0
          : Number(lastUrutan) + 1,
      is_active: req.body?.is_active === false ? false : true,
    });
    return res.status(201).json(row);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.updateKategori = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "id is invalid" });
    const row = await TarifKategori.findByPk(id);
    if (!row)
      return res
        .status(404)
        .json({ message: "Kategori tarif tidak ditemukan" });
    const updates = {};
    if (req.body?.nama !== undefined) {
      const nama = sanitizeText(req.body.nama);
      if (!nama)
        return res
          .status(400)
          .json({ message: "nama kategori tidak boleh kosong" });
      updates.nama = nama;
    }
    if (req.body?.deskripsi !== undefined)
      updates.deskripsi = sanitizeText(req.body.deskripsi) || null;
    if (
      req.body?.urutan !== undefined &&
      Number.isSafeInteger(Number(req.body.urutan))
    )
      updates.urutan = Number(req.body.urutan);
    if (req.body?.is_active !== undefined)
      updates.is_active =
        req.body.is_active === true || req.body.is_active === "true";
    await row.update(updates);
    return res.status(200).json(row);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.deleteKategori = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "id is invalid" });
    const row = await TarifKategori.findByPk(id);
    if (!row)
      return res
        .status(404)
        .json({ message: "Kategori tarif tidak ditemukan" });
    await row.destroy();
    return res.status(200).json({ message: "Kategori tarif dihapus" });
  } catch (error) {
    return handleError(res, error);
  }
};

// ==================== ITEM TARIF ====================
exports.listItems = async (req, res) => {
  try {
    const where = { ...(req.user ? {} : { is_active: true }) };
    if (req.query.kategori_id)
      where.kategori_id = parseId(String(req.query.kategori_id)) || -1;
    const rows = await TarifItem.findAll({
      where,
      include: [
        { model: TarifKategori, as: "kategori", attributes: ["id", "nama"] },
      ],
      order: [
        ["kategori_id", "ASC"],
        ["id", "ASC"],
      ],
    });
    return res.status(200).json(rows);
  } catch (error) {
    return handleError(res, error);
  }
};

async function createItem({ kategori_id, nama, tarif, satuan, is_active }) {
  const safeNama = sanitizeText(nama);
  if (!safeNama)
    throw Object.assign(new Error("nama item tarif wajib diisi"), {
      status: 400,
    });
  const nilai = Number(
    String(tarif ?? "")
      .replace(/[^0-9.,-]/g, "")
      .replace(/\./g, "")
      .replace(",", "."),
  );
  if (!Number.isFinite(nilai) || nilai < 0)
    throw Object.assign(new Error("tarif harus angka >= 0"), { status: 400 });
  return TarifItem.create({
    kategori_id: Number(kategori_id),
    nama: safeNama,
    tarif: nilai,
    satuan: sanitizeText(satuan) || null,
    is_active: is_active === false ? false : true,
  });
}

exports.createItem = async (req, res) => {
  try {
    const kategoriId = parseId(String(req.body?.kategori_id ?? ""));
    if (!kategoriId)
      return res.status(400).json({ message: "kategori_id is invalid" });
    const kategori = await TarifKategori.findByPk(kategoriId);
    if (!kategori)
      return res
        .status(404)
        .json({ message: "Kategori tarif tidak ditemukan" });
    const row = await createItem({ ...req.body, kategori_id: kategoriId });
    return res.status(201).json(row);
  } catch (error) {
    if (error.status === 400)
      return res.status(400).json({ message: error.message });
    return handleError(res, error);
  }
};

exports.updateItem = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "id is invalid" });
    const row = await TarifItem.findByPk(id);
    if (!row)
      return res.status(404).json({ message: "Item tarif tidak ditemukan" });
    const updates = {};
    if (req.body?.nama !== undefined) {
      const nama = sanitizeText(req.body.nama);
      if (!nama)
        return res.status(400).json({ message: "nama tidak boleh kosong" });
      updates.nama = nama;
    }
    if (req.body?.tarif !== undefined) {
      const nilai = Number(
        String(req.body.tarif)
          .replace(/[^0-9.,-]/g, "")
          .replace(/\./g, "")
          .replace(",", "."),
      );
      if (!Number.isFinite(nilai) || nilai < 0)
        return res.status(400).json({ message: "tarif harus angka >= 0" });
      updates.tarif = nilai;
    }
    if (req.body?.satuan !== undefined)
      updates.satuan = sanitizeText(req.body.satuan) || null;
    if (req.body?.is_active !== undefined)
      updates.is_active =
        req.body.is_active === true || req.body.is_active === "true";
    if (req.body?.kategori_id !== undefined) {
      const kategoriId = parseId(String(req.body.kategori_id));
      if (!kategoriId)
        return res.status(400).json({ message: "kategori_id is invalid" });
      updates.kategori_id = kategoriId;
    }
    await row.update(updates);
    return res.status(200).json(row);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.deleteItem = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "id is invalid" });
    const row = await TarifItem.findByPk(id);
    if (!row)
      return res.status(404).json({ message: "Item tarif tidak ditemukan" });
    await row.destroy();
    return res.status(200).json({ message: "Item tarif dihapus" });
  } catch (error) {
    return handleError(res, error);
  }
};

// ==================== UPLOAD EXCEL OTOMATIS ====================
// Format Excel yang didukung (baris pertama = header):
//   kolom 1: Nama/Kategori tarif | kolom 2: Nama item | kolom 3: Tarif | kolom 4: Satuan
// Jika kolom kategori kosong pada suatu baris, dipakai kategori baris sebelumnya.
exports.uploadExcel = async (req, res) => {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ message: "File Excel (.xlsx/.xls/.csv) wajib diunggah" });
    let workbook;
    try {
      workbook = XLSX.readFile(req.file.path, { sheetRows: MAX_EXCEL_ROWS + 1 });
    } catch (error) {
      if (['EACCES', 'EIO', 'EMFILE', 'ENOENT'].includes(error.code)) throw error;
      return res.status(400).json({ message: "Isi file Excel/CSV tidak valid" });
    }
    const sheetName = workbook.SheetNames[0];
    const sheet = sheetName && workbook.Sheets[sheetName];
    if (!sheet)
      return res.status(400).json({ message: "File Excel tidak memiliki sheet yang dapat dibaca." });
    const range = XLSX.utils.decode_range(sheet["!fullref"] || sheet["!ref"] || "A1");
    const rowCount = range.e.r - range.s.r + 1;
    const columnCount = range.e.c - range.s.c + 1;
    if (rowCount > MAX_EXCEL_ROWS || columnCount > MAX_EXCEL_COLUMNS)
      return res.status(400).json({ message: "File Excel melebihi batas 5.000 baris atau 20 kolom." });
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    if (rows.length < 2)
      return res
        .status(400)
        .json({ message: "File Excel kosong atau tidak memiliki baris data." });

    const header = rows[0].map((h) => sanitizeText(String(h)).toLowerCase());
    // Cari indeks kolom berdasarkan header, fallback ke posisi tetap
    const idxKategori = header.findIndex((h) => h.includes("kategori"));
    const idxNama = header.findIndex(
      (h) => h.includes("nama") || h.includes("item") || h.includes("layanan"),
    );
    const idxTarif = header.findIndex(
      (h) => h.includes("tarif") || h.includes("harga"),
    );
    const idxSatuan = header.findIndex((h) => h.includes("satuan"));
    const cKategori = idxKategori >= 0 ? idxKategori : 0;
    const cNama = idxNama > cKategori ? idxNama : cKategori + 1;
    const cTarif = idxTarif > cNama ? idxTarif : cNama + 1;
    const cSatuan = idxSatuan > cTarif ? idxSatuan : cTarif + 1;

    const kategoriCache = new Map();
    let currentKategoriId = null;
    let dibuat = 0,
      dilewati = 0;
    const errors = [];

    const getKategori = async (namaKategori) => {
      const key = namaKategori.toLowerCase();
      if (kategoriCache.has(key)) return kategoriCache.get(key);
      let row = await TarifKategori.findOne({ where: { nama: namaKategori } });
      if (!row) row = await TarifKategori.create({ nama: namaKategori });
      kategoriCache.set(key, row.id);
      return row.id;
    };

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const namaKategori = sanitizeText(String(r[cKategori] ?? ""));
      const nama = sanitizeText(String(r[cNama] ?? ""));
      const tarifRaw = String(r[cTarif] ?? "").trim();
      const satuan = sanitizeText(String(r[cSatuan] ?? ""));
      if (!nama && !tarifRaw) {
        dilewati++;
        continue;
      }
      if (namaKategori) currentKategoriId = await getKategori(namaKategori);
      if (!currentKategoriId) {
        errors.push(`Baris ${i + 1}: kategori kosong`);
        continue;
      }
      try {
        await createItem({
          kategori_id: currentKategoriId,
          nama,
          tarif: tarifRaw,
          satuan,
        });
        dibuat++;
      } catch (err) {
        errors.push(`Baris ${i + 1}: ${err.message}`);
        dilewati++;
      }
    }

    return res.status(200).json({
      message: `Import selesai: ${dibuat} item tarif dibuat, ${dilewati} dilewati.`,
      dibuat,
      dilewati,
      errors,
    });
  } catch (error) {
    return handleError(res, error);
  } finally {
    if (req.file) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (error) {
        if (error.code !== 'ENOENT') console.error('Temporary spreadsheet cleanup failed:', error.message);
      }
    }
  }
};

// Template contoh yang bisa diunduh admin
exports.template = async (_req, res) => {
  const rows = [
    ["Kategori", "Nama Item", "Tarif", "Satuan"],
    ["Konsultasi", "Konsultasi Dokter Umum", "50000", "per kunjungan"],
    ["Tindakan", "Perawatan Luka", "100000", "per tindakan"],
    ["Laboratorium", "Cek Darah Lengkap", "150000", "per tes"],
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Tarif");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="template-tarif.xlsx"',
  );
  return res.status(200).send(buf);
};
