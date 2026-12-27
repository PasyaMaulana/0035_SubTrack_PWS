const chatService = require('../services/chat.service');
const { ok } = require('../utils/response');

// POST /api/v1/chat
async function chat(req, res) {
  const data = await chatService.chat(req.user, req.body.messages);
  return ok(res, 'Chatbot berhasil menjawab', data);
}

module.exports = { chat };
