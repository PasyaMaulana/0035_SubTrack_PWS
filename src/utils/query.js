// Mengambil teks pencarian dari query string. ?q=a&q=b menghasilkan array, jadi hanya string yang dipakai.
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

// Mengambil nilai query hanya jika termasuk daftar yang diizinkan (contoh: status, kategori)
const oneOf = (value, allowed) => (allowed.includes(value) ? value : undefined);

module.exports = { text, oneOf };
