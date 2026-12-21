const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { createPasswordRecoveryHandler } = require('../controllers/passwordRecoveryController');
const { protects } = require('../middleware/protect');
const Admin = require('../models/Admin');
const { clearAdminTokenCookie } = require('../utils/adminTokenCookie');

const { login } = authController;

router.post('/login', login);
router.post('/forgot-password', createPasswordRecoveryHandler());

router.post('/logout', (_req, res) => {
    clearAdminTokenCookie(res);
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({ message: 'Logged out' });
});

router.get('/me', protects, async (req, res) => {
    try {
        const admin = await Admin.findByPk(req.user.id, {
            attributes: ['id', 'username', 'email', 'role']
        });
        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }
        res.set('Cache-Control', 'no-store');
        return res.status(200).json({ user: admin, csrfToken: req.csrfToken });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
