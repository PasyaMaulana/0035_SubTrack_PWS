// Dasar yang dipakai semua komponen: membuat elemen dan mengolah tanggal

// Membuat elemen. Teks selalu dipasang sebagai teks biasa, jadi data dari API tidak bisa menjadi HTML.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'style') Object.entries(value).forEach(([name, v]) => el.style.setProperty(name, v));
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
  return el;
}

const TIMEZONE = 'Asia/Jakarta';
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: TIMEZONE }); // YYYY-MM-DD
export const parseDate = (text) => new Date(`${text}T00:00:00Z`);
export const formatDate = (text) =>
  text ? parseDate(text).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-';
export const daysUntil = (text) => Math.round((parseDate(text) - parseDate(today())) / 86400000);
