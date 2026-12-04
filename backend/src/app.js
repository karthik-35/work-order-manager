const { host } = require('./config/runtime');
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const workOrderRoutes = require('./routes/workOrders');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/work-orders', workOrderRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

if (require.main === module) {
  app.listen(PORT, host, () => {
    // eslint-disable-next-line no-console
    console.warn(`Server running at http://${host}:${PORT}`);
  });
}

module.exports = app;
