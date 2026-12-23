const { fail } = require('../utils/response');

// Memastikan semua parameter id di URL (id, subscriptionId, groupId) adalah bilangan bulat positif.
// Tanpa ini PostgreSQL menolak nilai seperti "abc" untuk kolom BIGINT dan server membalas 500.
function validateId(req, res, next) {
  const valid = Object.values(req.params).every((value) => /^[1-9]\d*$/.test(value));
  if (!valid) return fail(res, 'ID tidak valid', 400);
  next();
}

module.exports = validateId;
