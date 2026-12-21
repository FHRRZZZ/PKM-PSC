const express = require('express');
const controller = require('../controllers/homepageIntroController');
const { protects, requireRole } = require('../middleware/protect');
const { imageUpload, validateImageUploads } = require('../middleware/upload');
const { sanitizeRequest } = require('../utils/inputSanitizer');

const router = express.Router();
const adminOnly = [protects, requireRole('admin', 'superadmin')];

router.get('/', controller.getPublicIntros);
router.get('/admin', ...adminOnly, controller.getAdminIntros);
router.post('/', ...adminOnly, imageUpload.single('image'), validateImageUploads, sanitizeRequest, controller.createIntro);
router.put('/:id', ...adminOnly, imageUpload.single('image'), validateImageUploads, sanitizeRequest, controller.updateIntro);
router.delete('/:id', ...adminOnly, controller.deleteIntro);

module.exports = router;
