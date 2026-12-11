const Ulasan = require('../models/Ulasan');
const { sanitizeText } = require('../utils/inputSanitizer');
const { handleError } = require('../utils/api');

const validStatus = ['draft', 'terbit', 'arsip'];
const integer = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : fallback;
};

const publicMask = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Warga Depok';
  if (parts.length === 1) {
    const value = parts[0];
    return value.length <= 2 ? `${value[0]}***` : `${value.slice(0, 2)}***`;
  }
  const first = parts[0];
  const honorific = ['bapak', 'ibu', 'pak', 'bu'].includes(first.toLowerCase()) ? `${first} ` : '';
  const last = parts[parts.length - 1];
  const maskedLast = last.length <= 1 ? '*' : `${last[0]}***`;
  return `${honorific}${maskedLast}`;
};

exports.listPublic = async (req, res) => {
  const rows = await Ulasan.findAll({
    where: { status: 'terbit' },
    order: [['urutan', 'ASC'], ['createdAt', 'DESC']],
  });
  res.json(rows.map((row) => {
    const item = row.toJSON();
    const maskedName = publicMask(item.nama_lengkap);
    return {
      id: item.id,
      initials: maskedName.replace(/[^a-zA-Z]/g, '').replace(/\*+/g, '').slice(0, 2).toUpperCase(),
      name: maskedName,
      location: item.lokasi,
      rating: item.rating === 5 ? 'Sangat Membantu' : `${item.rating} dari 5`,
      message: item.teks,
      appreciation: `${item.jumlah_apresiasi + item.apresiasi_pengunjung} apresiasi`,
      jumlahApresiasi: item.jumlah_apresiasi + item.apresiasi_pengunjung,
      tag: item.tag,
      blue: item.warna_biru,
      balasan: item.balasan,
    };
  }));
};

// Tambah apresiasi (♥) dari pengunjung landing page.
// Dibatasi 1x per ulasan per browser via localStorage — tanpa login.
exports.apresiasi = async (req, res) => {
  const row = await Ulasan.findByPk(req.params.id);
  if (!row || row.status !== 'terbit') {
    return res.status(404).json({ message: 'Ulasan tidak ditemukan.' });
  }
  await row.increment('apresiasi_pengunjung', { by: 1 });
  const total = row.jumlah_apresiasi + row.apresiasi_pengunjung + 1;
  res.json({ message: 'Terima kasih atas apresiasinya.', jumlahApresiasi: total });
};

exports.listAdmin = async (req, res) => {
  const rows = await Ulasan.findAll({ order: [['urutan', 'ASC'], ['createdAt', 'DESC']] });
  res.json(rows);
};

exports.create = async (req, res) => {
  const body = req.body || {};
  if (!body.nama_lengkap?.trim() || !body.teks?.trim()) {
    return res.status(400).json({ message: 'Nama lengkap dan teks ulasan wajib diisi.' });
  }
  const rating = integer(body.rating, 5);
  if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating harus antara 1 sampai 5.' });
  const row = await Ulasan.create({
    nama_lengkap: sanitizeText(body.nama_lengkap),
    lokasi: sanitizeText(body.lokasi) || null,
    rating,
    teks: sanitizeText(body.teks),
    tag: sanitizeText(body.tag) || null,
    jumlah_apresiasi: Math.max(0, integer(body.jumlah_apresiasi, 0)),
    balasan: sanitizeText(body.balasan) || null,
    warna_biru: body.warna_biru === true || body.warna_biru === 'true',
    status: validStatus.includes(body.status) ? body.status : 'draft',
    urutan: Math.max(0, integer(body.urutan, 0)),
  });
  res.status(201).json(row);
};

// Ulasan yang dikirim pengunjung dari landing page.
// Selalu disimpan dengan status 'draft' agar dimoderasi admin terlebih dahulu.
exports.createPublic = async (req, res) => {
  const body = req.body || {};
  if (!body.nama_lengkap?.trim() || !body.teks?.trim()) {
    return res.status(400).json({ message: 'Nama lengkap dan teks ulasan wajib diisi.' });
  }
  if (String(body.nama_lengkap).length > 150 || String(body.teks).length > 2000) {
    return res.status(400).json({ message: 'Ulasan terlalu panjang (maks. 2000 karakter).' });
  }
  const rating = integer(body.rating, 5);
  if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating harus antara 1 sampai 5.' });
  try {
    const row = await Ulasan.create({
      nama_lengkap: sanitizeText(body.nama_lengkap),
      lokasi: sanitizeText(body.lokasi) || null,
      rating,
      teks: sanitizeText(body.teks),
      tag: null,
      jumlah_apresiasi: 0,
      balasan: null,
      warna_biru: false,
      status: 'draft',
      urutan: 999,
    });
    return res.status(201).json({
      message: 'Terima kasih! Ulasan Anda telah kami terima dan akan tampil setelah diverifikasi tim PSC 119.',
      id: row.id,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.update = async (req, res) => {
  const row = await Ulasan.findByPk(req.params.id);
  if (!row) return res.status(404).json({ message: 'Ulasan tidak ditemukan.' });
  const body = req.body || {};
  if (body.nama_lengkap !== undefined && !body.nama_lengkap.trim()) {
    return res.status(400).json({ message: 'Nama lengkap wajib diisi.' });
  }
  if (body.teks !== undefined && !body.teks.trim()) {
    return res.status(400).json({ message: 'Teks ulasan wajib diisi.' });
  }
  const updates = {};
  for (const field of ['nama_lengkap', 'lokasi', 'teks', 'tag', 'balasan']) {
    if (body[field] !== undefined) updates[field] = sanitizeText(body[field]) || null;
  }
  if (body.rating !== undefined) {
    const rating = integer(body.rating);
    if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating harus antara 1 sampai 5.' });
    updates.rating = rating;
  }
  if (body.jumlah_apresiasi !== undefined) updates.jumlah_apresiasi = Math.max(0, integer(body.jumlah_apresiasi, 0));
  if (body.warna_biru !== undefined) updates.warna_biru = body.warna_biru === true || body.warna_biru === 'true';
  if (body.status !== undefined && validStatus.includes(body.status)) updates.status = body.status;
  if (body.urutan !== undefined) updates.urutan = Math.max(0, integer(body.urutan, 0));
  await row.update(updates);
  res.json(row);
};

exports.remove = async (req, res) => {
  const row = await Ulasan.findByPk(req.params.id);
  if (!row) return res.status(404).json({ message: 'Ulasan tidak ditemukan.' });
  await row.destroy();
  res.json({ message: 'Ulasan dihapus.' });
};
