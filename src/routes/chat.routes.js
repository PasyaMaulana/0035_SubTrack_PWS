const express = require('express');
const { authenticate } = require('../middlewares/auth');
const { chatLimiter } = require('../middlewares/rateLimit');
const validate = require('../middlewares/validate');
const { chatSchema } = require('../validations/chat.validation');
const chatController = require('../controllers/chat.controller');

const router = express.Router();

router.post('/', authenticate, chatLimiter, validate(chatSchema), chatController.chat);

module.exports = router;
