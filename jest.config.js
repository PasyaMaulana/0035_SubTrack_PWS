module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['./tests/setup/env.js'],
  setupFilesAfterEnv: ['./tests/setup/mock.js'],
  restoreMocks: true, // semua mock dikembalikan setelah setiap test
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
};
