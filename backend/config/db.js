const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    mongoose.set('bufferCommands', false);
    if (!process.env.MONGO_URI) {
      console.warn('⚠️ MONGO_URI is missing from environment. Using fallback mode.');
      return false;
    }
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 1000,
    });
    console.log('✅ MongoDB connected');
    return true;
  } catch (err) {
    console.warn('⚠️ MongoDB connection error:', err.message);
    console.warn('Check that MONGO_URI in .env is correct. Continuing with fallback mode.');
    return false;
  }
};

module.exports = connectDB;

