const express = require('express');
const Event = require('../models/Event');
const User = require('../models/User');
const protect = require('../middleware/auth');
const { syncEvents, getLastSync } = require('../services/eventSync');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { category, search, source, status, minPrize, sort = 'deadline' } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (source) filter.source = source;
    if (status) filter.status = status;
    if (minPrize) filter['prize.amount'] = { $gte: Number(minPrize) || 0 };
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { organizer: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
      ];
    }
    const sortBy = sort === 'prize_desc' ? { 'prize.amount': -1, deadline: 1 } : { deadline: 1 };
    const events = await Event.find(filter).sort(sortBy).limit(200);
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/sync/status', (req, res) => {
  res.json({
    enabled: process.env.AUTO_SYNC_ENABLED !== 'false',
    schedule: process.env.EVENT_SYNC_CRON || '0 2 * * *',
    lastSync: getLastSync(),
  });
});

router.get('/recommended', protect, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const interests = user.interests || [];
    let events = [];
    if (interests.length > 0) {
      events = await Event.find({
        tags: { $in: interests },
        $or: [
          { deadline: { $gte: new Date() } },
          { deadline: null, eventDate: { $gte: new Date() } },
          { deadline: { $exists: false }, eventDate: { $gte: new Date() } },
        ],
      }).sort({ deadline: 1 }).limit(12);
    }
    if (events.length === 0) {
      events = await Event.find({
        $or: [
          { deadline: { $gte: new Date() } },
          { deadline: null, eventDate: { $gte: new Date() } },
          { deadline: { $exists: false }, eventDate: { $gte: new Date() } },
        ],
      }).sort({ deadline: 1 }).limit(12);
    }
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const { checkAndSendReminders } = require('../services/reminderScheduler');

router.get('/reminders/run', async (req, res) => {
  try {
    console.log('Manual reminder check triggered via API endpoint');
    await checkAndSendReminders();
    res.json({ message: 'Reminder check completed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/sync', protect, async (req, res) => {
  try {
    const stats = await syncEvents();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const event = await Event.create({ ...req.body, source: 'manual' });
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
