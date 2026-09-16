require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const { startReminderScheduler } = require('./services/reminderScheduler');
const { startEventSyncScheduler } = require('./services/eventSync');

const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const collegeRoutes = require('./routes/collegeRoutes');

const app = express();

// Enable CORS for AI Studio container, localhost, and deployed instances
app.use(cors({ origin: true, credentials: true }));

app.use(express.json());

// API health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'EventHub API' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/colleges', collegeRoutes);

// Error middleware for graceful database handling
app.use((err, req, res, next) => {
  if (
    err.name === 'MongooseError' ||
    err.name === 'MongoNetworkError' ||
    (err.message && err.message.includes('buffering timed out'))
  ) {
    console.warn('[AI Studio] Database offline — returning mock empty response');
    if (req.method === 'GET') {
      return res.json(req.path.endsWith('s') || req.path.endsWith('s/') ? [] : {});
    }
    return res.status(503).json({ error: 'Service temporarily unavailable (database offline)' });
  }
  next(err);
});

const PORT = 3000;

const startServer = async () => {
  try {
    const isDbConnected = await connectDB();

    if (isDbConnected) {
      console.log('✅ MongoDB connected');
      startReminderScheduler();
      startEventSyncScheduler();
    } else {
      console.log('ℹ️ Running in seamless in-memory mode (pre-loaded with Kongu and student events).');
    }

    // Frontend integration (Vite middleware in dev, static files in production)
    const frontendDir = path.resolve(__dirname, '../frontend');
    const distDir = path.resolve(__dirname, '../frontend/dist');

    if (process.env.NODE_ENV !== 'production') {
      try {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
          server: { middlewareMode: true },
          appType: 'spa',
          root: frontendDir,
          configFile: path.resolve(frontendDir, 'vite.config.js'),
        });
        app.use(vite.middlewares);
        app.use('*', async (req, res, next) => {
          const url = req.originalUrl;
          try {
            let template = fs.readFileSync(path.resolve(frontendDir, 'index.html'), 'utf-8');
            template = await vite.transformIndexHtml(url, template);
            res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
          } catch (e) {
            vite.ssrFixStacktrace(e);
            next(e);
          }
        });
        console.log('✅ Vite middleware integrated for dev mode');
      } catch (viteErr) {
        console.warn('⚠️ Vite middleware initialization failed, falling back to static:', viteErr.message);
        app.use(express.static(distDir));
        app.get('*', (req, res) => {
          res.sendFile(path.resolve(distDir, 'index.html'));
        });
      }
    } else {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`✅ Server running on http://0.0.0.0:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

