const { sequelize, Sequelize } = require('../../src/models');

// Dijalankan sebelum setiap test: database dan Gemini asli tidak pernah dihubungi
beforeEach(() => {
  jest.spyOn(sequelize, 'query').mockRejectedValue(new Error('Test mencoba memakai database asli, mock belum dibuat'));
  jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Test mencoba memakai internet, mock belum dibuat'));
  jest.spyOn(console, 'error').mockImplementation(() => {});

  // instance.update() memakai save(), jadi perubahan data hanya terjadi di memori
  jest.spyOn(Sequelize.Model.prototype, 'save').mockImplementation(async function save() {
    return this;
  });
  jest.spyOn(Sequelize.Model.prototype, 'destroy').mockResolvedValue();
});
