// Error yang sudah diketahui penyebabnya, dilempar dari service dan ditangkap errorHandler
class AppError extends Error {
  constructor(message, status = 400, errors = undefined) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

module.exports = AppError;