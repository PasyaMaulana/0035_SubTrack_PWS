const { z } = require('zod');
const { registerSchema, loginSchema, refreshSchema } = require('../validations/auth.validation');
const { CATEGORIES, createServiceSchema, updateServiceSchema } = require('../validations/service.validation');
const { CYCLES, STATUSES, createSubscriptionSchema, updateSubscriptionSchema } = require('../validations/subscription.validation');
const { createPaymentSchema, updatePaymentSchema } = require('../validations/payment.validation');
const { createGroupSchema, updateGroupSchema } = require('../validations/group.validation');
const { DUES_STATUSES, createMemberSchema, updateMemberSchema } = require('../validations/member.validation');

// Schema request dibuat langsung dari schema Zod, jadi dokumentasi selalu sama dengan validasi
const fromZod = (schema, example) => ({
  ...z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    io: 'input',
    override: ({ jsonSchema }) => {
      if (jsonSchema.format === 'date') delete jsonSchema.pattern; // pola tanggal terlalu panjang untuk ditampilkan
    },
  }),
  example,
});

const id = { type: 'integer', example: 1 };
const text = (example) => ({ type: 'string', example });
const nullable = (example) => ({ type: 'string', nullable: true, example });
const money = (example) => ({ type: 'integer', example });
const date = (example) => ({ type: 'string', format: 'date', example });
const list = (values) => ({ type: 'string', enum: values });
const object = (properties) => ({ type: 'object', properties });
const timestamps = {
  created_at: { type: 'string', format: 'date-time' },
  updated_at: { type: 'string', format: 'date-time' },
};
const serviceSummary = object({ id, name: text('Netflix'), category: list(CATEGORIES) });

module.exports = {
  // ---------- Request
  RegisterRequest: fromZod(registerSchema, { name: 'Budi Santoso', email: 'budi@example.com', password: 'Rahasia123' }),
  LoginRequest: fromZod(loginSchema, { email: 'user@subtrack.id', password: 'User1234' }),
  RefreshRequest: fromZod(refreshSchema, { refreshToken: 'eyJhbGciOi...' }),
  ServiceCreate: fromZod(createServiceSchema, { name: 'Vidio', category: 'STREAMING_VIDEO', website_url: 'https://www.vidio.com' }),
  ServiceUpdate: fromZod(updateServiceSchema, { is_active: false }),
  SubscriptionCreate: fromZod(createSubscriptionSchema, {
    service_id: 10, plan_name: 'Ultimate', price: 50000, billing_cycle: 'BULANAN', start_date: '2026-12-01',
  }),
  SubscriptionUpdate: fromZod(updateSubscriptionSchema, { status: 'PAUSED' }),
  PaymentCreate: fromZod(createPaymentSchema, { amount: 186000, paid_at: '2026-12-05', method: 'E-wallet' }),
  PaymentUpdate: fromZod(updatePaymentSchema, { note: 'Sudah dikonfirmasi' }),
  GroupCreate: fromZod(createGroupSchema, {
    service_id: 1, name: 'Netflix Kos', total_cost: 186000, billing_cycle: 'BULANAN', due_day: 5, max_members: 4,
  }),
  GroupUpdate: fromZod(updateGroupSchema, { name: 'Netflix Kos Baru' }),
  MemberCreate: fromZod(createMemberSchema, { member_name: 'Budi', contact: '081234567890' }),
  MemberUpdate: fromZod(updateMemberSchema, { dues_status: 'LUNAS' }),

  // ---------- Response
  User: object({ id, name: text('Pasya'), email: text('user@subtrack.id'), role: list(['ADMIN', 'USER']), ...timestamps }),
  Tokens: object({ accessToken: text('eyJhbGciOi...'), refreshToken: text('eyJhbGciOi...') }),
  Service: object({
    id, created_by: id, name: text('Netflix'), category: list(CATEGORIES),
    description: nullable('Layanan streaming film dan serial'), website_url: nullable('https://www.netflix.com'),
    is_active: { type: 'boolean' }, ...timestamps,
  }),
  Subscription: object({
    id, user_id: id, service_id: id, plan_name: text('Premium'), price: money(186000), billing_cycle: list(CYCLES),
    start_date: date('2026-12-01'), next_billing_date: date('2027-01-01'), payment_method: nullable('E-wallet'),
    status: list(STATUSES), notes: nullable(null), ...timestamps, service: serviceSummary,
  }),
  Payment: object({
    id, subscription_id: id, amount: money(186000), paid_at: date('2026-12-05'), method: nullable('E-wallet'),
    proof_file_name: nullable(null), note: nullable(null), ...timestamps,
  }),
  PaymentHistory: object({
    total: money(558000), payments: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
  }),
  Group: object({
    id, owner_id: id, service_id: id, subscription_id: { type: 'integer', nullable: true, example: 1 },
    name: text('Netflix Keluarga'), total_cost: money(186000), billing_cycle: list(CYCLES),
    due_day: { type: 'integer', example: 5 }, max_members: { type: 'integer', example: 4 },
    description: nullable(null), ...timestamps, service: serviceSummary,
    subscription: { ...object({ id, plan_name: text('Premium'), status: list(STATUSES) }), nullable: true },
    summary: object({
      member_count: { type: 'integer', example: 4 }, paid_count: { type: 'integer', example: 2 },
      suggested_share: money(46500), collected: money(93000), remaining: money(93000),
    }),
  }),
  Member: object({
    id, group_id: id, member_name: text('Rafi'), contact: nullable('rafi@example.com'), share_amount: money(46500),
    dues_status: list(DUES_STATUSES), paid_at: { ...date('2026-12-04'), nullable: true }, note: nullable(null), ...timestamps,
  }),
  UserDashboard: object({
    role: list(['USER']),
    subscriptions: object({ total: money(4), active: money(3), paused: money(1), cancelled: money(0) }),
    spending: object({
      monthly_estimate: money(295317), paid_this_month: money(0),
      by_category: { type: 'array', items: object({ category: list(CATEGORIES), amount: money(186000) }) },
    }),
    upcoming_bills: {
      type: 'array',
      items: object({ id, service_name: text('Google One'), plan_name: text('100 GB'), price: money(269000), next_billing_date: date('2027-01-20') }),
    },
    groups: object({ total: money(2), unpaid_members: money(3), outstanding_dues: money(107500) }),
  }),
  AdminDashboard: object({
    role: list(['ADMIN']),
    totals: object({ users: money(1), services: money(10), active_services: money(10), subscriptions: money(4), groups: money(2) }),
    popular_services: {
      type: 'array',
      items: object({ service_id: id, name: text('Netflix'), category: list(CATEGORIES), subscriber_count: money(1) }),
    },
  }),
  Error: {
    type: 'object',
    required: ['success', 'message'],
    properties: {
      success: { type: 'boolean', example: false },
      message: text('Pesan kesalahan'),
      errors: { type: 'array', description: 'Hanya ada pada error validasi body', items: object({ field: text('email'), message: text('Format email tidak valid') }) },
    },
  },
};
