const crypto = require('crypto');
const bcrypt = require('bcrypt');
const Admin = require('../models/Admin');
const jwt = require('jsonwebtoken');
const ActivityLog = require('../models/ActivityLog');
const LoginAttempt = require('../models/LoginAttempt');
const { setAdminTokenCookie } = require('../utils/adminTokenCookie');
const {
    createLoginAttemptLimiter,
    createMysqlLoginAttemptStore,
} = require('../utils/loginAttemptLimiter');

const loginAttempts = createLoginAttemptLimiter({
    store: createMysqlLoginAttemptStore({ model: LoginAttempt }),
});

async function sendLoginFailure(res, attemptKeys) {
    const failedAttempt = await loginAttempts.recordFailure(attemptKeys);
    if (failedAttempt.locked) {
        res.set('Retry-After', String(failedAttempt.retryAfterSeconds));
        return res.status(429).json({
            message: `Terlalu banyak percobaan login. Coba lagi dalam ${failedAttempt.retryAfterSeconds} detik.`,
            retryAfterSeconds: failedAttempt.retryAfterSeconds,
            attemptsRemaining: 0,
        });
    }
    return res.status(401).json({
        message: 'Email atau kata sandi salah.',
        attemptsRemaining: failedAttempt.attemptsRemaining,
    });
}

function generateToken(user, csrfToken) {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }
    return jwt.sign(
        { id: user.id, username: user.username, email: user.email, role: user.role, csrfToken },
        process.env.JWT_SECRET,
        { expiresIn: '7h' }
    );
}

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (typeof email !== 'string' || !email.trim()
            || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'email and password are required' });
        }
        const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
        const normalizedEmail = email.trim().toLowerCase();
        const attemptKeys = [`ip:${clientIp}`, `account-ip:${clientIp}:${normalizedEmail}`];
        const attemptState = await loginAttempts.check(attemptKeys);
        if (attemptState.locked) {
            res.set('Retry-After', String(attemptState.retryAfterSeconds));
            return res.status(429).json({
                message: `Terlalu banyak percobaan login. Coba lagi dalam ${attemptState.retryAfterSeconds} detik.`,
                retryAfterSeconds: attemptState.retryAfterSeconds,
                attemptsRemaining: 0,
            });
        }

        const user = await Admin.findOne({ where: { email: email.trim() } });
        if (!user) {
            return sendLoginFailure(res, attemptKeys);
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return sendLoginFailure(res, attemptKeys);
        }

        await loginAttempts.reset(attemptKeys);
        const csrfToken = crypto.randomBytes(32).toString('base64url');
        const token = generateToken(user, csrfToken);
        await ActivityLog.create({
            admin_id: user.id,
            admin_username: user.username,
            admin_role: user.role,
            action: 'LOGIN',
            method: 'POST',
            path: '/api/auth/login',
            status: 200,
            ip_address: req.ip,
        });
        setAdminTokenCookie(res, token);
        res.set('Cache-Control', 'no-store');
        return res.status(200).json({
            csrfToken,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error' });
    }
};
