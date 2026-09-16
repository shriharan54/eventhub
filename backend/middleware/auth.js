const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const inMemoryStore = require('../config/inMemoryStore');

const JWT_SECRET = process.env.JWT_SECRET || 'eventhub_default_jwt_secret_dev_2026';

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, token invalid' });
  }
};

const requireAdminOrOrganizer = async (req, res, next) => {
  try {
    const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;
    const user = isDbConnected
      ? await User.findById(req.userId)
      : inMemoryStore.findUserById(req.userId);
    if (!user || (user.role !== 'admin' && user.role !== 'organizer')) {
      return res.status(403).json({ message: 'Access denied: Organizer or Admin privileges required.' });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  protect,
  requireAdminOrOrganizer,
};

