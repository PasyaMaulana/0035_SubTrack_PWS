// Nilai khusus test, tidak memakai database, secret, dan API key asli dari .env
process.env.DB_NAME = 'database_tiruan';
process.env.DB_HOST = 'database-tidak-dipakai.invalid';
process.env.JWT_ACCESS_SECRET = 'secret-access-khusus-test';
process.env.JWT_REFRESH_SECRET = 'secret-refresh-khusus-test';
process.env.GEMINI_API_KEY = 'key-khusus-test';
process.env.GEMINI_MODEL = 'model-test';
process.env.SUPABASE_URL = 'https://storage-test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key-khusus-test';
process.env.RATE_LIMIT = 'off'; // dinyalakan lagi di rateLimit.test.js
