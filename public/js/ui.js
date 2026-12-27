import { icon } from './icons.js';
import { h } from './dom.js';
import { selectControl, dateControl, numberControl, moneyControl } from './controls.js';

export * from './dom.js';

export const rupiah = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`;

export const LABELS = {
  STREAMING_VIDEO: 'Streaming video',
  MUSIK: 'Musik',
  CLOUD_STORAGE: 'Cloud storage',
  PRODUKTIVITAS: 'Produktivitas',
  GAMING: 'Gaming',
  LAINNYA: 'Lainnya',
  BULANAN: 'Bulanan',
  TRIWULAN: 'Triwulan',
  TAHUNAN: 'Tahunan',
  ACTIVE: 'Aktif',
  PAUSED: 'Dijeda',
  CANCELLED: 'Berhenti',
  LUNAS: 'Lunas',
  BELUM_LUNAS: 'Belum lunas',
};
export const CATEGORIES = ['STREAMING_VIDEO', 'MUSIK', 'CLOUD_STORAGE', 'PRODUKTIVITAS', 'GAMING', 'LAINNYA'];
export const CYCLES = ['BULANAN', 'TRIWULAN', 'TAHUNAN'];
export const STATUSES = ['ACTIVE', 'PAUSED', 'CANCELLED'];
export const toOptions = (values) => values.map((value) => [value, LABELS[value]]);

// ---------- Komponen kecil
export const button = (label, onclick, { kind = 'secondary', iconName, type = 'button', ...rest } = {}) =>
  h('button', { type, class: `btn btn-${kind}`, onclick, ...rest }, iconName && icon(iconName), h('span', {}, label));

export const iconButton = (name, label, onclick) =>
  h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, onclick }, icon(name));

const TONES = { ACTIVE: 'good', LUNAS: 'good', BELUM_LUNAS: 'warn', PAUSED: 'neutral', CANCELLED: 'neutral' };
export const badge = (status) => h('span', { class: `badge badge-${TONES[status]}` }, LABELS[status]);

export const avatar = (name) => h('span', { class: 'avatar', 'aria-hidden': 'true' }, name.trim().charAt(0).toUpperCase());

export const panel = (title, { action, className = '' } = {}, ...children) =>
  h(
    'section',
    { class: `panel ${className}` },
    title && h('div', { class: 'panel-head' }, h('h2', {}, title), action),
    ...children
  );

export const emptyState = (title, text, action) =>
  h('div', { class: 'empty' }, h('p', { class: 'empty-title' }, title), text && h('p', {}, text), action);

export const pageHead = (title, { subtitle, back, actions = [] } = {}) =>
  h(
    'header',
    { class: 'page-head' },
    h(
      'div',
      {},
      back && h('a', { class: 'back', href: back.href }, icon('back'), back.label),
      h('h1', { tabindex: '-1' }, title),
      subtitle && h('p', { class: 'muted' }, subtitle)
    ),
    h('div', { class: 'actions' }, actions)
  );

// columns: [{ label, cell(row), align, main, actions }]. Di HP setiap baris menjadi kartu: kolom main di atas,
// kolom biasa berjajar, dan kolom actions di bawah.
export const table = (caption, columns, rows) =>
  h(
    'table',
    { class: 'table', 'data-cells': columns.filter((c) => !c.main && !c.actions).length },
    h('caption', { class: 'sr-only' }, caption),
    h(
      'thead',
      {},
      h(
        'tr',
        {},
        columns.map((c) => h('th', { scope: 'col', class: c.align }, c.label))
      )
    ),
    h(
      'tbody',
      {},
      rows.map((row) =>
        h(
          'tr',
          {},
          columns.map((c) =>
            h('td', { class: `${c.align || ''} ${c.main ? 'main' : ''} ${c.actions ? 'row-actions' : ''}`, 'data-label': c.main ? null : c.label }, c.cell(row))
          )
        )
      )
    )
  );

export const skeleton = () =>
  h(
    'div',
    { class: 'skeleton', 'aria-busy': 'true' },
    h('span', { class: 'sr-only' }, 'Memuat data'),
    h('i'),
    h('i'),
    h('i', { class: 'wide' })
  );

// Memuat data lalu menampilkannya, lengkap dengan keadaan memuat dan gagal
export async function load(container, fetchData, render) {
  const ticket = Symbol('muat');
  container.ticket = ticket; // jawaban dari permintaan lama diabaikan
  if (!container.hasChildNodes()) container.replaceChildren(skeleton());
  try {
    const data = await fetchData();
    if (container.ticket === ticket) container.replaceChildren(...[render(data)].flat(Infinity).filter(Boolean));
  } catch (err) {
    if (container.ticket !== ticket || err.status === 401) return;
    const retry = () => {
      container.replaceChildren();
      load(container, fetchData, render);
    };
    container.replaceChildren(emptyState('Data gagal dimuat', err.message, button('Coba lagi', retry)));
  }
}

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

// Kolom cari dan filter. onChange dipanggil setelah berhenti mengetik.
export function filterBar({ placeholder, options, allLabel, optionsLabel }, onChange) {
  let timer;
  const search = h('input', {
    type: 'search',
    placeholder,
    'aria-label': placeholder,
    enterkeyhint: 'search',
    oninput: () => {
      clear.hidden = !search.value;
      clearTimeout(timer);
      timer = setTimeout(change, 300);
    },
  });
  const clear = iconButton('close', 'Hapus pencarian', () => {
    search.value = '';
    clear.hidden = true;
    clearTimeout(timer);
    change();
    search.focus();
  });
  clear.hidden = true;
  const select =
    options &&
    selectControl({ title: optionsLabel, 'aria-label': optionsLabel, options: [['', allLabel], ...options], onchange: () => change() });
  const change = () => onChange({ q: search.value.trim(), filter: select?.input.value || '' });
  return h('div', { class: 'filters' }, h('div', { class: 'search' }, icon('search'), search, clear), select?.control);
}

export const query = (params) => {
  const text = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  return text ? `?${text}` : '';
};

// ---------- Dialog
function showDialog(title, content) {
  const dialog = h(
    'dialog',
    { class: 'dialog', 'aria-label': title },
    h(
      'div',
      { class: 'dialog-head' },
      h('h2', {}, title),
      iconButton('close', 'Tutup', () => dialog.close())
    ),
    content
  );
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

const buildInput = (field, id, value) => {
  const props = { id, name: field.name, 'aria-describedby': `${id}-info` };
  const title = field.label.replace(' (Rp)', '');
  if (field.type === 'select') {
    const options = field.required ? field.options : [['', 'Tidak ada'], ...field.options];
    return selectControl({ ...props, title, options, value, placeholder: field.placeholder });
  }
  // Nama field dan tanggal terpilih dibacakan bersama oleh pembaca layar
  if (field.type === 'date')
    return dateControl({ ...props, title, value, required: field.required, 'aria-labelledby': `${id}-label ${id}` });
  props['aria-required'] = field.required && 'true';
  if (field.type === 'money') return moneyControl({ ...props, title, value, autocomplete: 'off' });
  if (field.type === 'number') return numberControl({ ...props, title, value, min: field.min, max: field.max, autocomplete: 'off' });
  if (field.type === 'textarea') {
    const area = h('textarea', { ...props, rows: 3, maxlength: field.maxlength, value: value ?? '' });
    return { input: area, control: area };
  }
  const input = h('input', {
    ...props,
    type: field.type || 'text',
    maxlength: field.maxlength,
    autocomplete: field.autocomplete || 'off',
    placeholder: field.placeholder,
    value: value ?? '',
  });
  // Chrome tidak mengisi kolom readonly, jadi data tersimpan baru ditawarkan setelah form disentuh
  input.readOnly = Boolean(field.suggestOnFocus);
  return { input, control: input };
};

const toNumber = (text) => Number(text.replace(/\D/g, ''));

// Pengganti pesan validasi bawaan browser. Mengembalikan teks kosong kalau isian sudah benar.
function checkField(field, input) {
  const name = field.label.replace(' (Rp)', '');
  const value = input.value.trim();
  if (!value) {
    if (!field.required) return '';
    return `${name} wajib ${['select', 'date'].includes(field.type) ? 'dipilih' : 'diisi'}`;
  }
  if (field.type === 'email' && input.validity.typeMismatch) return 'Format email tidak valid';
  if (field.type === 'url' && input.validity.typeMismatch) return 'Format URL tidak valid, awali dengan https://';
  if (field.minlength && value.length < field.minlength) return `${name} minimal ${field.minlength} karakter`;
  if (field.type === 'money' && toNumber(value) < 1) return `${name} harus lebih dari 0`;
  if (field.type === 'number' && (toNumber(value) < field.min || toNumber(value) > field.max))
    return `${name} harus ${field.min} sampai ${field.max}`;
  return '';
}

// Form dari daftar field, dipakai oleh login dan semua dialog tambah/ubah.
// Pesan salah dari server ditampilkan di bawah field yang bersangkutan.
export function buildForm({ fields, values = {}, submitLabel, onSubmit, onCancel }) {
  const inputs = {};
  const errorBox = h('p', { class: 'form-error', role: 'alert' });
  // Semua kolom dibuka bersamaan, supaya memilih akun tersimpan mengisi email dan password sekaligus
  const unlockAll = () => Object.values(inputs).forEach(({ input }) => (input.readOnly = false));
  const submit = button(submitLabel, null, { kind: 'primary', type: 'submit' });

  const rows = fields.map((field) => {
    const id = `f-${field.name}`;
    const { input, control: baseControl } = buildInput(field, id, values[field.name]);
    const info = h('p', { class: 'hint', id: `${id}-info` }, field.hint || '');
    inputs[field.name] = { field, input, info };
    let control = baseControl;
    if (field.type === 'password') {
      const toggle = h(
        'button',
        {
          type: 'button',
          class: 'password-toggle',
          'aria-label': 'Tampilkan password',
          'aria-pressed': 'false',
          onclick: () => {
            const visible = input.type === 'password';
            input.type = visible ? 'text' : 'password';
            toggle.setAttribute('aria-pressed', String(visible));
            toggle.setAttribute('aria-label', visible ? 'Sembunyikan password' : 'Tampilkan password');
            toggle.replaceChildren(icon(visible ? 'eyeOff' : 'eye'));
            input.focus();
          },
        },
        icon('eye')
      );
      control = h('div', { class: 'input-password' }, input, toggle);
    }
    return h(
      'div',
      { class: `field ${field.half ? 'half' : ''}` },
      h(
        'label',
        {
          for: id,
          id: `${id}-label`,
          // Menekan label cukup memilih kolomnya, tidak langsung membuka dropdown atau kalender
          onclick: (event) => {
            if (input.tagName !== 'BUTTON') return;
            event.preventDefault();
            input.focus();
          },
        },
        field.label,
        !field.required && h('span', { class: 'optional' }, ' (opsional)')
      ),
      control,
      info
    );
  });

  const readValues = () =>
    Object.fromEntries(
      Object.values(inputs).map(({ field, input }) => {
        const raw = input.value.trim();
        if (raw === '') return [field.name, field.empty === undefined ? null : field.empty];
        if (field.type === 'money' || field.type === 'number') return [field.name, toNumber(raw)];
        return [field.name, field.numeric ? Number(raw) : raw];
      })
    );

  const setError = ({ field, input, info }, message) => {
    info.textContent = message || field.hint || '';
    info.classList.toggle('is-error', Boolean(message));
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };
  const focusError = () => form.querySelector('[aria-invalid]')?.focus();
  const clearError = ({ target }) => {
    const item = Object.values(inputs).find(({ input }) => input === target);
    if (item?.input.hasAttribute('aria-invalid')) setError(item, '');
  };

  async function handleSubmit(event) {
    event.preventDefault();
    errorBox.textContent = '';
    Object.values(inputs).forEach((item) => setError(item, checkField(item.field, item.input)));
    if (form.querySelector('[aria-invalid]')) return focusError();

    submit.disabled = true;
    try {
      // Nilai undefined tidak ikut terkirim karena dibuang JSON.stringify
      await onSubmit(readValues());
    } catch (err) {
      const unknown = [];
      for (const item of err.errors || []) {
        const target = inputs[item.field];
        if (!target) unknown.push(item.message);
        else if (!target.input.hasAttribute('aria-invalid')) setError(target, item.message);
      }
      const hasFieldError = (err.errors || []).length > unknown.length;
      errorBox.textContent = unknown.join('. ') || (hasFieldError ? '' : err.message);
      focusError();
    } finally {
      submit.disabled = false;
    }
  }

  const form = h(
    'form',
    {
      class: 'form',
      novalidate: true,
      onsubmit: handleSubmit,
      oninput: clearError,
      onchange: clearError,
      onpointerdown: unlockAll,
      onfocusin: unlockAll,
    },
    h('div', { class: 'fields' }, rows),
    errorBox,
    h('div', { class: 'form-actions' }, onCancel && button('Batal', onCancel), submit)
  );
  return form;
}

export function formDialog({ title, onSubmit, ...options }) {
  const form = buildForm({
    ...options,
    onCancel: () => dialog.close(),
    onSubmit: async (values) => {
      await onSubmit(values);
      dialog.close();
    },
  });
  const dialog = showDialog(title, form);
}

export function confirmDialog({ title, text, confirmLabel, danger = true, onConfirm }) {
  const errorBox = h('p', { class: 'form-error', role: 'alert' });
  const confirm = button(
    confirmLabel,
    async () => {
      confirm.disabled = true;
      try {
        await onConfirm();
        dialog.close();
      } catch (err) {
        errorBox.textContent = err.message;
        confirm.disabled = false;
      }
    },
    { kind: danger ? 'danger' : 'primary' }
  );
  const dialog = showDialog(
    title,
    h(
      'div',
      { class: 'form' },
      h('p', {}, text),
      errorBox,
      h(
        'div',
        { class: 'form-actions' },
        button('Batal', () => dialog.close()),
        confirm
      )
    )
  );
}