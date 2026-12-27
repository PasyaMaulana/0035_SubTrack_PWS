// Pindah halaman tanpa memuat ulang web. app.js mendengarkan event "navigate" lalu menampilkan halamannya.
export function navigate(path, { replace = false } = {}) {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', path);
  window.dispatchEvent(new Event('navigate'));
}

// Klik pada link di dalam web ditangani di sini. Ctrl+klik dan link ke luar tetap memakai cara biasa browser.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="/"]');
  const isPlainClick = event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  if (!link || link.target || !isPlainClick || event.defaultPrevented) return;
  event.preventDefault();
  navigate(link.getAttribute('href'));
});
