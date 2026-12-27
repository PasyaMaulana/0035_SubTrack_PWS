import { h } from './dom.js';

// Animasi pembuka: logo digambar di tengah layar, lalu terbang ke posisi logo di halaman login.
// Tidak diputar lagi sebelum jedanya lewat, supaya refresh tidak selalu menunggu animasi.
const PAUSE_MINUTES = 10;
const KEY = 'subtrack_splash';
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';

// Sama dengan img/logo.svg, ditulis di sini supaya tiap potongannya bisa dianimasikan
const LOGO = `<svg viewBox="0 0 96 96" fill="none" stroke-width="13">
  <path pathLength="1" d="M64 32A16 16 0 0 0 50.5 16.2" stroke="#8FB4F5"/>
  <path pathLength="1" d="M45.5 16.2A16 16 0 0 0 32.2 29.5" stroke="#DCE9FB"/>
  <path pathLength="1" d="M32.2 34.5A16 16 0 0 0 48 48A16 16 0 0 1 63.8 61.5" stroke="#DCE9FB"/>
  <path pathLength="1" d="M63.8 66.5A16 16 0 0 1 50.5 79.8" stroke="#DCE9FB"/>
  <path pathLength="1" d="M45.5 79.8A16 16 0 0 1 32 64" stroke="#7FDDB8"/>
</svg>`;

export async function playSplash() {
  const target = document.querySelector('.login-brand img');
  const elapsed = Date.now() - Number(localStorage.getItem(KEY) || 0);
  const isRecent = elapsed >= 0 && elapsed < PAUSE_MINUTES * 60000;
  if (!target || isRecent || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  localStorage.setItem(KEY, Date.now());

  // Logo dipasang tepat di posisi akhirnya, lalu digeser ke tengah layar sebagai titik mulai
  const rect = target.getBoundingClientRect();
  const { padding, borderRadius } = getComputedStyle(target);
  const mark = h('div', {
    class: 'splash-mark',
    style: {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      padding,
      'border-radius': borderRadius,
    },
  });
  mark.innerHTML = LOGO; // aman: isinya tetap dari file ini
  const splash = h('div', { class: 'splash', 'aria-hidden': 'true' }, mark);
  const x = window.innerWidth / 2 - (rect.left + rect.width / 2);
  const y = window.innerHeight / 2 - (rect.top + rect.height / 2);
  const center = (scale) => `translate(${x}px, ${y}px) scale(${scale})`;

  const running = [];
  const animate = (element, frames, options) => {
    const animation = element.animate(frames, { easing: EASE, fill: 'both', ...options });
    running.push(animation);
    return animation.finished;
  };
  const finish = () => {
    running.forEach((animation) => animation.cancel());
    splash.remove();
    target.style.visibility = '';
    window.removeEventListener('keydown', finish);
  };

  target.style.visibility = 'hidden';
  document.body.append(splash);
  // Bisa dilewati dengan sentuhan atau tombol apa saja
  splash.addEventListener('click', finish);
  window.addEventListener('keydown', finish);

  try {
    animate(mark, [{ opacity: 0, transform: center(1.3) }, { opacity: 1, transform: center(1.7) }], { duration: 450 });
    await Promise.all(
      [...mark.querySelectorAll('path')].map((path, i) =>
        animate(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 320, delay: 200 + i * 130 })
      )
    );

    const fly = { duration: 650, delay: 180 };
    document.querySelectorAll('.login-brand p, .login-form').forEach((element, i) =>
      animate(element, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], {
        duration: 450,
        delay: 420 + i * 70,
      })
    );
    animate(splash, [{ backgroundColor: '#222154' }, { backgroundColor: 'rgb(34 33 84 / 0)' }], fly);
    await animate(mark, [{ transform: center(1.7) }, { transform: 'none' }], fly);
    // Logo asli mengambil alih, sisa animasi teks dan form dibiarkan selesai sendiri
    target.style.visibility = '';
    splash.remove();
    await Promise.all(running.map((animation) => animation.finished));
    finish();
  } catch {
    // Animasi dibatalkan karena dilewati, finish() sudah membereskannya
  }
}
