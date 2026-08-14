const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Bookmark = require('../models/Bookmark');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendReminderEmail = async (toEmail, eventTitle, deadline) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: toEmail,
      subject: `Reminder: "${eventTitle}" deadline is approaching`,
      text: `Hi! The deadline for "${eventTitle}" is on ${new Date(deadline).toLocaleString()}. Don't miss it!`,
    });
    console.log(`Reminder sent to ${toEmail} for "${eventTitle}"`);
  } catch (err) {
    console.error('Email send error:', err.message);
  }
};

const checkAndSendReminders = async () => {
  const now = new Date();
  const bookmarks = await Bookmark.find().populate('user').populate('event');

  for (const bm of bookmarks) {
    if (!bm.event || !bm.user) continue;
    if (!bm.event.deadline) continue;
    const hoursLeft = (new Date(bm.event.deadline) - now) / (1000 * 60 * 60);

    if (hoursLeft <= 168 && hoursLeft > 24 && !bm.reminders.oneWeekSent) {
      await sendReminderEmail(bm.user.email, bm.event.title, bm.event.deadline);
      bm.reminders.oneWeekSent = true;
      await bm.save();
    } else if (hoursLeft <= 24 && hoursLeft > 3 && !bm.reminders.oneDaySent) {
      await sendReminderEmail(bm.user.email, bm.event.title, bm.event.deadline);
      bm.reminders.oneDaySent = true;
      await bm.save();
    } else if (hoursLeft <= 3 && hoursLeft > 0 && !bm.reminders.threeHoursSent) {
      await sendReminderEmail(bm.user.email, bm.event.title, bm.event.deadline);
      bm.reminders.threeHoursSent = true;
      await bm.save();
    }
  }
};

const startReminderScheduler = () => {
  // Run an initial check immediately on server startup
  console.log('Running initial deadline reminder check on startup...');
  checkAndSendReminders();

  cron.schedule('0 * * * *', () => {
    console.log('Running deadline reminder check...');
    checkAndSendReminders();
  });
};

module.exports = { startReminderScheduler, checkAndSendReminders };
