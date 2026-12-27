const AppError = require('../utils/AppError');
const gemini = require('../config/ai');

const TIMEOUT_MS = 20000;

async function requestGemini(messages) {
  if (!gemini.apiKey) throw new Error('GEMINI_API_KEY belum diisi');

  const response = await fetch(gemini.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${gemini.apiKey}` },
    body: JSON.stringify({ model: gemini.model, messages, temperature: 0.3, max_tokens: 1500 }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`status ${response.status}`);

  const result = await response.json();
  const reply = result.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('jawaban kosong');
  return reply;
}

// Mengirim percakapan ke Gemini, semua kegagalan menjadi 503
async function complete(messages) {
  try {
    return await requestGemini(messages);
  } catch (err) {
    console.error('Chatbot gagal:', err.message); // detail hanya dicatat di server
    throw new AppError('Chatbot sedang tidak tersedia, coba lagi nanti', 503);
  }
}

module.exports = { complete };
