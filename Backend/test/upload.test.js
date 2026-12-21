const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const sharp = require('sharp');
const XLSX = require('xlsx');
const {
    uploadDir,
    uploadTempDir,
    validateExcelUpload,
    validateImageUploads,
} = require('../middleware/upload');

function runMiddleware(middleware, req) {
    return new Promise((resolve, reject) => {
        const res = {
            statusCode: null,
            body: null,
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(body) {
                this.body = body;
                resolve({ req, res: this });
            },
        };
        middleware(req, res, (error) => {
            if (error) reject(error);
            else resolve({ req, res });
        }).catch(reject);
    });
}

test('image upload rejects spoofed JPEG content and removes the temporary file', async () => {
    const sourcePath = path.join(uploadTempDir, `${crypto.randomUUID()}.jpg`);
    await fs.writeFile(sourcePath, Buffer.from('not a jpeg'));

    const { res } = await runMiddleware(validateImageUploads, {
        file: { path: sourcePath, originalname: 'photo.jpg', mimetype: 'image/jpeg' },
    });

    assert.equal(res.statusCode, 400);
    await assert.rejects(fs.access(sourcePath), { code: 'ENOENT' });
});

test('valid JPEG upload is decoded, re-encoded, and stored as a sanitized JPEG', async () => {
    const sourcePath = path.join(uploadTempDir, `${crypto.randomUUID()}.jpeg`);
    const image = await sharp({
        create: {
            width: 2,
            height: 2,
            channels: 3,
            background: { r: 120, g: 40, b: 60 },
        },
    }).jpeg().toBuffer();
    await fs.writeFile(sourcePath, image);

    let outputPath;
    try {
        const { req, res } = await runMiddleware(validateImageUploads, {
            file: { path: sourcePath, originalname: 'photo.jpeg', mimetype: 'image/jpeg' },
        });
        outputPath = req.file.path;
        assert.equal(res.statusCode, null);
        assert.equal(req.file.mimetype, 'image/jpeg');
        assert.match(req.file.filename, /^[0-9a-f-]+\.jpg$/i);
        assert.deepEqual(
            (({ format, width, height }) => ({ format, width, height }))(await sharp(outputPath).metadata()),
            { format: 'jpeg', width: 2, height: 2 }
        );
        await assert.rejects(fs.access(sourcePath), { code: 'ENOENT' });
    } finally {
        if (outputPath) await fs.rm(path.join(uploadDir, path.basename(outputPath)), { force: true });
        await fs.rm(sourcePath, { force: true });
    }
});

test('Excel upload rejects a file whose content does not match its extension', async () => {
    const filePath = path.join(uploadTempDir, `${crypto.randomUUID()}.xlsx`);
    await fs.writeFile(filePath, Buffer.from('plain text,not a workbook'));

    const { res } = await runMiddleware(validateExcelUpload, {
        file: { path: filePath, originalname: 'prices.xlsx' },
    });

    assert.equal(res.statusCode, 400);
    await assert.rejects(fs.access(filePath), { code: 'ENOENT' });
});

test('CSV and XLSX uploads with matching content remain accepted', async () => {
    const csvPath = path.join(uploadTempDir, `${crypto.randomUUID()}.csv`);
    const xlsxPath = path.join(uploadTempDir, `${crypto.randomUUID()}.xlsx`);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Category'], ['General']]), 'Prices');
    await fs.writeFile(csvPath, 'Category,Item,Price\nGeneral,Visit,100');
    await fs.writeFile(xlsxPath, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));

    try {
        const csvResult = await runMiddleware(validateExcelUpload, {
            file: { path: csvPath, originalname: 'prices.csv' },
        });
        const xlsxResult = await runMiddleware(validateExcelUpload, {
            file: { path: xlsxPath, originalname: 'prices.xlsx' },
        });
        assert.equal(csvResult.res.statusCode, null);
        assert.equal(xlsxResult.res.statusCode, null);
    } finally {
        await fs.rm(csvPath, { force: true });
        await fs.rm(xlsxPath, { force: true });
    }
});
