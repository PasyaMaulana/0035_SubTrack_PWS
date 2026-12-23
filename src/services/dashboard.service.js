const { today, addDays } = require('../utils/date');
const dashboardRepository = require('../repositories/dashboard.repository');

// Biaya per bulan dari harga sesuai siklus tagihan
const MONTHLY_DIVISOR = { BULANAN: 1, TRIWULAN: 3, TAHUNAN: 12 };
const toMonthly = (sub) => Math.round(sub.price / MONTHLY_DIVISOR[sub.billing_cycle]);

// Ringkasan untuk User: langganan, pengeluaran, tagihan terdekat, dan iuran grup
async function userDashboard(userId, days) {
  const now = today();
  const monthStart = `${now.slice(0, 7)}-01`;

  const subscriptions = await dashboardRepository.findSubscriptionsByUser(userId);
  const active = subscriptions.filter((s) => s.status === 'ACTIVE');

  // Pengeluaran per kategori (estimasi per bulan)
  const byCategory = {};
  for (const s of active) {
    byCategory[s.service.category] = (byCategory[s.service.category] || 0) + toMonthly(s);
  }

  // Tagihan dalam N hari ke depan
  const limit = addDays(now, days);
  const upcoming = active
    .filter((s) => s.next_billing_date >= now && s.next_billing_date <= limit)
    .map((s) => ({
      id: s.id,
      service_name: s.service.name,
      plan_name: s.plan_name,
      price: s.price,
      next_billing_date: s.next_billing_date,
    }));

  const paidThisMonth = await dashboardRepository.sumPaymentsByUser(userId, monthStart, now);

  const groups = await dashboardRepository.findGroupsWithMembers(userId);
  const unpaid = groups.flatMap((g) => g.members).filter((m) => m.dues_status === 'BELUM_LUNAS');

  return {
    subscriptions: {
      total: subscriptions.length,
      active: active.length,
      paused: subscriptions.filter((s) => s.status === 'PAUSED').length,
      cancelled: subscriptions.filter((s) => s.status === 'CANCELLED').length,
    },
    spending: {
      monthly_estimate: active.reduce((sum, s) => sum + toMonthly(s), 0),
      paid_this_month: paidThisMonth,
      by_category: Object.entries(byCategory)
        .map(([category, amount]) => ({ category, amount }))
        .sort((a, b) => b.amount - a.amount),
    },
    upcoming_bills: upcoming,
    groups: {
      total: groups.length,
      unpaid_members: unpaid.length,
      outstanding_dues: unpaid.reduce((sum, m) => sum + m.share_amount, 0),
    },
  };
}

// Ringkasan untuk Admin: statistik sistem dan layanan terpopuler
async function adminDashboard() {
  const totals = await dashboardRepository.countTotals();
  const popular = await dashboardRepository.findPopularServices(5);

  return {
    totals,
    popular_services: popular.map((p) => ({
      service_id: p.service_id,
      name: p.service.name,
      category: p.service.category,
      subscriber_count: Number(p.get('subscriber_count')),
    })),
  };
}

// Isi dashboard menyesuaikan role, ?days dibatasi 1 sampai 60 (default 14)
async function getDashboard(user, query) {
  const days = Math.min(Math.max(Number(query.days) || 14, 1), 60);
  const data = user.role === 'ADMIN' ? await adminDashboard() : await userDashboard(user.id, days);
  return { role: user.role, ...data };
}

module.exports = { getDashboard };
