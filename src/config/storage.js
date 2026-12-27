// Konfigurasi Supabase Storage. Di Vercel, URL dan key terisi otomatis dari integrasi Supabase.
module.exports = {
  url: process.env.SUPABASE_URL,
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  bucket: 'payment-proofs', // bucket private, dibuat lewat dashboard Supabase
};
