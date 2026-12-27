import { signIn } from '../api.js';
import { h, buildForm } from '../ui.js';

const email = {
  name: 'email',
  label: 'Email',
  type: 'email',
  required: true,
  autocomplete: 'username',
  suggestOnFocus: true,
  placeholder: 'Masukkan email',
};

const MODES = {
  masuk: {
    title: 'Masuk',
    text: 'Lihat tagihan dan patungan yang sedang berjalan.',
    path: '/auth/login',
    fields: [
      email,
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: true,
        autocomplete: 'current-password',
        suggestOnFocus: true,
        placeholder: 'Masukkan password',
      },
    ],
    question: 'Belum punya akun?',
    other: 'daftar',
    otherLabel: 'Buat akun',
  },
  daftar: {
    title: 'Buat akun',
    text: 'Mulai catat langganan dan patunganmu.',
    path: '/auth/register',
    fields: [
      { name: 'name', label: 'Nama', required: true, autocomplete: 'name', placeholder: 'Masukkan nama' },
      email,
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: true,
        autocomplete: 'new-password',
        placeholder: 'Masukkan password',
        hint: 'Minimal 8 karakter, berisi huruf dan angka',
      },
    ],
    question: 'Sudah punya akun?',
    other: 'masuk',
    otherLabel: 'Masuk',
  },
};

export function loginPage({ notice, onSuccess }) {
  const box = h('div', { class: 'login-form' });

  function show(modeName, message) {
    const mode = MODES[modeName];
    box.replaceChildren(
      h('h1', {}, mode.title),
      h('p', { class: 'muted' }, mode.text),
      ...(message ? [h('p', { class: 'notice', role: 'status' }, message)] : []),
      buildForm({
        fields: mode.fields,
        submitLabel: mode.title,
        onSubmit: async (values) => {
          await signIn(mode.path, values);
          onSuccess();
        },
      }),
      h(
        'p',
        { class: 'switch' },
        `${mode.question} `,
        h('button', { type: 'button', class: 'link', onclick: () => show(mode.other) }, mode.otherLabel)
      )
    );
  }
  show('masuk', notice);

  return h(
    'main',
    { class: 'login' },
    h(
      'div',
      { class: 'login-brand' },
      h('img', { src: '/img/logo.svg', alt: '', width: 220, height: 220 }),
      h('p', { class: 'brand-name' }, 'SubTrack'),
      h('p', {}, 'Satu tempat untuk mencatat langganan digital dan membagi biayanya.')
    ),
    box
  );
}