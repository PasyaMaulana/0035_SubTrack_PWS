import { session, signOut } from './api.js';
import { h, button, iconButton, emptyState } from './ui.js';
import { icon } from './icons.js';
import { navigate } from './router.js';
import { chatWidget } from './chat.js';
import { playSplash } from './splash.js';
import { loginPage } from './pages/login.js';
import { dashboardPage } from './pages/dashboard.js';
import { subscriptionsPage, subscriptionDetailPage } from './pages/subscriptions.js';
import { groupsPage, groupDetailPage } from './pages/groups.js';
import { servicesPage } from './pages/services.js';

const app = document.getElementById('app');

// Menu sidebar sesuai role. Admin mengelola katalog, pengguna mengelola datanya sendiri.
const MENU = [
  { path: 'dashboard', label: 'Dashboard', iconName: 'dashboard', roles: ['USER', 'ADMIN'], page: dashboardPage },
  {
    path: 'langganan',
    label: 'Langganan',
    iconName: 'subscriptions',
    roles: ['USER'],
    page: subscriptionsPage,
    detail: subscriptionDetailPage,
  },
  { path: 'patungan', label: 'Patungan', iconName: 'groups', roles: ['USER'], page: groupsPage, detail: groupDetailPage },
  { path: 'katalog', label: 'Katalog', iconName: 'services', roles: ['USER', 'ADMIN'], page: servicesPage },
];

let main;
let layout;

function setMenu(open) {
  layout.classList.toggle('menu-open', open);
  layout.querySelector('.menu-btn').setAttribute('aria-expanded', String(open));
}

const brand = () =>
  h(
    'a',
    { class: 'brand', href: '/dashboard' },
    h('span', { class: 'brand-mark' }, h('img', { src: '/img/logo.svg', alt: '', width: 36, height: 36 })),
    'SubTrack'
  );

function buildLayout() {
  const { user } = session.get();
  const leave = async () => {
    await signOut();
    showLogin();
  };
  const menuButton = iconButton('menu', 'Buka menu', () => setMenu(true));
  menuButton.classList.add('menu-btn');
  menuButton.setAttribute('aria-expanded', 'false');
  const closeButton = iconButton('back', 'Tutup menu', () => setMenu(false));
  closeButton.classList.add('sidebar-close');
  main = h('main', { class: 'content' });

  layout = h(
    'div',
    { class: 'layout' },
    h('header', { class: 'topbar' }, menuButton, brand()),
    h('div', { class: 'backdrop', onclick: () => setMenu(false) }),
    h(
      'aside',
      { class: 'sidebar' },
      h('div', { class: 'sidebar-head' }, brand()),
      h(
        'nav',
        { 'aria-label': 'Menu utama' },
        MENU.filter((item) => item.roles.includes(user.role)).map((item) =>
          h('a', { href: `/${item.path}`, 'data-path': item.path }, icon(item.iconName), item.label)
        )
      ),
      h(
        'div',
        { class: 'account' },
        h(
          'span',
          { class: 'stack' },
          h('strong', {}, user.name),
          h('span', { class: 'muted' }, user.email)
        ),
        button('Keluar', leave, { iconName: 'logout', kind: 'quiet' })
      )
    ),
    closeButton, // di luar sidebar supaya tidak terpotong dan tidak ikut tergulir
    main,
    chatWidget()
  );
  layout.addEventListener('keydown', (event) => event.key === 'Escape' && setMenu(false));
  app.replaceChildren(layout);
}

// Alamat halaman: /langganan atau /langganan/1. Alamat baru ditambahkan juga di src/app.js dan vercel.json.
function route() {
  if (!session.get()) return showLogin();
  if (!layout) buildLayout();
  document.querySelectorAll('dialog').forEach((dialog) => dialog.close());

  const [path = '', id] = window.location.pathname.slice(1).split('/');
  const { role } = session.get().user;
  const item = MENU.find((menu) => menu.path === (path || 'dashboard') && menu.roles.includes(role));
  const showDetail = item?.detail && /^\d+$/.test(id || '');

  const content = item
    ? showDetail
      ? item.detail(id)
      : item.page()
    : [
        emptyState(
          'Halaman tidak ditemukan',
          'Pilih menu yang tersedia.',
          h('a', { class: 'btn btn-primary', href: '/dashboard' }, 'Ke dashboard')
        ),
      ];
  main.replaceChildren(h('div', { class: 'page' }, content));
  document.title = item ? `${item.label} - SubTrack` : 'SubTrack';

  layout.querySelectorAll('nav a').forEach((link) => {
    if (link.dataset.path === item?.path) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  setMenu(false);
  window.scrollTo(0, 0);
}

function showLogin(notice) {
  layout = null;
  document.querySelectorAll('dialog').forEach((dialog) => dialog.close());
  document.title = 'Masuk - SubTrack';
  app.replaceChildren(
    loginPage({
      notice,
      onSuccess: () => navigate('/dashboard', { replace: true }),
    })
  );
}

window.addEventListener('navigate', route);
window.addEventListener('popstate', route); // tombol kembali dan maju browser
window.addEventListener('session-expired', () => showLogin('Sesi berakhir, silakan masuk lagi'));
// Link lama yang masih memakai # tetap bisa dibuka
if (window.location.hash.startsWith('#/')) window.history.replaceState(null, '', window.location.hash.slice(1));
route();
if (!session.get()) playSplash(); // hanya saat web baru dibuka, bukan setelah keluar akun
