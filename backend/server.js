const path = require('path');
const result = require('dotenv').config({ path: path.join(__dirname, '.env') });
if (result.error) {
  console.error('⚠️ Failed to load .env file:', result.error.message);
}
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { startReminderScheduler } = require('./services/reminderScheduler');
const { startEventSyncScheduler } = require('./services/eventSync');

const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');

const app = express();

connectDB();

// Explicit CORS setup — allow the frontend dev server to call this API.
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookmarks', bookmarkRoutes);

app.get('/', (req, res) => res.send('Event platform API is running'));

startReminderScheduler();
startEventSyncScheduler();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`   Allowing requests from: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
});
