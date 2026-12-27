import { api, session } from '../api.js';
import {
  h,
  load,
  panel,
  table,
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
  toOptions,
  LABELS,
  CATEGORIES,
} from '../ui.js';

const activeBadge = (service) =>
  h('span', { class: `badge badge-${service.is_active ? 'good' : 'neutral'}` }, service.is_active ? 'Aktif' : 'Nonaktif');

// Hanya link http/https yang dibuat bisa diklik
const website = (url) =>
  /^https?:\/\//.test(url || '')
    ? h(
        'a',
        { class: 'link', href: url, target: '_blank', rel: 'noopener noreferrer' },
        new URL(url).hostname.replace(/^www\./, '')
      )
    : '-';

export function servicesPage() {
  const isAdmin = session.get().user.role === 'ADMIN';
  const list = h('div');
  let params = {};
  const reload = () => load(list, () => api('GET', `/services${query(params)}`), render);

  const openForm = (service) =>
    formDialog({
      title: service ? 'Ubah layanan' : 'Tambah layanan',
      fields: [
        { name: 'name', label: 'Nama layanan', required: true, minlength: 2, maxlength: 50 },
        { name: 'category', label: 'Kategori', type: 'select', options: toOptions(CATEGORIES), required: true },
        { name: 'description', label: 'Deskripsi', type: 'textarea', maxlength: 255 },
        { name: 'website_url', label: 'Situs web', type: 'url', maxlength: 255, hint: 'Contoh: https://www.netflix.com' },
      ],
      values: service,
      submitLabel: 'Simpan',
      onSubmit: async (values) => {
        await api(service ? 'PUT' : 'POST', `/services${service ? `/${service.id}` : ''}`, values);
        toast('Layanan disimpan');
        reload();
      },
    });

  async function toggleActive(service, event) {
    const control = event.currentTarget;
    control.disabled = true;
    try {
      await api('PUT', `/services/${service.id}`, { is_active: !service.is_active });
      toast(service.is_active ? 'Layanan dinonaktifkan' : 'Layanan diaktifkan');
      reload();
    } catch (err) {
      control.disabled = false;
      toast(err.message);
    }
  }

  const remove = (service) =>
    confirmDialog({
      title: 'Hapus layanan',
      text: `${service.name} akan dihapus dari katalog. Layanan yang masih dipakai tidak bisa dihapus.`,
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        await api('DELETE', `/services/${service.id}`);
        toast('Layanan dihapus');
        reload();
      },
    });

  const render = (services) =>
    services.length
      ? table(
          'Katalog layanan',
          [
            {
              label: 'Layanan',
              main: true,
              cell: (s) =>
                h(
                  'span',
                  { class: 'row-link' },
                  avatar(s.name),
                  h('span', { class: 'stack' }, h('strong', {}, s.name), h('span', { class: 'muted' }, s.description || ''))
                ),
            },
            { label: 'Kategori', cell: (s) => LABELS[s.category] },
            { label: 'Situs', cell: (s) => website(s.website_url) },
            isAdmin && { label: 'Status', cell: activeBadge },
            isAdmin && {
              label: 'Aksi',
              align: 'num',
              actions: true,
              cell: (s) =>
                h(
                  'span',
                  { class: 'cell-actions' },
                  h(
                    'button',
                    { type: 'button', class: 'link', onclick: (event) => toggleActive(s, event) },
                    s.is_active ? 'Nonaktifkan' : 'Aktifkan'
                  ),
                  iconButton('edit', `Ubah ${s.name}`, () => openForm(s)),
                  iconButton('trash', `Hapus ${s.name}`, () => remove(s))
                ),
            },
          ].filter(Boolean),
          services
        )
      : emptyState('Layanan tidak ditemukan', 'Coba kata kunci atau kategori lain.');

  reload();
  return [
    pageHead('Katalog layanan', {
      subtitle: isAdmin ? null : 'Layanan yang bisa dipilih saat mencatat langganan.',
      actions: isAdmin ? [button('Tambah layanan', () => openForm(), { kind: 'primary', iconName: 'plus' })] : [],
    }),
    panel(
      null,
      {},
      filterBar(
        {
          placeholder: 'Cari layanan',
          options: toOptions(CATEGORIES),
          allLabel: 'Semua kategori',
          optionsLabel: 'Filter kategori',
        },
        ({ q, filter }) => {
          params = { q, category: filter };
          reload();
        }
      ),
      list
    ),
  ];
}
