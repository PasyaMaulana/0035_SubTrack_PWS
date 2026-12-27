import { api } from '../api.js';
import { navigate } from '../router.js';
import {
  h,
  load,
  panel,
  table,
  badge,
  avatar,
  button,
  iconButton,
  emptyState,
  pageHead,
  filterBar,
  query,
  formDialog,
  confirmDialog,
  toast,
  rupiah,
  formatDate,
  daysUntil,
  today,
  toOptions,
  LABELS,
  CYCLES,
  STATUSES,
} from '../ui.js';

const METHOD_HINT = 'Contoh: E-wallet, Transfer bank, Kartu debit';

const billingDate = (sub) => {
  const late = sub.status === 'ACTIVE' && daysUntil(sub.next_billing_date) < 0;
  return h(
    'span',
    { class: 'stack' },
    formatDate(sub.next_billing_date),
    late && h('span', { class: 'text-warn small' }, 'Sudah lewat')
  );
};

async function openForm(subscription, onSaved) {
  const services = await api('GET', '/services');
  const options = services.filter((s) => s.is_active).map((s) => [s.id, s.name]);
  const current = subscription?.service;
  // Layanan yang sudah dinonaktifkan tetap tampil kalau sedang dipakai langganan ini
  if (current && !options.some(([id]) => id === current.id)) options.unshift([current.id, current.name]);

  const fields = [
    { name: 'service_id', label: 'Layanan', type: 'select', options, placeholder: 'Pilih layanan', required: true, numeric: true },
    { name: 'plan_name', label: 'Nama paket', required: true, maxlength: 50 },
    { name: 'price', label: 'Harga (Rp)', type: 'money', required: true, half: true },
    { name: 'billing_cycle', label: 'Siklus tagihan', type: 'select', options: toOptions(CYCLES), required: true, half: true },
    { name: 'start_date', label: 'Tanggal mulai', type: 'date', required: true, half: true },
    {
      name: 'next_billing_date',
      label: 'Tagihan berikutnya',
      type: 'date',
      required: Boolean(subscription),
      half: true,
      empty: undefined,
      hint: subscription ? '' : 'Dihitung otomatis kalau kosong',
    },
    subscription && { name: 'status', label: 'Status', type: 'select', options: toOptions(STATUSES), required: true },
    { name: 'payment_method', label: 'Metode pembayaran', maxlength: 30, hint: METHOD_HINT },
    { name: 'notes', label: 'Catatan', type: 'textarea', maxlength: 255 },
  ].filter(Boolean);
  // Field kosong ini tidak dikirim, supaya server yang menghitung tanggalnya
  const omitEmpty = ({ next_billing_date: date, ...rest }) => (date ? { ...rest, next_billing_date: date } : rest);

  formDialog({
    title: subscription ? 'Ubah langganan' : 'Tambah langganan',
    fields,
    values: subscription || { start_date: today() },
    submitLabel: 'Simpan',
    onSubmit: async (values) => {
      if (subscription) {
        // Hanya mengirim yang berubah, layanan nonaktif tidak perlu diperiksa ulang
        const changes = Object.fromEntries(
          Object.entries(values).filter(([key, value]) => value !== (subscription[key] ?? null))
        );
        if (Object.keys(changes).length) await api('PUT', `/subscriptions/${subscription.id}`, changes);
      } else await api('POST', '/subscriptions', omitEmpty(values));
      toast('Langganan disimpan');
      onSaved();
    },
  });
}

const open = (subscription, onSaved) => openForm(subscription, onSaved).catch((err) => toast(err.message));

export function subscriptionsPage() {
  const list = h('div');
  let params = {};
  const reload = () => load(list, () => api('GET', `/subscriptions${query(params)}`), render);

  const render = (rows) => {
    if (!rows.length) {
      return params.q || params.status
        ? emptyState('Tidak ada yang cocok', 'Coba kata kunci atau status lain.')
        : emptyState(
            'Belum ada langganan',
            'Catat langganan pertamamu, misalnya Netflix atau Spotify.',
            button('Tambah langganan', () => open(null, reload), { kind: 'primary', iconName: 'plus' })
          );
    }
    return table(
      'Daftar langganan',
      [
        {
          label: 'Layanan',
          main: true,
          cell: (s) =>
            h(
              'a',
              { class: 'row-link', href: `/langganan/${s.id}` },
              avatar(s.service.name),
              h('span', { class: 'stack' }, h('strong', {}, s.service.name), h('span', { class: 'muted' }, s.plan_name))
            ),
        },
        { label: 'Siklus', cell: (s) => LABELS[s.billing_cycle] },
        { label: 'Tagihan berikutnya', cell: billingDate },
        { label: 'Status', cell: (s) => badge(s.status) },
        { label: 'Harga', align: 'num', cell: (s) => h('strong', {}, rupiah(s.price)) },
      ],
      rows
    );
  };

  reload();
  return [
    pageHead('Langganan', {
      actions: [button('Tambah langganan', () => open(null, reload), { kind: 'primary', iconName: 'plus' })],
    }),
    panel(
      null,
      {},
      filterBar(
        {
          placeholder: 'Cari nama layanan',
          options: toOptions(STATUSES),
          allLabel: 'Semua status',
          optionsLabel: 'Filter status',
        },
        ({ q, filter }) => {
          params = { q, status: filter };
          reload();
        }
      ),
      list
    ),
  ];
}

// ---------- Detail langganan dan riwayat pembayaran
export function subscriptionDetailPage(id) {
  const page = h('div');
  const path = `/subscriptions/${id}`;
  const reload = () =>
    load(
      page,
      () => Promise.all([api('GET', path), api('GET', `${path}/payments`)]),
      ([sub, history]) => render(sub, history)
    );

  const paymentForm = (sub, payment) =>
    formDialog({
      title: payment ? 'Ubah pembayaran' : 'Catat pembayaran',
      fields: [
        { name: 'amount', label: 'Nominal (Rp)', type: 'money', required: true, half: true },
        { name: 'paid_at', label: 'Tanggal bayar', type: 'date', required: true, half: true },
        { name: 'method', label: 'Metode pembayaran', maxlength: 30, hint: METHOD_HINT },
        { name: 'note', label: 'Catatan', type: 'textarea', maxlength: 255 },
      ],
      values: payment || { amount: sub.price, paid_at: today(), method: sub.payment_method },
      submitLabel: 'Simpan',
      onSubmit: async (values) => {
        await api(payment ? 'PUT' : 'POST', `${path}/payments${payment ? `/${payment.id}` : ''}`, values);
        toast('Pembayaran disimpan');
        reload();
      },
    });

  function uploadProof(payment) {
    const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,application/pdf' });
    input.addEventListener('change', async () => {
      const [file] = input.files;
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) return toast('Ukuran file maksimal 2 MB');
      const body = new FormData();
      body.append('proof', file);
      toast('Mengupload bukti');
      try {
        await api('POST', `${path}/payments/${payment.id}/proof`, body);
        toast('Bukti pembayaran disimpan');
        reload();
      } catch (err) {
        toast(err.message);
      }
    });
    input.click();
  }

  async function viewProof(payment) {
    // Tab dibuka lebih dulu, karena browser memblokir tab baru yang dibuka setelah menunggu server
    const tab = window.open('', '_blank');
    try {
      const { url } = await api('GET', `${path}/payments/${payment.id}/proof`);
      if (tab) {
        tab.opener = null;
        tab.location.replace(url);
      } else window.location.assign(url);
    } catch (err) {
      tab?.close();
      toast(err.message);
    }
  }

  const proofCell = (payment) =>
    payment.proof_file_name
      ? h(
          'span',
          { class: 'cell-actions' },
          h('button', { type: 'button', class: 'link', onclick: () => viewProof(payment) }, 'Lihat'),
          h('button', { type: 'button', class: 'link', onclick: () => uploadProof(payment) }, 'Ganti')
        )
      : h('button', { type: 'button', class: 'link', onclick: () => uploadProof(payment) }, 'Upload');

  const removePayment = (payment) =>
    confirmDialog({
      title: 'Hapus pembayaran',
      text: `Pembayaran ${rupiah(payment.amount)} tanggal ${formatDate(payment.paid_at)} beserta buktinya akan dihapus.`,
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        await api('DELETE', `${path}/payments/${payment.id}`);
        toast('Pembayaran dihapus');
        reload();
      },
    });

  const removeSubscription = (sub) =>
    confirmDialog({
      title: 'Hapus langganan',
      text: `${sub.service.name} ${sub.plan_name} dan seluruh riwayat pembayarannya akan dihapus.`,
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        await api('DELETE', path);
        toast('Langganan dihapus');
        navigate('/langganan');
      },
    });

  const info = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));

  const render = (sub, { total, payments }) => [
    pageHead(sub.service.name, {
      subtitle: sub.plan_name,
      back: { href: '/langganan', label: 'Langganan' },
      actions: [
        button('Ubah', () => open(sub, reload), { iconName: 'edit' }),
        button('Hapus', () => removeSubscription(sub), { iconName: 'trash' }),
      ],
    }),
    panel(
      null,
      {},
      h(
        'dl',
        { class: 'info' },
        info('Harga', h('strong', {}, rupiah(sub.price))),
        info('Siklus', LABELS[sub.billing_cycle]),
        info('Tagihan berikutnya', billingDate(sub)),
        info('Status', badge(sub.status)),
        info('Mulai', formatDate(sub.start_date)),
        info('Metode', sub.payment_method || '-'),
        info('Catatan', sub.notes || '-')
      )
    ),
    panel(
      'Riwayat pembayaran',
      { action: button('Catat pembayaran', () => paymentForm(sub), { kind: 'primary', iconName: 'plus' }) },
      payments.length
        ? [
            table(
              'Riwayat pembayaran',
              [
                { label: 'Tanggal', main: true, cell: (p) => h('strong', {}, formatDate(p.paid_at)) },
                { label: 'Metode', cell: (p) => p.method || '-' },
                { label: 'Catatan', cell: (p) => p.note || '-' },
                { label: 'Bukti', cell: proofCell },
                { label: 'Nominal', align: 'num', cell: (p) => h('strong', {}, rupiah(p.amount)) },
                {
                  label: 'Aksi',
                  align: 'num',
                  actions: true,
                  cell: (p) =>
                    h(
                      'span',
                      { class: 'cell-actions' },
                      iconButton('edit', 'Ubah pembayaran', () => paymentForm(sub, p)),
                      iconButton('trash', 'Hapus pembayaran', () => removePayment(p))
                    ),
                },
              ],
              payments
            ),
            h('p', { class: 'total' }, 'Total dibayar ', h('strong', {}, rupiah(total))),
          ]
        : emptyState('Belum ada pembayaran', 'Catat setiap kali kamu membayar langganan ini.')
    ),
  ];

  reload();
  return [page];
}
