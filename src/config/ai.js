// Penyedia AI dicoba berurutan: Gemini dulu, lalu OpenRouter sebagai cadangan.
// Keduanya memakai format request yang sama (OpenAI chat completions).
const providers = [
  {
    name: 'gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  },
  {
    name: 'openrouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    apiKey: process.env.OPENROUTER_API_KEY,
    model: process.env.OPENROUTER_MODEL || 'openrouter/free',
  },
];

// Hanya penyedia yang API key-nya sudah diisi
module.exports = providers.filter((provider) => provider.apiKey);
