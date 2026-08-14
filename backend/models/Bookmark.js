const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    reminders: {
      oneWeekSent: { type: Boolean, default: false },
      oneDaySent: { type: Boolean, default: false },
      threeHoursSent: { type: Boolean, default: false },
    },
    whatsappReminders: {
      oneWeekSent: { type: Boolean, default: false },
      oneDaySent: { type: Boolean, default: false },
      threeHoursSent: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

bookmarkSchema.index({ user: 1, event: 1 }, { unique: true });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
