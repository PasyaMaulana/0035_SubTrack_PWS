const aiService = require('../../src/services/ai.service');

const messages = [{ role: 'user', content: 'Halo' }];
const geminiReply = (content, status = 200) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });

describe('Unit: services/ai.service', () => {
  it('mengirim pesan ke Gemini dan mengembalikan jawabannya', async () => {
    fetch.mockResolvedValue(geminiReply(' Halo juga '));
    await expect(aiService.complete(messages)).resolves.toBe('Halo juga');

    const [url, options] = fetch.mock.calls[0];
    expect(url).toContain('generativelanguage.googleapis.com');
    expect(options.headers.Authorization).toBe('Bearer key-khusus-test');
    expect(JSON.parse(options.body)).toMatchObject({ model: 'model-test', messages });
  });

  it.each([
    ['kena limit', () => fetch.mockResolvedValue(geminiReply('', 429))],
    ['jawaban kosong', () => fetch.mockResolvedValue(geminiReply(''))],
    ['jaringan mati', () => fetch.mockRejectedValue(new Error('ECONNREFUSED'))],
  ])('Gemini %s menjadi 503 tanpa membocorkan detail', async (_, arrange) => {
    arrange();
    await expect(aiService.complete(messages)).rejects.toMatchObject({
      status: 503,
      message: 'Chatbot sedang tidak tersedia, coba lagi nanti',
    });
  });
});
