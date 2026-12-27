const { z } = require('zod');

const messageSchema = z.object({
  // Role system tidak diterima supaya instruksi chatbot tidak bisa diubah dari luar
  role: z.enum(['user', 'assistant'], 'Role pesan harus user atau assistant'),
  content: z.string().trim().min(1, 'Pesan tidak boleh kosong').max(2000, 'Pesan maksimal 2000 karakter'),
});

const chatSchema = z.object({
  messages: z
    .array(messageSchema, 'Messages harus berupa array')
    .min(1, 'Minimal 1 pesan')
    .max(20, 'Maksimal 20 pesan')
    .refine((messages) => messages.at(-1)?.role === 'user', 'Pesan terakhir harus dari user'),
});

module.exports = { chatSchema };
