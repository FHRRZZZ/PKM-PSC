const bcrypt = require('bcrypt');
const Admin = require('../models/Admin');
const jwt = require('jsonwebtoken');
const ActivityLog = require('../models/ActivityLog');
const { createLoginAttemptLimiter } = require('../utils/loginAttemptLimiter');

const loginAttempts = createLoginAttemptLimiter();

function sendLoginFailure(res, attemptKey) {
    const failedAttempt = loginAttempts.recordFailure(attemptKey);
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

function generateToken(user) {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }
    return jwt.sign(
        { id: user.id, username: user.username, email: user.email, role: user.role },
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
        const attemptKey = req.ip || req.socket.remoteAddress || 'unknown';
        const attemptState = loginAttempts.check(attemptKey);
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
            return sendLoginFailure(res, attemptKey);
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return sendLoginFailure(res, attemptKey);
        }

        loginAttempts.reset(attemptKey);
        const token = generateToken(user);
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
        return res.status(200).json({
            token,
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
