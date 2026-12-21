const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { clearAdminTokenCookie, readAdminToken } = require('../utils/adminTokenCookie');
const { isAllowedOrigin } = require('../utils/corsOrigins');

exports.protects = async (req, res, next) => {
    const token = readAdminToken(req);
    if (!token) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not configured');
        return res.status(500).json({ message: 'Server error' });
    }

    let tokenUser;
    try {
        tokenUser = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        clearAdminTokenCookie(res);
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        const csrfToken = req.get('x-csrf-token');
        if (!isAllowedOrigin(req.get('origin')) || !tokenUser.csrfToken || csrfToken !== tokenUser.csrfToken) {
            return res.status(403).json({ message: 'Invalid CSRF token' });
        }
    }

    try {
        const user = await Admin.findByPk(tokenUser.id, {
            attributes: ['id', 'username', 'email', 'role']
        });
        if (!user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        if (!['admin', 'superadmin'].includes(user.role)) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        req.user = user;
        req.csrfToken = tokenUser.csrfToken;
        return next();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error' });
    }
};

exports.requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Forbidden' });
    }
    return next();
};

exports.requireSuperadmin = exports.requireRole('superadmin');
