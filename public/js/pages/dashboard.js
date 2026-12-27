import { api, session } from '../api.js';
import { h, load, panel, avatar, emptyState, pageHead, rupiah, formatDate, parseDate, today, daysUntil, LABELS } from '../ui.js';

const DAYS = 30;
const link = (href, label) => h('a', { class: 'link', href }, label);
const figure = (label, value, tone = '') => h('div', { class: 'figure' }, h('dt', {}, label), h('dd', { class: tone }, value));

// Batang horizontal, panjangnya dibanding nilai terbesar
function bars(items) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return h(
    'ul',
    { class: 'bars' },
    items.map((item) =>
      h(
        'li',
        {},
        h('div', { class: 'bar-label' }, h('span', {}, item.label), h('strong', {}, item.text)),
        h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: { '--size': item.value / max } }))
      )
    )
  );
}

const whenText = (date) => {
  const days = daysUntil(date);
  return days === 0 ? 'Hari ini' : days === 1 ? 'Besok' : `${days} hari lagi`;
};

// Kalender 30 hari ke depan, hari yang ada tagihannya diberi warna
function billCalendar(bills) {
  const start = parseDate(today());
  const cells = Array.from({ length: DAYS + 1 }, (_, i) => {
    const date = new Date(start.getTime() + i * 86400000);
    const count = bills.filter((bill) => bill.next_billing_date === date.toISOString().slice(0, 10)).length;
    const day = date.getUTCDate();
    // Hindari label bulan bertabrakan saat hari ini dekat akhir bulan (mis. 30 Des + 1 Jan)
    const showMonth = i === 0 || (day === 1 && i > 2);
    return h(
      'li',
      { class: `day ${count ? 'has-bill' : ''} ${i === 0 ? 'is-today' : ''}` },
      h('span', { class: 'day-month' }, showMonth ? date.toLocaleDateString('id-ID', { month: 'short', timeZone: 'UTC' }) : ''),
      h('span', { class: 'day-number' }, day)
    );
  });
  return h('ol', { class: 'calendar', 'aria-hidden': 'true' }, cells); // isinya sama dengan daftar di bawahnya
}

function billsPanel(bills) {
  return panel(
    `Tagihan ${DAYS} hari ke depan`,
    { className: 'span-all', action: link('#/langganan', 'Semua langganan') },
    billCalendar(bills),
    bills.length
      ? h(
          'ul',
          { class: 'bills' },
          bills.map((bill) =>
            h(
              'li',
              {},
              avatar(bill.service_name),
              h(
                'a',
                { class: 'bill-name', href: `#/langganan/${bill.id}` },
                h('strong', {}, bill.service_name),
                h('span', { class: 'muted' }, bill.plan_name)
              ),
              h(
                'span',
                { class: 'bill-date' },
                h('strong', {}, formatDate(bill.next_billing_date)),
                h('span', { class: 'muted' }, whenText(bill.next_billing_date))
              ),
              h('strong', { class: 'bill-price' }, rupiah(bill.price))
            )
          )
        )
      : emptyState('Tidak ada tagihan', `Belum ada langganan aktif yang jatuh tempo dalam ${DAYS} hari ke depan.`)
  );
}

function userDashboard({ spending, subscriptions, groups, upcoming_bills: bills }) {
  return h(
    'div',
    { class: 'grid' },
    panel(
      'Pengeluaran',
      { className: 'spending' },
      h(
        'div',
        { class: 'spending-body' },
        h(
          'dl',
          { class: 'spending-main' },
          h('div', {}, h('dt', {}, 'Perkiraan per bulan'), h('dd', { class: 'big' }, rupiah(spending.monthly_estimate))),
          h('div', {}, h('dt', {}, 'Sudah dibayar bulan ini'), h('dd', {}, rupiah(spending.paid_this_month)))
        ),
        spending.by_category.length
          ? bars(spending.by_category.map((c) => ({ label: LABELS[c.category], value: c.amount, text: rupiah(c.amount) })))
          : emptyState('Belum ada pengeluaran', 'Tambahkan langganan untuk melihat pengeluaran per kategori.')
      )
    ),
    h(
      'div',
      { class: 'side-stack' },
      panel(
        'Langganan',
        { action: link('#/langganan', 'Lihat') },
        h(
          'dl',
          { class: 'figures' },
          figure('Aktif', subscriptions.active),
          figure('Dijeda', subscriptions.paused),
          figure('Berhenti', subscriptions.cancelled)
        )
      ),
      panel(
        'Patungan',
        { action: link('#/patungan', 'Lihat') },
        h(
          'dl',
          { class: 'figures' },
          figure('Grup', groups.total),
          figure('Belum bayar', `${groups.unpaid_members} orang`),
          figure('Kurang', rupiah(groups.outstanding_dues), groups.outstanding_dues ? 'text-warn' : '')
        )
      )
    ),
    billsPanel(bills)
  );
}

function adminDashboard({ totals, popular_services: popular }) {
  return h(
    'div',
    { class: 'grid' },
    panel(
      'Ringkasan sistem',
      { className: 'span-all' },
      h(
        'dl',
        { class: 'figures figures-wide' },
        figure('Pengguna', totals.users),
        figure('Langganan', totals.subscriptions),
        figure('Grup patungan', totals.groups),
        figure('Layanan aktif', `${totals.active_services} dari ${totals.services}`)
      )
    ),
    panel(
      'Layanan paling banyak dipakai',
      { className: 'span-all', action: link('#/katalog', 'Kelola katalog') },
      popular.length
        ? bars(
            popular.map((s) => ({
              label: `${s.name} (${LABELS[s.category]})`,
              value: s.subscriber_count,
              text: `${s.subscriber_count} langganan`,
            }))
          )
        : emptyState('Belum ada langganan', 'Data muncul setelah pengguna mencatat langganan.')
    )
  );
}

export function dashboardPage() {
  const { user } = session.get();
  const content = h('div');
  load(
    content,
    () => api('GET', `/dashboard?days=${DAYS}`),
    (data) => (data.role === 'ADMIN' ? adminDashboard(data) : userDashboard(data))
  );
  return [pageHead('Dashboard', { subtitle: `Halo, ${user.name}` }), content];
}
