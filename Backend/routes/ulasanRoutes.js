const express = require('express');
const controller = require('../controllers/ulasanController');
const { protects, requireRole } = require('../middleware/protect');

const router = express.Router();
const adminOnly = [protects, requireRole('admin', 'superadmin')];

router.get('/admin', ...adminOnly, controller.listAdmin);
router.get('/', controller.listPublic);
router.post('/:id/apresiasi', controller.apresiasi); // tombol ♥ di landing page (tanpa login)
router.post('/publik', controller.createPublic); // ulasan dari pengunjung (moderasi: status draft)
router.post('/', ...adminOnly, controller.create);
router.put('/:id', ...adminOnly, controller.update);
router.delete('/:id', ...adminOnly, controller.remove);

module.exports = router;
