const Ulasan = require('../models/Ulasan');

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
      appreciation: `${item.jumlah_apresiasi} apresiasi`,
      tag: item.tag,
      blue: item.warna_biru,
      balasan: item.balasan,
    };
  }));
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
    nama_lengkap: body.nama_lengkap.trim(),
    lokasi: body.lokasi?.trim() || null,
    rating,
    teks: body.teks.trim(),
    tag: body.tag?.trim() || null,
    jumlah_apresiasi: Math.max(0, integer(body.jumlah_apresiasi, 0)),
    balasan: body.balasan?.trim() || null,
    warna_biru: body.warna_biru === true || body.warna_biru === 'true',
    status: validStatus.includes(body.status) ? body.status : 'draft',
    urutan: Math.max(0, integer(body.urutan, 0)),
  });
  res.status(201).json(row);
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
    if (body[field] !== undefined) updates[field] = body[field]?.trim() || null;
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
