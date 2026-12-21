const express = require("express");
const tarifController = require("../controllers/tarifController");
const { protects, requireRole } = require("../middleware/protect");
const { excelUpload, validateExcelUpload } = require("../middleware/upload");
const { sanitizeRequest } = require("../utils/inputSanitizer");

const router = express.Router();
const adminOnly = [protects, requireRole("admin", "superadmin")];

// Kategori rincian tarif
router.get("/kategori", tarifController.listKategori);
router.post("/kategori", ...adminOnly, tarifController.createKategori);
router.put("/kategori/:id", ...adminOnly, tarifController.updateKategori);
router.delete("/kategori/:id", ...adminOnly, tarifController.deleteKategori);

// Item rincian tarif
router.get("/item", tarifController.listItems);
router.post("/item", ...adminOnly, tarifController.createItem);
router.put("/item/:id", ...adminOnly, tarifController.updateItem);
router.delete("/item/:id", ...adminOnly, tarifController.deleteItem);

// Upload tarif otomatis via Excel + template
router.get("/template", tarifController.template);
router.post(
  "/upload-excel",
  ...adminOnly,
  excelUpload.single("file"),
  validateExcelUpload,
  sanitizeRequest,
  tarifController.uploadExcel,
);

module.exports = router;
