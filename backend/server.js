require('dotenv').config();


const express = require('express');
const cors = require('cors');


const connectDB = require('./config/db');
const { startReminderScheduler } = require('./services/reminderScheduler');
const { startEventSyncScheduler } = require('./services/eventSync');


const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const whatsappRoutes = require('./routes/whatsappRoutes');


const app = express();


// CORS setup
const allowedOrigins = [
  'http://localhost:5173',
  'https://eventhub-steel-xi.vercel.app',
];


app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);


app.use(express.json());


app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/whatsapp', whatsappRoutes);


app.get('/', (req, res) => {
  res.send('Event platform API is running');
});


const PORT = process.env.PORT || 5000;


const startServer = async () => {
  try {
    // Wait for MongoDB before starting schedulers
    await connectDB();


    console.log('✅ MongoDB connected');


    // Start schedulers only after MongoDB is ready
    startReminderScheduler();
    startEventSyncScheduler();


    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(
        '   Allowing requests from: http://localhost:5173 and https://eventhub-steel-xi.vercel.app'
      );
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
};


startServer();
