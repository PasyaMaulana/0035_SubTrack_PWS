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
  toOptions,
  LABELS,
  CYCLES,
} from '../ui.js';

// Satu potongan untuk setiap tempat di grup: lunas, belum lunas, atau masih kosong
function slots(group) {
  const { paid_count: paid, member_count: members } = group.summary;
  const kind = (i) => (i < paid ? 'paid' : i < members ? 'unpaid' : 'open');
  const label = `${paid} dari ${members} anggota sudah lunas, ${group.max_members - members} tempat kosong`;
  return h(
    'div',
    { class: 'slots', role: 'img', 'aria-label': label },
    Array.from({ length: group.max_members }, (_, i) => h('i', { class: kind(i) }))
  );
}

async function openForm(group, onSaved) {
  const [services, subscriptions] = await Promise.all([api('GET', '/services'), api('GET', '/subscriptions')]);
  const options = services.map((s) => [s.id, s.name]);
  if (group && !options.some(([id]) => id === group.service_id)) options.unshift([group.service_id, group.service.name]);

  formDialog({
    title: group ? 'Ubah grup' : 'Buat grup patungan',
    fields: [
      { name: 'name', label: 'Nama grup', required: true, minlength: 3, maxlength: 50 },
      { name: 'service_id', label: 'Layanan', type: 'select', options, placeholder: 'Pilih layanan', required: true, numeric: true },
      { name: 'total_cost', label: 'Total biaya (Rp)', type: 'money', required: true, half: true },
      { name: 'billing_cycle', label: 'Siklus tagihan', type: 'select', options: toOptions(CYCLES), required: true, half: true },
      {
        name: 'max_members',
        label: 'Jumlah anggota',
        type: 'number',
        min: 2,
        max: 10,
        required: true,
        half: true,
        hint: '2 sampai 10 orang, termasuk kamu',
      },
      {
        name: 'due_day',
        label: 'Jatuh tempo tanggal',
        type: 'number',
        min: 1,
        max: 28,
        required: true,
        half: true,
        hint: '1 sampai 28',
      },
      {
        name: 'subscription_id',
        label: 'Langganan terkait',
        type: 'select',
        options: subscriptions.map((s) => [s.id, `${s.service.name} ${s.plan_name}`]),
        numeric: true,
      },
      { name: 'description', label: 'Deskripsi', type: 'textarea', maxlength: 255 },
    ],
    values: group || { max_members: 4, due_day: 5 },
    submitLabel: 'Simpan',
    onSubmit: async (values) => {
      if (group) {
        const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== (group[key] ?? null)));
        if (Object.keys(changes).length) await api('PUT', `/groups/${group.id}`, changes);
      } else await api('POST', '/groups', values);
      toast('Grup disimpan');
      onSaved();
    },
  });
}

const open = (group, onSaved) => openForm(group, onSaved).catch((err) => toast(err.message));

const groupCard = (group) =>
  h(
    'a',
    { class: 'group-card', href: `/patungan/${group.id}` },
    h(
      'div',
      { class: 'group-title' },
      avatar(group.service.name),
      h(
        'span',
        { class: 'stack' },
        h('strong', {}, group.name),
        h('span', { class: 'muted' }, `${group.service.name}, jatuh tempo tanggal ${group.due_day}`)
      )
    ),
    slots(group),
    h(
      'div',
      { class: 'group-money' },
      h('span', { class: 'stack' }, h('span', { class: 'muted' }, 'Terkumpul'), h('strong', {}, rupiah(group.summary.collected))),
      h(
        'span',
        { class: 'stack' },
        h('span', { class: 'muted' }, 'Kurang'),
        h('strong', { class: group.summary.remaining ? 'text-warn' : 'text-good' }, rupiah(group.summary.remaining))
      )
    )
  );

export function groupsPage() {
  const list = h('div');
  let params = {};
  const reload = () =>
    load(
      list,
      () => api('GET', `/groups${query(params)}`),
      (groups) => {
        if (groups.length) return h('div', { class: 'group-list' }, groups.map(groupCard));
        return params.q
          ? emptyState('Tidak ada yang cocok', 'Coba nama grup atau layanan lain.')
          : emptyState(
              'Belum ada patungan',
              'Buat grup untuk membagi biaya langganan dengan teman atau keluarga.',
              button('Buat grup', () => open(null, reload), { kind: 'primary', iconName: 'plus' })
            );
      }
    );
  reload();
  return [
    pageHead('Patungan', { actions: [button('Buat grup', () => open(null, reload), { kind: 'primary', iconName: 'plus' })] }),
    filterBar({ placeholder: 'Cari grup atau layanan' }, ({ q }) => {
      params = { q };
      reload();
    }),
    list,
  ];
}

// ---------- Detail grup dan anggota
export function groupDetailPage(id) {
  const page = h('div');
  const path = `/groups/${id}`;
  const reload = () =>
    load(
      page,
      () => Promise.all([api('GET', path), api('GET', `${path}/members`)]),
      ([group, members]) => render(group, members)
    );

  const memberForm = (group, member) =>
    formDialog({
      title: member ? 'Ubah anggota' : 'Tambah anggota',
      fields: [
        { name: 'member_name', label: 'Nama', required: true, minlength: 2, maxlength: 50 },
        { name: 'contact', label: 'Kontak', maxlength: 100, hint: 'Nomor HP atau email' },
        {
          name: 'share_amount',
          label: 'Iuran (Rp)',
          type: 'money',
          required: true,
          hint: `Dibagi rata: ${rupiah(group.summary.suggested_share)}`,
        },
        { name: 'note', label: 'Catatan', type: 'textarea', maxlength: 255 },
      ],
      values: member || { share_amount: group.summary.suggested_share },
      submitLabel: 'Simpan',
      onSubmit: async (values) => {
        await api(member ? 'PUT' : 'POST', `${path}/members${member ? `/${member.id}` : ''}`, values);
        toast('Anggota disimpan');
        reload();
      },
    });

  async function toggleDues(member, event) {
    const control = event.currentTarget;
    control.disabled = true;
    const status = member.dues_status === 'LUNAS' ? 'BELUM_LUNAS' : 'LUNAS';
    try {
      await api('PUT', `${path}/members/${member.id}`, { dues_status: status });
      toast(`${member.member_name}: ${LABELS[status].toLowerCase()}`);
      reload();
    } catch (err) {
      control.disabled = false;
      toast(err.message);
    }
  }

  const removeMember = (member) =>
    confirmDialog({
      title: 'Hapus anggota',
      text: `${member.member_name} akan dikeluarkan dari grup ini.`,
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        await api('DELETE', `${path}/members/${member.id}`);
        toast('Anggota dihapus');
        reload();
      },
    });

  const newPeriod = () =>
    confirmDialog({
      title: 'Mulai periode baru',
      text: 'Status iuran semua anggota kembali menjadi belum lunas.',
      confirmLabel: 'Mulai periode baru',
      danger: false,
      onConfirm: async () => {
        await api('POST', `${path}/new-period`);
        toast('Periode baru dimulai');
        reload();
      },
    });

  const removeGroup = (group) =>
    confirmDialog({
      title: 'Hapus grup',
      text: `${group.name} dan semua data anggotanya akan dihapus.`,
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        await api('DELETE', path);
        toast('Grup dihapus');
        navigate('/patungan');
      },
    });

  const render = (group, members) => {
    const { summary } = group;
    const isFull = summary.member_count >= group.max_members;
    return [
      pageHead(group.name, {
        subtitle: `${group.service.name}, ${LABELS[group.billing_cycle].toLowerCase()}, jatuh tempo tanggal ${group.due_day}`,
        back: { href: '/patungan', label: 'Patungan' },
        actions: [
          button('Ubah', () => open(group, reload), { iconName: 'edit' }),
          button('Hapus', () => removeGroup(group), { iconName: 'trash' }),
        ],
      }),
      panel(
        null,
        {},
        h(
          'div',
          { class: 'group-summary' },
          h(
            'div',
            {},
            h('p', { class: 'muted' }, 'Terkumpul'),
            h('p', { class: 'big' }, rupiah(summary.collected)),
            h('p', { class: 'muted' }, `dari ${rupiah(group.total_cost)}`)
          ),
          h(
            'div',
            { class: 'group-progress' },
            slots(group),
            h('p', {}, `${summary.paid_count} dari ${summary.member_count} anggota sudah lunas`),
            group.description && h('p', { class: 'muted' }, group.description)
          )
        )
      ),
      panel(
        `Anggota (${summary.member_count} dari ${group.max_members})`,
        {
          action: h(
            'div',
            { class: 'actions' },
            summary.paid_count > 0 && button('Mulai periode baru', newPeriod),
            isFull
              ? h('span', { class: 'muted' }, 'Grup penuh')
              : button('Tambah anggota', () => memberForm(group), { kind: 'primary', iconName: 'plus' })
          ),
        },
        members.length
          ? table(
              'Anggota grup',
              [
                {
                  label: 'Nama',
                  main: true,
                  cell: (m) =>
                    h(
                      'span',
                      { class: 'row-link' },
                      avatar(m.member_name),
                      h(
                        'span',
                        { class: 'stack' },
                        h('strong', {}, m.member_name),
                        h('span', { class: 'muted' }, m.contact || 'Tanpa kontak')
                      )
                    ),
                },
                { label: 'Status', cell: (m) => badge(m.dues_status) },
                { label: 'Dibayar', cell: (m) => formatDate(m.paid_at) },
                { label: 'Iuran', align: 'num', cell: (m) => h('strong', {}, rupiah(m.share_amount)) },
                {
                  label: 'Aksi',
                  align: 'num',
                  actions: true,
                  cell: (m) =>
                    h(
                      'span',
                      { class: 'cell-actions' },
                      h(
                        'button',
                        { type: 'button', class: 'link', onclick: (event) => toggleDues(m, event) },
                        m.dues_status === 'LUNAS' ? 'Batalkan lunas' : 'Tandai lunas'
                      ),
                      iconButton('edit', `Ubah ${m.member_name}`, () => memberForm(group, m)),
                      iconButton('trash', `Hapus ${m.member_name}`, () => removeMember(m))
                    ),
                },
              ],
              members
            )
          : emptyState('Belum ada anggota', 'Tambahkan orang yang ikut patungan, termasuk dirimu.')
      ),
    ];
  };

  reload();
  return [page];
}
