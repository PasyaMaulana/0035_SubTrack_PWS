// Konfigurasi Gemini API (format request OpenAI chat completions)
module.exports = {
  url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
};
