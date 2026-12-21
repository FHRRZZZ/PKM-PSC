const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const { createSlug, parseId } = require('../utils/api');
const { protects, requireRole } = require('../middleware/protect');
const Admin = require('../models/Admin');
const adminController = require('../controllers/adminController');
const Layanan = require('../models/Layanan');
const { createLayanan } = require('../controllers/layananController');
const { createIntro } = require('../controllers/homepageIntroController');
const { dropRemovedHeroColumns } = require('../utils/heroMigrations');
const { ensureHomepageIntroSchema } = require('../utils/homepageIntroMigrations');
const {
    ensureAlurBerobatKategori,
    ensureJadwalPraktikSchema,
    ensureStrukturUnit
} = require('../utils/clinicMigrations');
const {
    createLoginAttemptLimiter,
    createMemoryLoginAttemptStore
} = require('../utils/loginAttemptLimiter');
const { createPasswordRecoveryLimiter } = require('../utils/passwordRecoveryLimiter');
const { sanitizeRequest } = require('../utils/inputSanitizer');
const { securityHeaders, API_CSP } = require('../middleware/securityHeaders');
const { Op } = require('sequelize');
const {
    createPasswordRecoveryHandler,
    findAdminByEmail,
    readSupportWaNumber,
} = require('../controllers/passwordRecoveryController');
const {
    getAllJadwal,
    createKategoriAlur,
    createStruktur,
    updateKategoriAlur
} = require('../controllers/klinikController');
const { JadwalPraktik, KategoriAlurBerobat, StrukturOrganisasi } = require('../models/klinikModels');
const { app } = require('../server');
const jwt = require('jsonwebtoken');

let server;
let baseUrl;

function createControllerResponse() {
    return {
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
}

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

test('request sanitizer cleans nested values and consistently marks risky input', () => {
    const req = {
        body: {
            title: 'Safe <script>alert(1)</script> title',
            metadata: { description: '<b>Unsafe</b>' },
        },
    };

    sanitizeRequest(req, {}, () => {});

    assert.deepEqual(req.body, {
        title: 'Safe alert(1) title',
        metadata: { description: 'Unsafe' },
    });
    assert.equal(req.sanitizationWarning, true);

    const safeReq = { body: { title: 'Ordinary text' } };
    sanitizeRequest(safeReq, {}, () => {});
    assert.equal(safeReq.sanitizationWarning, false);
});

test('security headers add HSTS only for production HTTPS requests', () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const secureHeaders = {};
    const insecureHeaders = {};
    const responseFor = (headers) => ({
        setHeader(name, value) {
            headers[name.toLowerCase()] = value;
        },
    });

    try {
        securityHeaders({ secure: true }, responseFor(secureHeaders), () => {});
        securityHeaders({ secure: false }, responseFor(insecureHeaders), () => {});
        assert.equal(secureHeaders['strict-transport-security'], 'max-age=31536000');
        assert.equal(insecureHeaders['strict-transport-security'], undefined);
        assert.equal(secureHeaders['content-security-policy'], API_CSP);
        assert.equal(secureHeaders['content-security-policy-report-only'], undefined);
    } finally {
        if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = originalNodeEnv;
    }
});

test('admin account list is scoped to regular admins', async () => {
    const originalFindAll = Admin.findAll;
    const response = createControllerResponse();
    let query;
    Admin.findAll = async (options) => {
        query = options;
        return [];
    };

    try {
        await adminController.getAdmins({}, response);
        assert.equal(response.statusCode, 200);
        assert.deepEqual(query.where, { role: 'admin' });
    } finally {
        Admin.findAll = originalFindAll;
    }
});

test('public practice schedules are scoped to the active clinic schedules', async () => {
    const originalFindAll = JadwalPraktik.findAll;
    const response = createControllerResponse();
    let query;
    JadwalPraktik.findAll = async (options) => {
        query = options;
        return [];
    };

    try {
        await getAllJadwal({}, response);
        assert.equal(response.statusCode, 200);
        assert.deepEqual(query.where, { klinik_id: 1, is_active: true });
    } finally {
        JadwalPraktik.findAll = originalFindAll;
    }
});

test('authenticated practice schedule requests include inactive schedules from the active clinic', async () => {
    const originalFindAll = JadwalPraktik.findAll;
    const response = createControllerResponse();
    let query;
    JadwalPraktik.findAll = async (options) => {
        query = options;
        return [];
    };

    try {
        await getAllJadwal({ user: { id: 1 } }, response);
        assert.equal(response.statusCode, 200);
        assert.deepEqual(query.where, { klinik_id: 1 });
    } finally {
        JadwalPraktik.findAll = originalFindAll;
    }
});

test('admin account creation rejects superadmin role assignment', async () => {
    const originalCreate = Admin.create;
    const response = createControllerResponse();
    let createCalled = false;
    Admin.create = async () => {
        createCalled = true;
    };

    try {
        await adminController.createAdmin({
            body: {
                username: 'operator',
                email: 'operator@example.com',
                password: 'a-secure-password',
                role: 'superadmin'
            }
        }, response);
        assert.equal(response.statusCode, 400);
        assert.equal(createCalled, false);
    } finally {
        Admin.create = originalCreate;
    }
});

test('admin account updates and deletes cannot target superadmins', async () => {
    const originalFindByPk = Admin.findByPk;
    let updateCalled = false;
    let destroyCalled = false;
    Admin.findByPk = async () => ({
        role: 'superadmin',
        async update() {
            updateCalled = true;
        },
        async destroy() {
            destroyCalled = true;
        }
    });

    try {
        const updateResponse = createControllerResponse();
        await adminController.updateAdmin({
            params: { id: '2' },
            body: { username: 'changed' }
        }, updateResponse);
        assert.equal(updateResponse.statusCode, 404);

        const deleteResponse = createControllerResponse();
        await adminController.deleteAdmin({
            params: { id: '2' },
            user: { id: 1 }
        }, deleteResponse);
        assert.equal(deleteResponse.statusCode, 404);
        assert.equal(updateCalled, false);
        assert.equal(destroyCalled, false);
    } finally {
        Admin.findByPk = originalFindByPk;
    }
});

test('admin account role cannot be changed through update endpoint', async () => {
    const originalFindByPk = Admin.findByPk;
    let updateCalled = false;
    Admin.findByPk = async () => ({
        role: 'admin',
        async update() {
            updateCalled = true;
        }
    });

    try {
        const response = createControllerResponse();
        await adminController.updateAdmin({
            params: { id: '2' },
            body: { role: 'superadmin' }
        }, response);
        assert.equal(response.statusCode, 400);
        assert.equal(updateCalled, false);
    } finally {
        Admin.findByPk = originalFindByPk;
    }
});

test('login limiter tracks IP and account-IP buckets for 15 minutes', async () => {
    let currentTime = 1000;
    const limiter = createLoginAttemptLimiter({
        store: createMemoryLoginAttemptStore(),
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000,
        now: () => currentTime,
    });
    const keys = ['ip:127.0.0.1', 'account-ip:127.0.0.1:operator@example.org'];

    for (let attempt = 0; attempt < 4; attempt += 1) {
        assert.equal((await limiter.recordFailure(keys)).attemptsRemaining, 5 - attempt - 1);
    }
    assert.deepEqual(await limiter.recordFailure(keys), {
        locked: true,
        retryAfterSeconds: 900,
        attemptsRemaining: 0,
    });
    assert.equal((await limiter.check(keys)).locked, true);

    currentTime += 15 * 60 * 1000;
    assert.deepEqual(await limiter.check(keys), {
        locked: false,
        attemptsRemaining: 5,
    });
});

test('password recovery validates and normalizes email before checking admin accounts', async () => {
    const lookedUpEmails = [];
    const handler = createPasswordRecoveryHandler({
        lookupAdmin: async (email) => {
            lookedUpEmails.push(email);
            return email === 'operator@example.com' ? { id: 2 } : null;
        },
        getSupportWaNumber: () => '6281234567890',
        limiter: createPasswordRecoveryLimiter(),
        log: () => {},
        logError: () => {},
    });
    const createResponse = () => ({
        statusCode: null,
        headers: {},
        status(code) {
            this.statusCode = code;
            return this;
        },
        set(name, value) {
            this.headers[name] = value;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    });
    const request = {
        ip: '127.0.0.1',
        body: { email: ' Operator@Example.com ' },
    };

    const invalidResponse = createResponse();
    await handler({ ...request, body: { email: 'not-an-email' } }, invalidResponse);
    assert.equal(invalidResponse.statusCode, 400);
    assert.deepEqual(lookedUpEmails, []);

    const successResponse = createResponse();
    await handler(request, successResponse);
    assert.equal(successResponse.statusCode, 200);
    assert.deepEqual(successResponse.body, {
        accountFound: true,
        supportWaNumber: '6281234567890',
    });

    const missingAccountResponse = createResponse();
    await handler({ ...request, body: { email: 'missing@example.com' } }, missingAccountResponse);
    assert.equal(missingAccountResponse.statusCode, 200);
    assert.deepEqual(missingAccountResponse.body, {
        accountFound: false,
        supportWaNumber: null,
    });
    assert.deepEqual(lookedUpEmails, ['operator@example.com', 'missing@example.com']);
});

test('support WhatsApp number is normalized from backend configuration and rejected if invalid', () => {
    const previousValue = process.env.SUPPORT_WA_NUMBER;

    try {
        process.env.SUPPORT_WA_NUMBER = '+62 812-3456-7890';
        assert.equal(readSupportWaNumber(), '6281234567890');

        process.env.SUPPORT_WA_NUMBER = 'invalid';
        assert.equal(readSupportWaNumber(), null);
    } finally {
        if (previousValue === undefined) delete process.env.SUPPORT_WA_NUMBER;
        else process.env.SUPPORT_WA_NUMBER = previousValue;
    }
});

test('password recovery lookup only searches regular admin accounts case-insensitively', async () => {
    const originalFindOne = Admin.findOne;
    let query;
    Admin.findOne = async (options) => {
        query = options;
        return null;
    };

    try {
        await findAdminByEmail('operator@example.com');
        assert.deepEqual(query.attributes, ['id']);
        assert.deepEqual(query.where[Op.and][0], { role: 'admin' });
        assert.equal(query.where[Op.and].length, 2);
    } finally {
        Admin.findOne = originalFindOne;
    }
});

test('password recovery rate limit blocks further requests in its time window', () => {
    let currentTime = 1000;
    const limiter = createPasswordRecoveryLimiter({
        maxRequests: 2,
        windowMs: 60000,
        now: () => currentTime,
    });

    assert.equal(limiter.consume('127.0.0.1').allowed, true);
    assert.equal(limiter.consume('127.0.0.1').allowed, true);
    assert.deepEqual(limiter.consume('127.0.0.1'), {
        allowed: false,
        retryAfterSeconds: 60,
    });

    currentTime += 60000;
    assert.equal(limiter.consume('127.0.0.1').allowed, true);
});

test('password recovery handler returns 429 when the caller exceeds its request limit', async () => {
    const limiter = createPasswordRecoveryLimiter({ maxRequests: 1 });
    const handler = createPasswordRecoveryHandler({
        lookupAdmin: async () => null,
        limiter,
        log: () => {},
        logError: () => {},
    });
    const createResponse = () => ({
        statusCode: null,
        headers: {},
        status(code) {
            this.statusCode = code;
            return this;
        },
        set(name, value) {
            this.headers[name] = value;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    });
    const request = {
        ip: '127.0.0.1',
        body: { email: 'operator@example.com' },
    };

    await handler(request, createResponse());
    const limitedResponse = createResponse();
    await handler(request, limitedResponse);

    assert.equal(limitedResponse.statusCode, 429);
    assert.equal(limitedResponse.headers['Retry-After'], '900');
});

test('password recovery lookup failures return a service error without exposing account details', async () => {
    const response = createControllerResponse();
    const handler = createPasswordRecoveryHandler({
        lookupAdmin: async () => {
            throw new Error('Database connection details');
        },
        limiter: createPasswordRecoveryLimiter(),
        log: () => {},
        logError: () => {},
    });

    await handler({
        ip: '127.0.0.1',
        body: { email: 'operator@example.com' },
    }, response);

    assert.equal(response.statusCode, 503);
    assert.doesNotMatch(response.body.message, /Database connection details/);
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

test('clinic migration adds missing practice schedule columns', async () => {
    const queries = [];
    const sequelize = {
        async query(sql) {
            queries.push(sql);
            if (sql === 'SHOW COLUMNS FROM jadwal_praktik') {
                return [[
                    { Field: 'id' },
                    { Field: 'dokter_id' },
                    { Field: 'hari' },
                    { Field: 'jam_mulai' },
                    { Field: 'jam_selesai' },
                    { Field: 'ruang' },
                    { Field: 'is_active' },
                    { Field: 'klinik_id' }
                ]];
            }
            return [];
        }
    };

    await ensureJadwalPraktikSchema(sequelize);

    assert.deepEqual(queries.slice(1), [
        'ALTER TABLE jadwal_praktik ADD COLUMN kuota_pasien INT NULL',
        'ALTER TABLE jadwal_praktik ADD COLUMN status_libur TINYINT(1) NOT NULL DEFAULT 0',
        'ALTER TABLE jadwal_praktik ADD COLUMN catatan VARCHAR(255) NULL'
    ]);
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

test('admin write requests require a valid session cookie, allowed Origin, and CSRF token', async () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const originalFindByPk = Admin.findByPk;
    process.env.JWT_SECRET = 'test-secret-for-cookie-csrf-check';
    const csrfToken = 'test-csrf-token';
    const token = jwt.sign({ id: 8, csrfToken }, process.env.JWT_SECRET);
    Admin.findByPk = async () => ({ id: 8, username: 'operator', email: 'operator@example.org', role: 'admin' });

    const createRequest = (headers = {}) => ({
        method: 'POST',
        headers: { cookie: `admin_token=${token}`, ...headers },
        get(name) {
            return this.headers[name.toLowerCase()];
        },
    });

    try {
        const missingCsrfResponse = createControllerResponse();
        let missingCsrfNextCalled = false;
        await protects(createRequest({ origin: 'http://localhost:5173' }), missingCsrfResponse, () => {
            missingCsrfNextCalled = true;
        });
        assert.equal(missingCsrfResponse.statusCode, 403);
        assert.equal(missingCsrfNextCalled, false);

        const validResponse = createControllerResponse();
        let validNextCalled = false;
        const validRequest = createRequest({
            origin: 'http://localhost:5173',
            'x-csrf-token': csrfToken,
        });
        await protects(validRequest, validResponse, () => {
            validNextCalled = true;
        });
        assert.equal(validNextCalled, true);
        assert.equal(validRequest.user.id, 8);
        assert.equal(validRequest.csrfToken, csrfToken);
    } finally {
        Admin.findByPk = originalFindByPk;
        if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalJwtSecret;
    }
});

test('health endpoint and API not-found response are available', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.equal(health.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(health.headers.get('content-security-policy'), API_CSP);
    assert.equal(health.headers.get('content-security-policy-report-only'), null);
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('strict-transport-security'), null);

    const missing = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { message: 'Endpoint not found' });
});

test('CORS only returns browser access headers for configured origins', async () => {
    const allowedOrigin = (process.env.CORS_ORIGINS || 'http://localhost:5173')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)[0];
    const allowed = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: allowedOrigin },
    });
    assert.equal(allowed.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');

    const denied = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://not-allowed.invalid' },
    });
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
});

test('logout clears the HttpOnly admin session cookie', async () => {
    const response = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie'), /admin_token=;/);
    assert.match(response.headers.get('set-cookie'), /HttpOnly/);
    assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
});

test('password recovery endpoint rejects malformed submissions', async () => {
    const response = await fetch(`${baseUrl}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
    });

    assert.equal(response.status, 400);
    assert.match((await response.json()).message, /email akun yang valid/);
});

test('admin writes require an authenticated cookie session', async () => {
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
