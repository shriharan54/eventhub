const express = require('express');
const mongoose = require('mongoose');
const College = require('../models/College');
const Event = require('../models/Event');
const User = require('../models/User');
const { protect, requireAdminOrOrganizer } = require('../middleware/auth');
const { writeAuditLog } = require('../services/auditLogger');
const inMemoryStore = require('../config/inMemoryStore');

const router = express.Router();

// GET /api/colleges/search?q=query
// Autocomplete search across name, shortName, aliases, city, state
router.get('/search', async (req, res) => {
  try {
    const { q = '' } = req.query;
    const query = q.trim();

    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      const results = inMemoryStore.searchColleges(query);
      return res.json(results);
    }

    if (!query) {
      // Return top 15 verified colleges by default
      const defaultColleges = await College.find({ isVerified: true }).limit(15).sort({ name: 1 });
      return res.json(defaultColleges);
    }

    const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const results = await College.find({
      isVerified: true,
      $or: [
        { name: regex },
        { shortName: regex },
        { aliases: regex },
        { city: regex },
        { state: regex },
      ],
    })
      .limit(15)
      .sort({ name: 1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/colleges/suggest (Protected for logged in students)
router.post('/suggest', protect, async (req, res) => {
  try {
    const { name, shortName, city, state, country, institutionType, website } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'College name is required.' });
    }

    const cleanName = name.trim();
    const normalized = cleanName.toLowerCase();

    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;

    if (!isDbConnected) {
      const existing = inMemoryStore.findCollege(
        (c) =>
          c.normalizedName === normalized ||
          c.name.toLowerCase() === normalized ||
          (c.aliases && c.aliases.some((a) => a.toLowerCase() === normalized))
      );

      if (existing) {
        return res.status(400).json({
          message: `This college is already in our database as "${existing.name}". You can select it directly from the search dropdown.`,
          college: existing,
        });
      }

      const aliases = [];
      if (shortName && shortName.trim()) {
        aliases.push(shortName.trim());
      }

      const college = inMemoryStore.createCollege({
        name: cleanName,
        normalizedName: normalized,
        shortName: shortName ? shortName.trim() : '',
        city: city ? city.trim() : '',
        state: state ? state.trim() : '',
        country: country ? country.trim() : 'India',
        institutionType: institutionType || 'Engineering',
        website: website ? website.trim() : '',
        aliases,
        isVerified: false,
        suggestedBy: req.userId,
      });

      return res.status(201).json({
        message: 'Thank you! Your college suggestion has been submitted for admin approval.',
        college,
      });
    }

    // Check for existing records by normalized name or aliases to prevent duplicates
    const existing = await College.findOne({
      $or: [
        { normalizedName: normalized },
        { name: new RegExp(`^${cleanName}$`, 'i') },
        { aliases: normalized },
      ],
    });

    if (existing) {
      return res.status(400).json({
        message: `This college is already in our database as "${existing.name}". You can select it directly from the search dropdown.`,
        college: existing,
      });
    }

    const aliases = [];
    if (shortName && shortName.trim()) {
      aliases.push(shortName.trim());
    }

    const college = await College.create({
      name: cleanName,
      normalizedName: normalized,
      shortName: shortName ? shortName.trim() : '',
      city: city ? city.trim() : '',
      state: state ? state.trim() : '',
      country: country ? country.trim() : 'India',
      institutionType: institutionType || 'Engineering',
      website: website ? website.trim() : '',
      aliases,
      isVerified: false,
      suggestedBy: req.userId,
    });

    await writeAuditLog({
      userId: req.userId,
      action: 'COLLEGE_SUGGESTION_SUBMITTED',
      details: `Suggested new college: "${cleanName}" (${city || 'N/A'})`,
      req,
    });

    res.status(201).json({
      message: 'Thank you! Your college suggestion has been submitted for admin approval.',
      college,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// GET /api/colleges/admin/pending (Protected for Admin/Organizer)
router.get('/admin/pending', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    const pendingColleges = await College.find({ isVerified: false })
      .populate('suggestedBy', 'name email')
      .sort({ createdAt: -1 });

    const pendingEvents = await Event.find({ reviewStatus: 'pending_review' })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      pendingColleges,
      pendingEvents,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/colleges/admin/approve (Protected for Admin/Organizer)
router.post('/admin/approve', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    const { collegeId, targetCollegeId, action = 'approve' } = req.body;
    const college = await College.findById(collegeId);

    if (!college) {
      return res.status(404).json({ message: 'College suggestion not found.' });
    }

    if (action === 'approve') {
      college.isVerified = true;
      await college.save();

      await writeAuditLog({
        userId: req.userId,
        action: 'COLLEGE_SUGGESTION_APPROVED',
        details: `Approved college: "${college.name}"`,
        req,
      });

      return res.json({ message: `College "${college.name}" is now verified.`, college });
    }

    if (action === 'merge' && targetCollegeId) {
      const targetCollege = await College.findById(targetCollegeId);
      if (!targetCollege) {
        return res.status(404).json({ message: 'Target merge college not found.' });
      }

      // Add merged college name & shortName to target college aliases
      if (!targetCollege.aliases.includes(college.name)) {
        targetCollege.aliases.push(college.name);
      }
      if (college.shortName && !targetCollege.aliases.includes(college.shortName)) {
        targetCollege.aliases.push(college.shortName);
      }
      await targetCollege.save();

      // Re-assign users from merged college to target college
      await User.updateMany({ collegeId: college._id }, { collegeId: targetCollege._id, college: targetCollege.name });

      // Delete merged suggestion
      await College.findByIdAndDelete(collegeId);

      await writeAuditLog({
        userId: req.userId,
        action: 'COLLEGE_SUGGESTION_MERGED',
        details: `Merged "${college.name}" into "${targetCollege.name}"`,
        req,
      });

      return res.json({ message: `Merged "${college.name}" into "${targetCollege.name}".` });
    }

    res.status(400).json({ message: 'Invalid action parameter.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/colleges/admin/reject (Protected for Admin/Organizer)
router.post('/admin/reject', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    const { collegeId } = req.body;
    const college = await College.findByIdAndDelete(collegeId);
    if (!college) {
      return res.status(404).json({ message: 'College not found.' });
    }

    await writeAuditLog({
      userId: req.userId,
      action: 'COLLEGE_SUGGESTION_REJECTED',
      details: `Rejected college suggestion: "${college.name}"`,
      req,
    });

    res.json({ message: `College suggestion "${college.name}" was rejected.` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/colleges/admin/resolve-event (Protected for Admin/Organizer)
router.post('/admin/resolve-event', protect, requireAdminOrOrganizer, async (req, res) => {
  try {
    const { eventId, collegeIds = [], audienceType = 'public' } = req.body;
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found.' });

    event.collegeIds = collegeIds;
    event.audienceType = audienceType;
    event.reviewStatus = 'approved';
    event.uncertainColleges = [];
    await event.save();

    await writeAuditLog({
      userId: req.userId,
      action: 'EVENT_COLLEGE_MATCH_RESOLVED',
      details: `Resolved college matching for event "${event.title}"`,
      req,
    });

    res.json({ message: 'Event review updated successfully.', event });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
