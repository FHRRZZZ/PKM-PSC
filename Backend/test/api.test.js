const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const { createSlug, parseId } = require('../utils/api');
const { requireRole } = require('../middleware/protect');
const Layanan = require('../models/Layanan');
const { createLayanan } = require('../controllers/layananController');
const { createIntro } = require('../controllers/homepageIntroController');
const { dropRemovedHeroColumns } = require('../utils/heroMigrations');
const { ensureHomepageIntroSchema } = require('../utils/homepageIntroMigrations');
const { ensureAlurBerobatKategori, ensureStrukturUnit } = require('../utils/clinicMigrations');
const { createLoginAttemptLimiter } = require('../utils/loginAttemptLimiter');
const {
    createKategoriAlur,
    createStruktur,
    updateKategoriAlur
} = require('../controllers/klinikController');
const { KategoriAlurBerobat, StrukturOrganisasi } = require('../models/klinikModels');
const { app } = require('../server');

let server;
let baseUrl;

before(async () => {
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test('structure units can be created without a position', async () => {
    const originalCreate = StrukturOrganisasi.create;
    StrukturOrganisasi.create = async (values) => values;
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    try {
        await createStruktur({ body: { nama: 'Farmasi', tipe: 'unit' } }, response);

        assert.equal(response.statusCode, 201);
        assert.equal(response.body.nama, 'Farmasi');
        assert.equal(response.body.tipe, 'unit');
        assert.equal(response.body.jabatan, null);
    } finally {
        StrukturOrganisasi.create = originalCreate;
    }
});

test('structure migration marks existing entries as members and allows unit titles without positions', async () => {
    const queries = [];
    const sequelize = {
        async query(sql) {
            queries.push(sql);
            if (sql === 'SHOW COLUMNS FROM struktur_organisasi') {
                return [[
                    { Field: 'id' },
                    { Field: 'nama' },
                    { Field: 'jabatan', Null: 'NO' }
                ]];
            }
            return [];
        }
    };

    await ensureStrukturUnit(sequelize);

    assert.deepEqual(queries.slice(1), [
        "ALTER TABLE struktur_organisasi ADD COLUMN tipe VARCHAR(20) NOT NULL DEFAULT 'anggota'",
        'ALTER TABLE struktur_organisasi MODIFY jabatan VARCHAR(150) NULL'
    ]);
});

after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('createSlug normalizes accents and punctuation', () => {
    assert.equal(createSlug('  Layanan Kesehatan: Ibu & Anak  '), 'layanan-kesehatan-ibu-anak');
    assert.equal(createSlug(''), '');
});

test('parseId accepts only safe positive integer identifiers', () => {
    assert.equal(parseId('17'), 17);
    assert.equal(parseId('0'), null);
    assert.equal(parseId('-1'), null);
    assert.equal(parseId('1.5'), null);
    assert.equal(parseId('9007199254740992'), null);
});

test('login limiter blocks after three failures and permits retry after 30 seconds', () => {
    let currentTime = 1000;
    const limiter = createLoginAttemptLimiter({ now: () => currentTime });

    assert.equal(limiter.recordFailure('127.0.0.1').attemptsRemaining, 2);
    assert.equal(limiter.recordFailure('127.0.0.1').attemptsRemaining, 1);
    assert.deepEqual(limiter.recordFailure('127.0.0.1'), {
        locked: true,
        retryAfterSeconds: 30,
        attemptsRemaining: 0,
    });
    assert.equal(limiter.check('127.0.0.1').locked, true);

    currentTime += 30000;
    assert.deepEqual(limiter.check('127.0.0.1'), {
        locked: false,
        attemptsRemaining: 3,
    });
});

test('hero migration drops legacy columns that exist without requiring every column', async () => {
    const queries = [];
    const sequelize = {
        async query(sql) {
            queries.push(sql);
            if (sql === 'SHOW COLUMNS FROM hero_slide') {
                return [[
                    { Field: 'id' },
                    { Field: 'primary_label' },
                    { Field: 'secondary_link' },
                ]];
            }
            return [];
        }
    };

    await dropRemovedHeroColumns(sequelize);

    assert.deepEqual(queries.slice(1), [
        'ALTER TABLE hero_slide DROP COLUMN `primary_label`',
        'ALTER TABLE hero_slide DROP COLUMN `secondary_link`',
    ]);
});

test('createIntro stores an empty optional quote as null', async () => {
    const originalCreate = require('../models/HomepageIntro').create;
    const HomepageIntro = require('../models/HomepageIntro');
    HomepageIntro.create = async (values) => values;

    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    try {
        await createIntro({
            body: {
                title: 'Intro baru',
                quote: '',
                description: 'Deskripsi intro',
                urutan: '0',
                is_active: 'true'
            }
        }, response);

        assert.equal(response.statusCode, 201);
        assert.equal(response.body.quote, null);
    } finally {
        HomepageIntro.create = originalCreate;
    }
});

test('homepage intro migration makes legacy quote optional and adds carousel fields', async () => {
    const HomepageIntro = require('../models/HomepageIntro');
    const originalCount = HomepageIntro.count;
    HomepageIntro.count = async () => 1;
    const queries = [];
    const sequelize = {
        async query(sql) {
            queries.push(sql);
            if (sql === 'SHOW COLUMNS FROM homepage_intro') {
                return [[
                    { Field: 'id', Extra: '' },
                    { Field: 'quote', Null: 'NO' },
                    { Field: 'title' },
                    { Field: 'description' },
                    { Field: 'image' },
                ]];
            }
            return [];
        }
    };

    try {
        await ensureHomepageIntroSchema(sequelize);
        assert.deepEqual(queries.slice(1), [
            'ALTER TABLE homepage_intro MODIFY quote VARCHAR(300) NULL',
            'ALTER TABLE homepage_intro ADD COLUMN urutan INT NOT NULL DEFAULT 0',
            'ALTER TABLE homepage_intro ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1',
            'ALTER TABLE homepage_intro MODIFY id INT UNSIGNED NOT NULL AUTO_INCREMENT',
        ]);
    } finally {
        HomepageIntro.count = originalCount;
    }
});

test('category create stores the public title and description', async () => {
    const originalCreate = KategoriAlurBerobat.create;
    KategoriAlurBerobat.create = async (values) => values;
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    try {
        await createKategoriAlur({
            body: {
                nama: 'Rawat Jalan',
                judul: 'Alur Rawat Jalan',
                deskripsi: 'Panduan kunjungan rawat jalan.'
            },
            query: { klinik_id: '2' }
        }, response);

        assert.equal(response.statusCode, 201);
        assert.equal(response.body.klinik_id, 1);
        assert.equal(response.body.judul, 'Alur Rawat Jalan');
        assert.equal(response.body.deskripsi, 'Panduan kunjungan rawat jalan.');
    } finally {
        KategoriAlurBerobat.create = originalCreate;
    }
});

test('category update persists the public title and description', async () => {
    const originalFindOne = KategoriAlurBerobat.findOne;
    const kategori = {
        id: 4,
        async update(values) {
            Object.assign(this, values);
        }
    };
    KategoriAlurBerobat.findOne = async () => kategori;
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    try {
        await updateKategoriAlur({
            params: { id: '4' },
            body: {
                nama: 'Rawat Jalan',
                judul: 'Langkah Rawat Jalan',
                deskripsi: 'Panduan yang diperbarui.'
            },
            query: { klinik_id: '2' }
        }, response);

        assert.equal(response.statusCode, 200);
        assert.equal(response.body.judul, 'Langkah Rawat Jalan');
        assert.equal(response.body.deskripsi, 'Panduan yang diperbarui.');
    } finally {
        KategoriAlurBerobat.findOne = originalFindOne;
    }
});

test('clinic migration backfills legacy flow category title and description', async () => {
    const queries = [];
    const sequelize = {
        async query(sql) {
            queries.push(sql);
            if (sql === 'SHOW COLUMNS FROM kategori_alur_berobat') {
                return [[
                    { Field: 'id', Null: 'NO' },
                    { Field: 'klinik_id', Null: 'NO' },
                    { Field: 'nama', Null: 'NO' }
                ]];
            }
            if (sql === 'SHOW COLUMNS FROM alur_berobat') {
                return [[
                    { Field: 'id' },
                    { Field: 'klinik_id' },
                    { Field: 'kategori_id' }
                ]];
            }
            if (sql.includes('INFORMATION_SCHEMA.KEY_COLUMN_USAGE')) return [[]];
            return [];
        }
    };

    await ensureAlurBerobatKategori(sequelize);

    assert.ok(queries.includes('ALTER TABLE kategori_alur_berobat ADD COLUMN judul VARCHAR(200) NULL'));
    assert.ok(queries.includes('ALTER TABLE kategori_alur_berobat ADD COLUMN deskripsi TEXT NULL'));
    assert.ok(queries.some((sql) => sql.includes('SET judul = COALESCE(judul, nama)')));
    assert.ok(queries.some((sql) => sql.includes('(klinik_id, nama, judul, deskripsi)')));
});

test('createLayanan accepts inactive boolean strings from multipart forms', async () => {
    const originalMax = Layanan.max;
    const originalFindOne = Layanan.findOne;
    const originalCreate = Layanan.create;
    Layanan.max = async () => null;
    Layanan.findOne = async () => null;
    Layanan.create = async (values) => values;

    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    try {
        await createLayanan({
            body: {
                nama: 'Layanan Baru',
                deskripsi: 'Deskripsi layanan',
                is_active: 'false',
                tarif_is_active: 'false'
            }
        }, response);

        assert.equal(response.statusCode, 201);
        assert.equal(response.body.is_active, false);
        assert.equal(response.body.tarif_is_active, false);
    } finally {
        Layanan.max = originalMax;
        Layanan.findOne = originalFindOne;
        Layanan.create = originalCreate;
    }
});

test('role middleware allows content admins and restricts account management to superadmins', () => {
    let nextCalled = false;
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    requireRole('admin', 'superadmin')(
        { user: { role: 'admin' } },
        response,
        () => { nextCalled = true; }
    );
    assert.equal(nextCalled, true);

    nextCalled = false;
    requireRole('superadmin')({ user: { role: 'admin' } }, response, () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(response.statusCode, 403);
    assert.deepEqual(response.body, { message: 'Forbidden' });

    requireRole('superadmin')({ user: { role: 'superadmin' } }, response, () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, true);
});

test('health endpoint and API not-found response are available', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });

    const missing = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { message: 'Endpoint not found' });
});

test('admin writes require a bearer token', async () => {
    const response = await fetch(`${baseUrl}/api/faq`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pertanyaan: 'Question', jawaban: 'Answer' })
    });
    assert.equal(response.status, 401);

    const alurCategory = await fetch(`${baseUrl}/api/klinik/alur-berobat/kategori`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: 'Kunjungan' })
    });
    assert.equal(alurCategory.status, 401);

    const introUpdate = await fetch(`${baseUrl}/api/homepage-intro/1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'INTRO', quote: 'Kutipan', description: 'Deskripsi' })
    });
    assert.equal(introUpdate.status, 401);

    const introCreate = await fetch(`${baseUrl}/api/homepage-intro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'INTRO', description: 'Deskripsi' })
    });
    assert.equal(introCreate.status, 401);

    const accountManagement = await fetch(`${baseUrl}/api/admins`);
    assert.equal(accountManagement.status, 401);
});

test('login rejects an empty request before querying the database', async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    });
    assert.equal(response.status, 400);
});
