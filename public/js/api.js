// Semua request ke API lewat file ini
const BASE = '/api/v1';
const KEY = 'subtrack_session';

export const session = {
  get: () => JSON.parse(sessionStorage.getItem(KEY) || 'null'),
  set: (data) => sessionStorage.setItem(KEY, JSON.stringify(data)),
  clear: () => sessionStorage.removeItem(KEY),
};

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors; // daftar { field, message } dari validasi server
  }
}

async function send(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isFile = body instanceof FormData; // untuk file, Content-Type diisi browser
  if (body && !isFile) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(BASE + path, { method, headers, body: isFile || !body ? body : JSON.stringify(body) });
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi internet.', 0);
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(result.message || 'Terjadi kesalahan pada server', response.status, result.errors);
  return result.data;
}

// Hanya satu refresh yang berjalan. Request lain ikut menunggu hasilnya, karena refresh token
// lama yang dipakai dua kali dianggap dicuri dan membuat sesi dicabut server.
let refreshing = null;
function refreshSession() {
  refreshing ??= (async () => {
    const current = session.get();
    const tokens = await send('POST', '/auth/refresh', { refreshToken: current.refreshToken });
    session.set({ ...current, ...tokens });
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function api(method, path, body) {
  const token = session.get()?.accessToken;
  try {
    return await send(method, path, body, token);
  } catch (err) {
    if (err.status !== 401 || !token) throw err;
  }

  try {
    // Dilewati kalau request lain sudah memperbarui token lebih dulu
    if (session.get()?.accessToken === token) await refreshSession();
  } catch (err) {
    if (err.status !== 401) throw err; // server gagal, sesi tidak perlu dihapus
    session.clear();
    window.dispatchEvent(new Event('session-expired'));
    throw new ApiError('Sesi berakhir, silakan masuk lagi', 401);
  }
  return send(method, path, body, session.get()?.accessToken);
}

export async function signIn(path, body) {
  const { user, accessToken, refreshToken } = await send('POST', path, body);
  session.set({ user, accessToken, refreshToken });
}

export async function signOut() {
  await api('POST', '/auth/logout').catch(() => {}); // tetap keluar walau server gagal
  session.clear();
}
