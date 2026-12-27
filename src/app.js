const path = require('path');
const express = require('express');
const docsRoutes = require('./routes/docs.routes');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const serviceRoutes = require('./routes/service.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const groupRoutes = require('./routes/group.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const chatRoutes = require('./routes/chat.routes');
const errorHandler = require('./middlewares/errorHandler');
const { apiLimiter } = require('./middlewares/rateLimit');
const { fail } = require('./utils/response');

const app = express();

// Di Vercel request datang lewat proxy, IP asli pengunjung diambil dari header proxy
if (process.env.VERCEL) app.set('trust proxy', 1);

app.use('/api/v1', apiLimiter);
app.use(express.json());

app.use('/api-docs', docsRoutes);
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);
app.use('/api/v1/groups', groupRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/chat', chatRoutes);

// Frontend. Di Vercel folder public/ disajikan langsung oleh Vercel, bukan lewat Express
app.use(express.static(path.join(__dirname, '..', 'public')));

// Route yang tidak terdaftar
app.use((req, res) => fail(res, 'Endpoint tidak ditemukan', 404));

// Error handler dipasang paling akhir
app.use(errorHandler);

module.exports = app;
