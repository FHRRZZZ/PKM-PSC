const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDir),
    filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const baseName = path.basename(file.originalname, extension)
            .replace(/[^a-z0-9-_]/gi, '-')
            .replace(/-+/g, '-')
            .slice(0, 60) || 'foto';
        callback(null, `${Date.now()}-${baseName}${extension}`);
    }
});

// Filter file: hanya JPG/JPEG yang diterima (keputusan revisi web).
const IMAGE_MIME = ['image/jpeg', 'image/jpg'];
const IMAGE_EXT = ['.jpg', '.jpeg'];

function imageFileFilter(_req, file, callback) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (IMAGE_MIME.includes(file.mimetype) && IMAGE_EXT.includes(ext)) {
        return callback(null, true);
    }
    return callback(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'foto'));
}

const imageUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFileFilter
});

// Upload file Excel tarif (xlsx/xls/csv)
const excelUpload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (['.xlsx', '.xls', '.csv'].includes(ext)) {
            return callback(null, true);
        }
        return callback(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'file'));
    }
});

module.exports = { imageUpload, excelUpload, uploadDir, IMAGE_MIME, IMAGE_EXT };
