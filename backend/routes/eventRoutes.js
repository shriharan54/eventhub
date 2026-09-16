const express = require('express');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const User = require('../models/User');
const College = require('../models/College');
const { protect, requireAdminOrOrganizer } = require('../middleware/auth');
const { syncEvents, getLastSync } = require('../services/eventSync');
const { checkAndSendReminders } = require('../services/reminderScheduler');
const { writeAuditLog } = require('../services/auditLogger');
const inMemoryStore = require('../config/inMemoryStore');

const router = express.Router();

// GET /api/events (Public listing with filtering and audience scoping)
router.get('/', async (req, res) => {
  try {
    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      const events = inMemoryStore.filterEvents(req.query);
      return res.json(events);
    }

    const { category, search, source, status, minPrize, scope, userCollege, userCity, userState, sort = 'deadline' } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (source) filter.source = source;
    if (status) filter.status = status;
    if (minPrize) filter['prize.amount'] = { $gte: Number(minPrize) || 0 };

    // Audience scope filters
    if (scope === 'my_college' && userCollege) {
      filter.$or = [
        { collegeNames: new RegExp(userCollege, 'i') },
        { institutionName: new RegExp(userCollege, 'i') },
        { organizer: new RegExp(userCollege, 'i') },
        { description: new RegExp(userCollege, 'i') },
      ];
    } else if (scope === 'my_city' && userCity) {
      filter.$or = [
        { city: new RegExp(userCity, 'i') },
        { location: new RegExp(userCity, 'i') },
      ];
    } else if (scope === 'my_state' && userState) {
      filter.state = new RegExp(userState, 'i');
    } else if (scope === 'online') {
      filter.$or = [
        { isOnline: true },
        { location: new RegExp('online', 'i') },
      ];
    } else if (scope === 'everyone') {
      filter.audienceType = 'public';
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      const searchFilter = {
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { organizer: searchRegex },
          { tags: searchRegex },
          { institutionName: searchRegex },
          { city: searchRegex },
          { collegeNames: searchRegex },
        ],
      };

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchFilter.$or }];
        delete filter.$or;
      } else {
        filter.$or = searchFilter.$or;
      }
    }

    const sortBy = sort === 'prize_desc' ? { 'prize.amount': -1, deadline: 1 } : { deadline: 1 };
    const events = await Event.find(filter).sort(sortBy).limit(200);
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/events/sync/status
router.get('/sync/status', async (req, res) => {
  let lastSync = null;
  try {
    lastSync = await getLastSync();
  } catch (e) {
    lastSync = null;
  }
  res.json({
    enabled: process.env.AUTO_SYNC_ENABLED !== 'false',
    schedule: process.env.EVENT_SYNC_CRON || '0 * * * *',
    lastSync,
  });
});

// GET /api/events/recommended (Protected - Universal multi-signal recommendation engine)
router.get('/recommended', protect, async (req, res) => {
  try {
    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;
    let user;
    let allEvents;

    if (isDbConnected) {
      user = await User.findById(req.userId).populate('collegeId');
      if (!user) return res.status(404).json({ message: 'User not found' });

      allEvents = await Event.find({
        $or: [
          { deadline: { $gte: new Date() } },
          { deadline: null },
          { deadline: { $exists: false } },
        ],
      });
    } else {
      user = inMemoryStore.findUserById(req.userId);
      if (!user) return res.status(404).json({ message: 'User not found' });
      allEvents = inMemoryStore.events.map((e) => ({ toObject: () => e, ...e }));
    }

    const userCollegeIdStr = user.collegeId ? (user.collegeId._id ? user.collegeId._id.toString() : user.collegeId.toString()) : '';
    const userCollegeName = (user.college || user.collegeId?.name || '').toLowerCase().trim();
    const userCollegeAliases = user.collegeId?.aliases ? user.collegeId.aliases.map(a => a.toLowerCase().trim()) : [];
    const userCity = (user.city || user.collegeId?.city || '').toLowerCase().trim();
    const userState = (user.state || user.collegeId?.state || '').toLowerCase().trim();
    const userInterests = (user.interests || []).map((i) => i.toLowerCase().trim());

    const scoredEvents = allEvents.map((eventDoc) => {
      const event = eventDoc.toObject ? eventDoc.toObject() : eventDoc;
      let score = 0;
      let reason = '';

      const instName = (event.institutionName || '').toLowerCase().trim();
      const organizer = (event.organizer || '').toLowerCase().trim();
      const desc = (event.description || '').toLowerCase().trim();
      const eventCity = (event.city || event.location || '').toLowerCase().trim();
      const eventState = (event.state || '').toLowerCase().trim();
      const isOnline = event.isOnline || /online|virtual/i.test(event.location || '');
      const eventCollegeIdStrs = (event.collegeIds || []).map(id => id ? id.toString() : '');

      // 1. Exact ID match or explicit listed college (Very High priority)
      if (userCollegeIdStr && eventCollegeIdStrs.includes(userCollegeIdStr)) {
        score += 1000;
        reason = `Recommended because this event is open to your college`;
      } 
      // 2. College name / alias match in organizer or description (High priority)
      else if (
        userCollegeName &&
        (instName === userCollegeName ||
          organizer.includes(userCollegeName) ||
          desc.includes(userCollegeName) ||
          userCollegeAliases.some(alias => alias.length >= 3 && (organizer.includes(alias) || desc.includes(alias))))
      ) {
        score += 500;
        reason = `Recommended because it is hosted by or intended for ${user.college || 'your college'}`;
      }

      // 3. Same city (Medium priority)
      if (userCity && eventCity.includes(userCity)) {
        score += 200;
        if (!reason) reason = `Recommended because it is near your city (${user.city})`;
      }

      // 4. Same state (Low to medium priority)
      if (userState && eventState.includes(userState)) {
        score += 100;
        if (!reason) reason = `Recommended because it is in your state (${user.state})`;
      }

      // 5. Online event (Additional benefit)
      if (isOnline) {
        score += 50;
        if (!reason) reason = 'Online event open to all students';
      }

      // 6. Matching interest tags (Additional benefit)
      const matchingTags = (event.tags || []).filter((tag) =>
        userInterests.includes(tag.toLowerCase().trim())
      );
      if (matchingTags.length > 0) {
        score += matchingTags.length * 20;
        if (!reason) reason = `Recommended because it matches your ${matchingTags[0]} interests`;
      }

      if (!reason) {
        reason = 'Featured student opportunity';
      }

      return {
        ...event,
        recommendationScore: score,
        recommendationReason: reason,
      };
    });

    // Sort by recommendation score descending, then prize, then deadline
    scoredEvents.sort((a, b) => {
      if (b.recommendationScore !== a.recommendationScore) {
        return b.recommendationScore - a.recommendationScore;
      }
      const aPrize = a.prize?.amount || 0;
      const bPrize = b.prize?.amount || 0;
      if (bPrize !== aPrize) {
        return bPrize - aPrize;
      }
      const aDeadline = a.deadline ? new Date(a.deadline).getTime() : Infinity;
      const bDeadline = b.deadline ? new Date(b.deadline).getTime() : Infinity;
      return aDeadline - bDeadline;
    });

    res.json(scoredEvents.slice(0, 12));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/events/:id
router.get('/:id', async (req, res) => {
  try {
    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      const event = inMemoryStore.findEventById(req.params.id);
      if (!event) return res.status(404).json({ message: 'Event not found' });
      return res.json(event);
    }
    const event = await Event.findById(req.params.id).populate('collegeIds');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/events/reminders/run (Manual scheduler trigger)
router.get('/reminders/run', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    console.log('Manual reminder check triggered via API endpoint');
    await checkAndSendReminders();
    await writeAuditLog({
      userId: req.userId,
      action: 'MANUAL_REMINDER_TRIGGER',
      details: 'Manual deadline reminder check executed',
      req,
    });
    res.json({ message: 'Reminder check completed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/events/sync (Manual sync trigger)
router.post('/sync', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    const stats = await syncEvents();
    await writeAuditLog({
      userId: req.userId,
      action: 'EVENT_SYNC_TRIGGER',
      details: `Manual event sync finished: ${JSON.stringify(stats)}`,
      req,
    });
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/events (Create manual event)
router.post('/', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;
    let event;
    if (!isDbConnected) {
      event = inMemoryStore.createEvent({ ...req.body, source: 'manual' });
    } else {
      event = await Event.create({ ...req.body, source: 'manual' });
    }
    await writeAuditLog({
      userId: req.userId,
      action: 'EVENT_CREATE',
      details: `Event created manually: "${event.title}"`,
      req,
    });
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;

