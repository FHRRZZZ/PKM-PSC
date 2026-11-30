const REMOVED_HERO_COLUMNS = [
    'primary_label',
    'primary_link',
    'secondary_label',
    'secondary_link',
    'logo',
];

async function dropRemovedHeroColumns(sequelize) {
    const [columns] = await sequelize.query('SHOW COLUMNS FROM hero_slide');
    const existingColumns = new Set(columns.map((column) => column.Field));
    for (const column of REMOVED_HERO_COLUMNS) {
        if (existingColumns.has(column)) {
            await sequelize.query(`ALTER TABLE hero_slide DROP COLUMN \`${column}\``);
        }
    }
}

module.exports = { dropRemovedHeroColumns };
