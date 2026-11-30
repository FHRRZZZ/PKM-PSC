require('dotenv').config();
const { sequelize } = require('../config/db');
const { KlinikProfile } = require('../models/klinikModels');

const clinic = {
  id: 1,
  slug: 'klinik-psc-119',
  nama: 'Klinik PSC 119 Kota Depok',
  alamat: 'Kantor Operasional PSC 119 Kota Depok',
  telepon: '119',
  deskripsi: 'Pusat layanan keselamatan terpadu dan informasi kesehatan darurat Kota Depok.',
};

async function seed() {
  await sequelize.authenticate();
  const [record] = await KlinikProfile.findOrCreate({
    where: { id: clinic.id },
    defaults: { ...clinic, is_active: true },
  });
  if (record.id === clinic.id) await record.update({ ...clinic, is_active: true });
  console.log('Seeded the primary clinic record.');
  await sequelize.close();
}

seed().catch((error) => { console.error(error); process.exitCode = 1; });
