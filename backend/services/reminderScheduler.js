const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Bookmark = require('../models/Bookmark');
const { sendWhatsAppReminder } = require('./whatsappService');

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

    // --- 1. Email Reminders (Existing System) ---
    try {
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
    } catch (emailErr) {
      console.error(`Email reminder failed for user ${bm.user.email}:`, emailErr.message);
    }

    // --- 2. WhatsApp Reminders (New Opt-In System) ---
    if (bm.user.whatsappReminders && bm.user.whatsappNumber) {
      try {
        const eventLink = bm.event.link || `${process.env.CLIENT_URL || 'http://localhost:5173'}/events/${bm.event._id}`;
        
        if (hoursLeft <= 168 && hoursLeft > 24 && (!bm.whatsappReminders || !bm.whatsappReminders.oneWeekSent)) {
          const res = await sendWhatsAppReminder(bm.user.whatsappNumber, bm.event.title, bm.event.deadline, eventLink);
          if (res.success) {
            console.log(`WhatsApp reminder sent successfully to user ${bm.user.whatsappNumber}`);
            bm.whatsappReminders = bm.whatsappReminders || {};
            bm.whatsappReminders.oneWeekSent = true;
            await bm.save();
          } else {
            console.error(`WhatsApp reminder failed for user ${bm.user.email}: ${res.error}`);
          }
        } else if (hoursLeft <= 24 && hoursLeft > 3 && (!bm.whatsappReminders || !bm.whatsappReminders.oneDaySent)) {
          const res = await sendWhatsAppReminder(bm.user.whatsappNumber, bm.event.title, bm.event.deadline, eventLink);
          if (res.success) {
            console.log(`WhatsApp reminder sent successfully to user ${bm.user.whatsappNumber}`);
            bm.whatsappReminders = bm.whatsappReminders || {};
            bm.whatsappReminders.oneDaySent = true;
            await bm.save();
          } else {
            console.error(`WhatsApp reminder failed for user ${bm.user.email}: ${res.error}`);
          }
        } else if (hoursLeft <= 3 && hoursLeft > 0 && (!bm.whatsappReminders || !bm.whatsappReminders.threeHoursSent)) {
          const res = await sendWhatsAppReminder(bm.user.whatsappNumber, bm.event.title, bm.event.deadline, eventLink);
          if (res.success) {
            console.log(`WhatsApp reminder sent successfully to user ${bm.user.whatsappNumber}`);
            bm.whatsappReminders = bm.whatsappReminders || {};
            bm.whatsappReminders.threeHoursSent = true;
            await bm.save();
          } else {
            console.error(`WhatsApp reminder failed for user ${bm.user.email}: ${res.error}`);
          }
        }
      } catch (waErr) {
        console.error(`WhatsApp reminder failed for user ${bm.user.email}:`, waErr.message);
      }
    }
  }
};

const startReminderScheduler = () => {
  cron.schedule('0 * * * *', () => {
    console.log('Running deadline reminder check...');
    checkAndSendReminders();
  });
};

module.exports = { startReminderScheduler, checkAndSendReminders };
