const HomepageIntro = require('../models/HomepageIntro');
const { KlinikProfile } = require('../models/klinikModels');

async function ensureHomepageIntroSchema(sequelize) {
    const [columns] = await sequelize.query('SHOW COLUMNS FROM homepage_intro');
    const byName = new Map(columns.map((column) => [column.Field, column]));

    if (!byName.has('quote')) {
        await sequelize.query('ALTER TABLE homepage_intro ADD COLUMN quote VARCHAR(300) NULL');
    } else if (byName.get('quote').Null === 'NO') {
        await sequelize.query('ALTER TABLE homepage_intro MODIFY quote VARCHAR(300) NULL');
    }

    if (!byName.has('urutan')) {
        await sequelize.query('ALTER TABLE homepage_intro ADD COLUMN urutan INT NOT NULL DEFAULT 0');
    }
    if (!byName.has('is_active')) {
        await sequelize.query('ALTER TABLE homepage_intro ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1');
    }
    if (!String(byName.get('id')?.Extra || '').includes('auto_increment')) {
        await sequelize.query('ALTER TABLE homepage_intro MODIFY id INT UNSIGNED NOT NULL AUTO_INCREMENT');
    }

    if (await HomepageIntro.count() === 0) {
        const profile = await KlinikProfile.findByPk(1);
        await HomepageIntro.create({
            title: 'Pelayanan Medis Darurat PSC 119 siaga setiap saat',
            quote: '"Kami selalu hadir kapan pun Anda membutuhkan."',
            description: profile?.melayani || 'Tidak peduli siang atau malam, tim kami siap memberikan dukungan penuh untuk setiap kebutuhan Anda. Bantuan profesional tersedia hanya dalam satu panggilan.',
            image: '/image/intro.webp',
            urutan: 0,
            is_active: true,
        });
    }
}

module.exports = { ensureHomepageIntroSchema };
