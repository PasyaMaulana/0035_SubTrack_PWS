const AppError = require('../utils/AppError');
const providers = require('../config/ai');

const TIMEOUT_MS = 20000;

// Mengirim pesan ke satu penyedia AI dan mengambil teks jawabannya
async function requestProvider(provider, messages) {
  const response = await fetch(provider.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.apiKey}` },
    body: JSON.stringify({ model: provider.model, messages, temperature: 0.3, max_tokens: 1500 }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`status ${response.status}`);

  const result = await response.json();
  const reply = result.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('jawaban kosong');
  return reply;
}

// Mencoba setiap penyedia sampai ada yang menjawab
async function complete(messages) {
  for (const provider of providers) {
    try {
      return await requestProvider(provider, messages);
    } catch (err) {
      console.error(`Chatbot: ${provider.name} gagal (${err.message})`); // detail hanya dicatat di server
    }
  }
  throw new AppError('Chatbot sedang tidak tersedia, coba lagi nanti', 503);
}

module.exports = { complete };
