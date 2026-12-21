const express = require("express");
const klinikController = require("../controllers/klinikController");
const { protects, requireRole } = require("../middleware/protect");
const { imageUpload, validateImageUploads } = require("../middleware/upload");
const { sanitizeRequest } = require("../utils/inputSanitizer");

const router = express.Router();
const requireSuperadmin = requireRole('admin', 'superadmin');

// Klinik utama tunggal
router.get("/daftar", klinikController.getKlinikProfiles);

// Profil klinik terpilih/utama (kompatibilitas API lama)
router.get("/profil", klinikController.getKlinikProfile);
router.put(
  "/profil",
  protects,
  requireSuperadmin,
  imageUpload.single("foto"),
  validateImageUploads,
  sanitizeRequest,
  klinikController.updateKlinikProfile,
);

// Jam operasional
router.get("/jam-operasional", klinikController.getAllJamOperasional);
router.post(
  "/jam-operasional",
  protects,
  requireSuperadmin,
  klinikController.createJamOperasional,
);
router.put(
  "/jam-operasional/:id",
  protects,
  requireSuperadmin,
  klinikController.updateJamOperasional,
);
router.delete(
  "/jam-operasional/:id",
  protects,
  requireSuperadmin,
  klinikController.deleteJamOperasional,
);

// Dokter & jadwal praktik
router.get("/dokter", klinikController.getAllDokter);
router.get("/dokter/:id", klinikController.getDokterById);
router.post(
  "/dokter",
  protects,
  requireSuperadmin,
  imageUpload.single("foto"),
  validateImageUploads,
  sanitizeRequest,
  klinikController.createDokter,
);
router.put(
  "/dokter/:id",
  protects,
  requireSuperadmin,
  imageUpload.single("foto"),
  validateImageUploads,
  sanitizeRequest,
  klinikController.updateDokter,
);
router.delete("/dokter/:id", protects, requireSuperadmin, klinikController.deleteDokter);

// Jadwal praktik
router.get("/jadwal-praktik", klinikController.getAllJadwal);
router.post("/jadwal-praktik", protects, requireSuperadmin, klinikController.createJadwal);
router.put("/jadwal-praktik/:id", protects, requireSuperadmin, klinikController.updateJadwal);
router.delete("/jadwal-praktik/:id", protects, requireSuperadmin, klinikController.deleteJadwal);

// Struktur organisasi
router.get("/struktur-organisasi", klinikController.getAllStruktur);
router.post(
  "/struktur-organisasi",
  protects,
  requireSuperadmin,
  imageUpload.single("foto"),
  validateImageUploads,
  sanitizeRequest,
  klinikController.createStruktur,
);
router.put(
  "/struktur-organisasi/:id",
  protects,
  requireSuperadmin,
  imageUpload.single("foto"),
  validateImageUploads,
  sanitizeRequest,
  klinikController.updateStruktur,
);
router.delete(
  "/struktur-organisasi/:id",
  protects,
  requireSuperadmin,
  klinikController.deleteStruktur,
);

// Alur & syarat berobat
router.get("/alur-berobat/kategori", klinikController.getAllKategoriAlur);
router.post("/alur-berobat/kategori", protects, requireSuperadmin, klinikController.createKategoriAlur);
router.put("/alur-berobat/kategori/:id", protects, requireSuperadmin, klinikController.updateKategoriAlur);
router.delete("/alur-berobat/kategori/:id", protects, requireSuperadmin, klinikController.deleteKategoriAlur);
router.get("/alur-berobat", klinikController.getAllAlur);
router.post("/alur-berobat", protects, requireSuperadmin, klinikController.createAlur);
router.put("/alur-berobat/:id", protects, requireSuperadmin, klinikController.updateAlur);
router.delete("/alur-berobat/:id", protects, requireSuperadmin, klinikController.deleteAlur);

module.exports = router;
