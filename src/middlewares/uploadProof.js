const multer = require('multer');
const { fail } = require('../utils/response');

const MAX_SIZE_MB = 2;

// Byte pertama file asli. Tipe dari client tidak dipercaya karena file .exe bisa dinamai .jpg
const SIGNATURES = [
  { mimetype: 'image/jpeg', extension: 'jpg', bytes: Buffer.from([0xff, 0xd8, 0xff]) },
  { mimetype: 'image/png', extension: 'png', bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
  { mimetype: 'application/pdf', extension: 'pdf', bytes: Buffer.from('%PDF') },
];

// Disimpan di memori, bukan di folder, karena folder project di Vercel tidak bisa ditulisi
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024, files: 1 },
}).single('proof');

function uploadProof(req, res, next) {
  upload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return fail(res, `Ukuran file maksimal ${MAX_SIZE_MB} MB`, 400);
    if (err) return fail(res, 'Upload tidak valid, kirim satu file di field "proof"', 400);
    if (!req.file) return fail(res, 'File bukti wajib diisi di field "proof"', 400);

    const type = SIGNATURES.find(({ bytes }) => req.file.buffer.subarray(0, bytes.length).equals(bytes));
    if (!type) return fail(res, 'File harus berupa JPG, PNG, atau PDF', 400);

    req.file.mimetype = type.mimetype;
    req.file.extension = type.extension;
    next();
  });
}

module.exports = uploadProof;
