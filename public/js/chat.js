import { api, session } from './api.js';
import { h, iconButton } from './ui.js';
import { icon } from './icons.js';

const CONTENT = {
  USER: {
    source: 'Menjawab dari catatanmu',
    intro: 'Tanyakan soal langganan, tagihan, atau patunganmu.',
    examples: [
      ['groups', 'Siapa yang belum bayar patungan?'],
      ['subscriptions', 'Berapa pengeluaran langgananku per bulan?'],
      ['calendar', 'Tagihan apa yang paling dekat?'],
    ],
  },
  ADMIN: {
    source: 'Menjawab dari statistik',
    intro: 'Tanyakan soal jumlah pengguna, langganan, atau layanan populer.',
    examples: [
      ['services', 'Layanan apa yang paling banyak dipakai?'],
      ['dashboard', 'Berapa jumlah pengguna sekarang?'],
      ['groups', 'Ada berapa grup patungan?'],
    ],
  },
};
const MAX_HISTORY = 19; // batas API 20 pesan, ganjil supaya selalu diawali pertanyaan

// Di layar sentuh kolom tidak difokus otomatis, supaya keyboard tidak menutupi percakapan
const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

const logo = () => h('span', { class: 'chat-logo' }, h('img', { src: '/img/logo.svg', alt: '', width: 32, height: 32 }));

// Markdown sederhana dari AI: tebal, daftar, dan paragraf. Semua teks tetap dipasang sebagai teks biasa.
const boldText = (text) => text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? h('strong', {}, part) : part));
function formatReply(reply) {
  const blocks = [];
  for (const line of reply.split('\n')) {
    const text = line.trim();
    if (!text) continue;
    const [, bullet, number, item] = text.match(/^(?:([-*•])|(\d+)[.)])\s+(.*)$/) || [];
    if (item === undefined) {
      blocks.push(h('p', {}, boldText(text.replace(/^#+\s+/, ''))));
      continue;
    }
    const tag = bullet ? 'ul' : 'ol';
    if (blocks.at(-1)?.localName !== tag) blocks.push(h(tag, { start: number }));
    blocks.at(-1).append(h('li', {}, boldText(item)));
  }
  return blocks;
}

export function chatWidget() {
  const { user } = session.get();
  const { source, intro: introText, examples } = CONTENT[user.role];
  const history = []; // hanya di memori, hilang saat keluar akun
  let waiting = false;

  const log = h('div', { class: 'chat-log', 'aria-live': 'polite' });
  const input = h('textarea', {
    rows: 1,
    maxlength: 2000,
    placeholder: 'Tulis pertanyaan',
    enterkeyhint: 'send',
    'aria-label': 'Pertanyaan untuk Asisten SubTrack',
  });
  const send = h('button', { type: 'submit', class: 'chat-send', 'aria-label': 'Kirim', disabled: true }, icon('send'));
  const form = h('form', { class: 'chat-form' }, h('div', { class: 'chat-input' }, input, send));

  const intro = h(
    'div',
    { class: 'chat-intro' },
    logo(),
    h('p', { class: 'chat-hello' }, `Halo, ${user.name.trim().split(/\s+/)[0]}`),
    h('p', { class: 'muted' }, introText),
    h(
      'div',
      { class: 'suggestions' },
      examples.map(([iconName, text]) =>
        h(
          'button',
          { type: 'button', class: 'suggestion', onclick: () => ask(text) },
          icon(iconName),
          h('span', {}, text),
          icon('next')
        )
      )
    )
  );
  log.append(intro);

  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'chat-toggle',
      'aria-label': 'Buka Asisten SubTrack',
      'aria-expanded': 'false',
      onclick: () => setOpen(true),
    },
    icon('chat')
  );
  const restart = iconButton('restart', 'Mulai percakapan baru', () => {
    history.length = 0;
    log.replaceChildren(intro);
    restart.hidden = true;
    if (isTouch()) box.focus();
    else input.focus();
  });
  restart.hidden = true;
  const box = h(
    'section',
    { class: 'chat', 'aria-label': 'Asisten SubTrack', tabindex: '-1', inert: true },
    h(
      'header',
      {},
      logo(),
      h('div', { class: 'chat-title' }, h('h2', {}, 'Asisten SubTrack'), h('p', {}, source)),
      restart,
      iconButton('close', 'Tutup asisten', () => setOpen(false))
    ),
    log,
    form
  );
  const widget = h('div', { class: 'chat-widget' }, box, toggle);

  function setOpen(open) {
    widget.classList.toggle('is-open', open);
    box.inert = !open; // saat tertutup tidak bisa dijangkau tombol Tab
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) toggle.focus();
    else if (isTouch()) box.focus();
    else input.focus();
  }

  const refreshInput = () => {
    send.disabled = waiting || !input.value.trim();
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  };

  const addMessage = (role, content) => {
    const message = h('div', { class: `message ${role}` }, content);
    log.append(message);
    log.scrollTop = log.scrollHeight;
    return message;
  };

  async function ask(text) {
    if (waiting) return;
    waiting = true;
    restart.hidden = true; // tidak bisa diulang selama menunggu jawaban
    intro.remove();
    input.value = '';
    refreshInput();
    const question = addMessage('user', text);
    const typing = addMessage('assistant typing', [
      h('span', { class: 'sr-only' }, 'Asisten sedang menjawab'),
      h('i'),
      h('i'),
      h('i'),
    ]);
    try {
      const messages = [...history, { role: 'user', content: text }].slice(-MAX_HISTORY);
      const { reply } = await api('POST', '/chat', { messages });
      history.push({ role: 'user', content: text }, { role: 'assistant', content: reply.slice(0, 2000) });
      typing.remove();
      addMessage('assistant', formatReply(reply));
    } catch (err) {
      typing.remove();
      question.remove();
      log.querySelectorAll('.message.error').forEach((el) => el.remove());
      addMessage('error', err.message);
      input.value = text; // pertanyaan dikembalikan supaya bisa dikirim ulang
    }
    waiting = false;
    restart.hidden = false;
    refreshInput();
    if (widget.classList.contains('is-open') && !isTouch()) input.focus();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (text) ask(text);
  });
  input.addEventListener('input', refreshInput);
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  box.addEventListener('keydown', (event) => event.key === 'Escape' && setOpen(false));

  return widget;
}
