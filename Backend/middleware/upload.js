const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');

const uploadDir = path.join(__dirname, '..', 'uploads');
const uploadTempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pkm-psc-upload-'));
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadTempDir),
    filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, `${crypto.randomUUID()}${extension}`);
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

const MAX_IMAGE_PIXELS = 40_000_000;
const XLS_SIGNATURE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

class InvalidImageError extends Error {}

async function removeFile(filePath) {
    try {
        await fs.promises.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
}

function getImageFiles(req) {
    if (req.file) return [{ field: null, file: req.file }];
    if (!req.files || Array.isArray(req.files)) return [];
    return Object.entries(req.files).flatMap(([field, files]) =>
        files.map((file) => ({ field, file }))
    );
}

async function reencodeJpeg(sourcePath, outputPath) {
    let metadata;
    try {
        metadata = await sharp(sourcePath, { limitInputPixels: MAX_IMAGE_PIXELS }).metadata();
    } catch {
        throw new InvalidImageError('Invalid JPEG data');
    }
    if (
        metadata.format !== 'jpeg' ||
        !metadata.width ||
        !metadata.height ||
        metadata.width * metadata.height > MAX_IMAGE_PIXELS
    ) {
        throw new InvalidImageError('Invalid JPEG data');
    }

    try {
        await sharp(sourcePath, {
            limitInputPixels: MAX_IMAGE_PIXELS,
            failOn: 'warning',
        })
            .rotate()
            .jpeg({ quality: 88 })
            .toFile(outputPath);
    } catch (error) {
        if (['EACCES', 'EIO', 'EMFILE', 'ENOSPC', 'ENOENT'].includes(error.code)) throw error;
        throw new InvalidImageError('Invalid JPEG data');
    }
}

async function cleanupPaths(paths) {
    for (const filePath of new Set(paths.filter(Boolean))) {
        try {
            await removeFile(filePath);
        } catch (error) {
            console.error('Upload cleanup failed:', error.message);
        }
    }
}

async function validateImageUploads(req, res, next) {
    const entries = getImageFiles(req);
    if (entries.length === 0) return next();

    const outputPaths = [];
    const processed = [];
    try {
        for (const entry of entries) {
            const filename = `${crypto.randomUUID()}.jpg`;
            const outputPath = path.join(uploadDir, filename);
            outputPaths.push(outputPath);
            await reencodeJpeg(entry.file.path, outputPath);
            processed.push({
                field: entry.field,
                file: {
                    ...entry.file,
                    filename,
                    path: outputPath,
                    mimetype: 'image/jpeg',
                },
            });
        }

        for (const { file } of entries) await removeFile(file.path);
        if (req.file) {
            req.file = processed[0].file;
        } else {
            req.files = processed.reduce((files, entry) => {
                files[entry.field] = files[entry.field] || [];
                files[entry.field].push(entry.file);
                return files;
            }, {});
        }
        return next();
    } catch (error) {
        await cleanupPaths([...entries.map(({ file }) => file.path), ...outputPaths]);
        if (error instanceof InvalidImageError) {
            return res.status(400).json({ message: 'Foto harus berupa gambar JPG/JPEG yang valid' });
        }
        return next(error);
    }
}

function csvHasTextContent(buffer) {
    if (buffer.length === 0) return false;
    if (buffer.includes(0)) return false;
    return !buffer.some((byte) =>
        (byte < 0x20 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d) || byte === 0x7f
    );
}

async function validateExcelUpload(req, res, next) {
    if (!req.file) return next();

    try {
        const extension = path.extname(req.file.originalname).toLowerCase();
        const buffer = await fs.promises.readFile(req.file.path);
        const isXlsx = extension === '.xlsx' &&
            buffer.length >= 4 &&
            buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
        const isXls = extension === '.xls' &&
            buffer.length >= XLS_SIGNATURE.length &&
            buffer.subarray(0, XLS_SIGNATURE.length).equals(XLS_SIGNATURE);
        const isCsv = extension === '.csv' && csvHasTextContent(buffer);

        if (!isXlsx && !isXls && !isCsv) {
            await removeFile(req.file.path);
            return res.status(400).json({ message: 'Isi file tidak sesuai format Excel/CSV yang dipilih' });
        }
        return next();
    } catch (error) {
        await cleanupPaths([req.file.path]);
        return next(error);
    }
}

module.exports = {
    excelUpload,
    imageUpload,
    uploadDir,
    uploadTempDir,
    validateExcelUpload,
    validateImageUploads,
    IMAGE_MIME,
    IMAGE_EXT,
};
