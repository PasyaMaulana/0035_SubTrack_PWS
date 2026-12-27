import { h, today, parseDate, formatDate } from './dom.js';
import { icon } from './icons.js';

// Pengganti kontrol bawaan browser: dropdown, kalender, angka, dan rupiah.
// Setiap fungsi mengembalikan { input, control }: input punya .value, control yang dipasang ke halaman.

const SHEET = window.matchMedia('(max-width: 719px), (max-height: 500px)'); // sama dengan media query di style.css
const GAP = 6;

// Panel yang menempel di tombolnya. Di HP menjadi lembar dari bawah layar (diatur di CSS).
// Memakai popover supaya tetap tampil di atas dialog dan tidak terpotong.
function attachPopup(trigger, { title, className, width = 0, height, onOpen, onReady }, ...content) {
  const popup = h(
    'div',
    // Area gelap di HP adalah popup itu sendiri, jadi menyentuhnya tidak menekan tombol di belakang
    { class: `popup ${className}`, popover: 'auto', onclick: (event) => event.target === popup && popup.hidePopover() },
    h(
      'div',
      { class: 'popup-box' },
      h(
        'div',
        { class: 'popup-head' },
        h('strong', {}, title),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Tutup', onclick: () => popup.hidePopover() }, icon('close'))
      ),
      content
    )
  );

  const place = () => {
    const rect = trigger.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - GAP * 2;
    const above = rect.top - GAP * 2;
    const up = below < height && above > below;
    const boxWidth = Math.max(rect.width, width);
    const left = Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - boxWidth - 8));
    const position = {
      '--left': `${left}px`,
      '--top': up ? 'auto' : `${rect.bottom + GAP}px`,
      '--bottom': up ? `${window.innerHeight - rect.top + GAP}px` : 'auto',
      '--width': `${boxWidth}px`,
      '--space': `${up ? above : below}px`,
    };
    Object.entries(position).forEach(([name, value]) => popup.style.setProperty(name, value));
  };
  const closeOnScroll = (event) => {
    if (!SHEET.matches && !popup.contains(event.target)) popup.hidePopover();
  };

  popup.addEventListener('beforetoggle', (event) => {
    const opening = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(opening));
    if (opening) {
      onOpen();
      place();
      window.addEventListener('scroll', closeOnScroll, true);
      window.addEventListener('resize', place);
    } else {
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', place);
    }
  });
  popup.addEventListener('toggle', (event) => event.newState === 'open' && onReady());

  trigger.popoverTargetElement = popup;
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    popup.showPopover();
  });

  const finish = () => {
    popup.hidePopover();
    trigger.focus();
    trigger.dispatchEvent(new Event('change', { bubbles: true }));
  };
  return { control: h('div', { class: 'picker' }, trigger, popup), popup, finish };
}

// ---------- Dropdown. options: [[value, label]]. placeholder tampil selama belum ada yang dipilih
export function selectControl({ options, value, title, placeholder, ...props }) {
  const text = h('span', { class: 'picker-text' });
  const input = h(
    'button',
    { type: 'button', class: 'picker-trigger', role: 'combobox', 'aria-haspopup': 'listbox', ...props },
    text,
    icon('down')
  );

  const items = options.map(([optionValue, label]) =>
    h(
      'li',
      { role: 'option', class: 'option', tabindex: '-1', 'data-value': optionValue, onclick: () => choose(String(optionValue)) },
      h('span', {}, label),
      icon('check')
    )
  );
  const list = h('ul', { class: 'options', role: 'listbox', 'aria-label': title }, items);

  const show = (next) => {
    let index = options.findIndex(([v]) => String(v) === String(next ?? ''));
    if (index < 0 && !placeholder) index = 0;
    input.value = String(options[index]?.[0] ?? '');
    text.textContent = options[index]?.[1] ?? placeholder ?? '';
    text.classList.toggle('is-empty', input.value === '');
    items.forEach((item, i) => item.setAttribute('aria-selected', String(i === index)));
  };

  const { control, popup, finish } = attachPopup(
    input,
    {
      title,
      className: 'popup-select',
      height: Math.min(options.length * 44 + 14, 320),
      onOpen: () => {},
      onReady: () => (items.find((item) => item.getAttribute('aria-selected') === 'true') || items[0])?.focus(),
    },
    list
  );
  const choose = (next) => {
    show(next);
    finish();
  };

  let typed = '';
  let typedTimer;
  list.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement);
    const targets = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 };
    if (event.key in targets) {
      event.preventDefault();
      items[Math.max(0, Math.min(items.length - 1, targets[event.key]))]?.focus();
    } else if (event.key === 'Enter' || (event.key === ' ' && !typed)) {
      event.preventDefault();
      items[index]?.click();
    } else if (event.key === 'Tab') {
      popup.hidePopover();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      // Mengetik huruf melompat ke pilihan yang berawalan sama
      event.preventDefault();
      typed += event.key.toLowerCase();
      clearTimeout(typedTimer);
      typedTimer = setTimeout(() => (typed = ''), 600);
      items.find((item) => item.textContent.toLowerCase().startsWith(typed))?.focus();
    }
  });

  show(value);
  return { input, control };
}

// ---------- Kalender. Nilainya YYYY-MM-DD
const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const toText = (date) => date.toISOString().slice(0, 10);
const dateLabel = (date, options) => date.toLocaleDateString('id-ID', { ...options, timeZone: 'UTC' });

const addDays = (text, count) => toText(new Date(parseDate(text).getTime() + count * 86400000));
// Tanggal 31 dipotong ke hari terakhir kalau bulan tujuannya lebih pendek
function addMonths(text, count) {
  const date = parseDate(text);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + count;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return toText(new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay))));
}

export function dateControl({ value, title, required, ...props }) {
  const text = h('span', { class: 'picker-text' });
  const input = h('button', { type: 'button', class: 'picker-trigger', 'aria-haspopup': 'dialog', ...props }, text, icon('calendar'));
  let cursor; // tanggal yang sedang disorot, menentukan bulan yang tampil
  let pickingMonth = false;

  const show = (next) => {
    input.value = next || '';
    text.textContent = next ? formatDate(next) : 'Pilih tanggal';
    text.classList.toggle('is-empty', !next);
  };
  const choose = (next) => {
    show(next);
    finish();
  };

  const body = h('div', { class: 'date-body' });
  const heading = h('button', {
    type: 'button',
    class: 'date-title',
    'aria-live': 'polite',
    onclick: () => {
      pickingMonth = !pickingMonth;
      render();
    },
  });
  const move = (direction) => {
    cursor = addMonths(cursor, direction * (pickingMonth ? 12 : 1));
    render();
  };
  const previous = h('button', { type: 'button', class: 'icon-btn', onclick: () => move(-1) }, icon('previous'));
  const next = h('button', { type: 'button', class: 'icon-btn', onclick: () => move(1) }, icon('next'));

  function monthGrid() {
    const year = cursor.slice(0, 4);
    return h(
      'div',
      { class: 'date-months' },
      Array.from({ length: 12 }, (_, i) => {
        const first = `${year}-${String(i + 1).padStart(2, '0')}-01`;
        return h(
          'button',
          {
            type: 'button',
            class: 'date-month',
            'aria-pressed': String(cursor.startsWith(first.slice(0, 7))),
            onclick: () => {
              cursor = first;
              pickingMonth = false;
              render();
              focusCursor();
            },
          },
          dateLabel(parseDate(first), { month: 'short' })
        );
      })
    );
  }

  function dayGrid() {
    const first = `${cursor.slice(0, 7)}-01`;
    const start = addDays(first, -((parseDate(first).getUTCDay() + 6) % 7)); // minggu dimulai hari Senin
    const now = today();
    return h(
      'div',
      { class: 'date-days' },
      WEEKDAYS.map((day) => h('span', { class: 'date-weekday', 'aria-hidden': 'true' }, day)),
      // Selalu 6 minggu supaya tinggi kalender tidak berubah saat ganti bulan
      Array.from({ length: 42 }, (_, i) => {
        const day = addDays(start, i);
        return h(
          'button',
          {
            type: 'button',
            class: `date-day ${day.startsWith(cursor.slice(0, 7)) ? '' : 'is-outside'}`,
            'data-date': day,
            tabindex: day === cursor ? '0' : '-1',
            'aria-label': dateLabel(parseDate(day), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
            'aria-pressed': String(day === input.value),
            'aria-current': day === now ? 'date' : null,
            onclick: () => choose(day),
          },
          Number(day.slice(8))
        );
      })
    );
  }

  function render() {
    const date = parseDate(cursor);
    const unit = pickingMonth ? 'Tahun' : 'Bulan';
    heading.replaceChildren(
      dateLabel(date, pickingMonth ? { year: 'numeric' } : { month: 'long', year: 'numeric' }),
      icon('down')
    );
    heading.setAttribute('aria-expanded', String(pickingMonth));
    previous.setAttribute('aria-label', `${unit} sebelumnya`);
    next.setAttribute('aria-label', `${unit} berikutnya`);
    body.replaceChildren(pickingMonth ? monthGrid() : dayGrid());
  }
  const focusCursor = () => body.querySelector(`[data-date="${cursor}"]`)?.focus();

  body.addEventListener('keydown', (event) => {
    if (pickingMonth) return;
    const targets = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
    };
    if (!targets[event.key]) return;
    event.preventDefault();
    cursor = targets[event.key]();
    render();
    focusCursor();
  });

  const { control, finish } = attachPopup(
    input,
    {
      title,
      className: 'popup-date',
      width: 316,
      height: 400,
      onOpen: () => {
        cursor = input.value || today();
        pickingMonth = false;
        render();
      },
      onReady: focusCursor,
    },
    h('div', { class: 'date-nav' }, previous, heading, next),
    body,
    h(
      'div',
      { class: 'date-foot' },
      !required && h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => choose('') }, 'Kosongkan'),
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => choose(today()) }, 'Hari ini')
    )
  );

  show(value);
  return { input, control };
}

// ---------- Angka dengan tombol kurang dan tambah
const onlyDigits = (text) => text.replace(/\D/g, '');

export function numberControl({ min = 0, max = Infinity, title, value, ...props }) {
  const input = h('input', { ...props, type: 'text', inputmode: 'numeric', value: value ?? '' });
  input.addEventListener('input', () => {
    if (input.value !== onlyDigits(input.value)) input.value = onlyDigits(input.value);
  });
  const step = (count) => {
    const current = input.value === '' ? min - Math.max(count, 0) : Number(input.value);
    input.value = Math.max(min, Math.min(max, current + count));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    step(event.key === 'ArrowUp' ? 1 : -1);
  });
  const stepButton = (name, label, count) =>
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': `${label} ${title.toLowerCase()}`, onclick: () => step(count) }, icon(name));
  return {
    input,
    control: h('div', { class: 'stepper' }, stepButton('minus', 'Kurangi', -1), input, stepButton('plus', 'Tambah', 1)),
  };
}

// ---------- Rupiah, titik ribuan muncul saat mengetik
const groupDigits = (text) => {
  const digits = onlyDigits(text).slice(0, 12); // batas kolom DECIMAL(12, 0)
  return digits && Number(digits).toLocaleString('id-ID');
};

export function moneyControl({ value, title, ...props }) {
  const input = h('input', {
    ...props,
    type: 'text',
    inputmode: 'numeric',
    value: value === undefined || value === null ? '' : groupDigits(String(value)),
  });
  input.addEventListener('input', () => {
    // Posisi kursor dijaga berdasarkan jumlah angka di sebelah kanannya
    const after = onlyDigits(input.value.slice(input.selectionStart)).length;
    input.value = groupDigits(input.value);
    let position = input.value.length;
    for (let left = after; left > 0 && position > 0; position -= 1) if (/\d/.test(input.value[position - 1])) left -= 1;
    input.setSelectionRange(position, position);
  });
  return { input, control: input };
}
