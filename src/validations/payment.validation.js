const { z } = require('zod');

// proof_file_name tidak diterima dari body, hanya terisi lewat endpoint upload bukti
const createPaymentSchema = z.object({
  amount: z.number().int('Nominal harus bilangan bulat').positive('Nominal harus lebih dari 0'),
  paid_at: z.iso.date('Format tanggal bayar harus YYYY-MM-DD'),
  method: z.string().trim().max(30, 'Metode pembayaran maksimal 30 karakter').nullish(),
  note: z.string().trim().max(255, 'Catatan maksimal 255 karakter').nullish(),
});

const updatePaymentSchema = createPaymentSchema.partial();

module.exports = { createPaymentSchema, updatePaymentSchema };