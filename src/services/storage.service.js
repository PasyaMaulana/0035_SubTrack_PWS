const { createClient } = require('@supabase/supabase-js');
const AppError = require('../utils/AppError');
const storage = require('../config/storage');

function getBucket() {
  if (!storage.url || !storage.serviceKey) throw new Error('SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi');
  return createClient(storage.url, storage.serviceKey, { auth: { persistSession: false } }).storage.from(storage.bucket);
}

// Menjalankan satu perintah ke Supabase Storage, semua kegagalan menjadi 503
async function run(command) {
  try {
    const { data, error } = await command(getBucket());
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Storage gagal:', err.message); // detail hanya dicatat di server
    throw new AppError('Penyimpanan file sedang tidak tersedia, coba lagi nanti', 503);
  }
}

const upload = (path, file) => run((bucket) => bucket.upload(path, file.buffer, { contentType: file.mimetype }));

// Link sementara, karena bucket private tidak bisa dibuka langsung
async function createSignedUrl(path, expiresIn) {
  const { signedUrl } = await run((bucket) => bucket.createSignedUrl(path, expiresIn));
  return signedUrl;
}

const remove = (path) => run((bucket) => bucket.remove([path]));

module.exports = { upload, createSignedUrl, remove };
