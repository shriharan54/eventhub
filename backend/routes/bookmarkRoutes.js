const express = require('express');
const Bookmark = require('../models/Bookmark');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/:eventId', protect, async (req, res) => {
  try {
    const bookmark = await Bookmark.create({
      user: req.userId,
      event: req.params.eventId,
    });
    res.status(201).json(bookmark);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Already bookmarked' });
    }
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:eventId', protect, async (req, res) => {
  try {
    await Bookmark.findOneAndDelete({ user: req.userId, event: req.params.eventId });
    res.json({ message: 'Bookmark removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.userId }).populate('event');
    res.json(bookmarks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
