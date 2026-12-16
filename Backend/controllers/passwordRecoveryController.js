const { Op, col, fn, where } = require('sequelize');
const Admin = require('../models/Admin');
const { createPasswordRecoveryLimiter } = require('../utils/passwordRecoveryLimiter');

const requestLimiter = createPasswordRecoveryLimiter();

function readSupportWaNumber() {
    const number = (process.env.SUPPORT_WA_NUMBER || '').replace(/\D/g, '');
    return /^[1-9]\d{7,14}$/.test(number) ? number : null;
}

async function findAdminByEmail(email) {
    return Admin.findOne({
        attributes: ['id'],
        where: {
            [Op.and]: [
                { role: 'admin' },
                where(fn('LOWER', col('email')), email),
            ],
        },
    });
}

function createPasswordRecoveryHandler({
    lookupAdmin = findAdminByEmail,
    getSupportWaNumber = readSupportWaNumber,
    limiter = requestLimiter,
    log = (event, metadata) => console.info(event, metadata),
    logError = (error) =>
        console.error('Password recovery lookup failed:', error.code || error.name || 'unknown error'),
} = {}) {
    return async (req, res) => {
        const ipAddress = req.ip || req.socket?.remoteAddress || 'unknown';
        const rateLimit = limiter.consume(ipAddress);
        if (!rateLimit.allowed) {
            res.set('Retry-After', String(rateLimit.retryAfterSeconds));
            return res.status(429).json({
                message: 'Terlalu banyak permintaan. Silakan coba lagi nanti.',
                retryAfterSeconds: rateLimit.retryAfterSeconds,
            });
        }

        const { email } = req.body || {};
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (normalizedEmail.length > 254
            || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
            || /[\u0000-\u001F\u007F]/.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Masukkan email akun yang valid.',
            });
        }

        log('Password recovery lookup requested', { ipAddress });
        try {
            const admin = await lookupAdmin(normalizedEmail);
            return res.status(200).json({
                accountFound: Boolean(admin),
                supportWaNumber: admin ? getSupportWaNumber() : null,
            });
        } catch (error) {
            logError(error);
            return res.status(503).json({
                message: 'Akun belum dapat diperiksa. Silakan coba lagi beberapa saat.',
            });
        }
    };
}

module.exports = { createPasswordRecoveryHandler, findAdminByEmail, readSupportWaNumber };
