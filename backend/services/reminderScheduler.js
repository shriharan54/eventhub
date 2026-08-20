const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Bookmark = require('../models/Bookmark');
const { writeAuditLog } = require('./auditLogger');

// Email Transporter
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
    console.log(`[Email Reminder] Sent to ${toEmail} for "${eventTitle}"`);
  } catch (err) {
    console.error('[Email Reminder] Error:', err.message);
  }
};

/**
 * Validates international phone number format (E.164 standard, e.g. +916385837155)
 */
const isValidE164 = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  return /^\+[1-9]\d{1,14}$/.test(phone.trim());
};

/**
 * Sends approved WhatsApp template message via official Meta Cloud API
 */
const sendWhatsAppReminder = async (phone, eventTitle, deadline, eventUrl) => {
  const cleanPhone = phone.trim();

  // Validate E.164 international phone number format
  if (!isValidE164(cleanPhone)) {
    console.warn(`[WhatsApp Reminder] Invalid phone number skipped: "${cleanPhone}"`);
    await writeAuditLog({
      action: 'WHATSAPP_REMINDER_SKIPPED_INVALID_PHONE',
      details: `Phone number "${cleanPhone}" is not valid E.164 format for event "${eventTitle}"`,
    });
    return false;
  }

  // Check if WhatsApp reminders are globally enabled
  if (process.env.WHATSAPP_ENABLED !== 'true') {
    return false;
  }

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || 'eventhub_deadline_reminder';
  const languageCode = process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US';

  const formattedDeadline = new Date(deadline).toLocaleString();

  // If Meta API credentials are not set in .env, perform a high-fidelity console mock
  if (!phoneId || !accessToken) {
    console.log(`[WhatsApp Mock Dispatch] Template "${templateName}" to ${cleanPhone}: "${eventTitle} closes tomorrow at ${formattedDeadline}. Apply here: ${eventUrl}"`);
    await writeAuditLog({
      action: 'WHATSAPP_REMINDER_MOCK_DELIVERED',
      details: `Mock WhatsApp sent to ${cleanPhone} for event "${eventTitle}"`,
    });
    return true;
  }

  // Official Meta Cloud API endpoint POST request
  try {
    const url = `https://graph.facebook.com/v17.0/${phoneId}/messages`;
    const payload = {
      messaging_product: 'whatsapp',
      to: cleanPhone.replace('+', ''),
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: eventTitle },
              { type: 'text', text: formattedDeadline },
              { type: 'text', text: eventUrl },
            ],
          },
        ],
      },
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Meta API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log(`[WhatsApp Reminder] Success: Message ID ${data.messages?.[0]?.id} to ${cleanPhone}`);
    
    await writeAuditLog({
      action: 'WHATSAPP_REMINDER_DELIVERED',
      details: `WhatsApp reminder delivered to ${cleanPhone} for "${eventTitle}"`,
    });

    return true;
  } catch (err) {
    console.error(`[WhatsApp Reminder] Meta API Dispatch Failed:`, err.message);
    await writeAuditLog({
      action: 'WHATSAPP_REMINDER_FAILED',
      details: `WhatsApp dispatch failure to ${cleanPhone}: ${err.message}`,
    });
    // Return false so scheduler records failure without crashing
    return false;
  }
};

/**
 * Hourly deadline reminder worker
 */
const checkAndSendReminders = async () => {
  const now = new Date();
  try {
    const bookmarks = await Bookmark.find().populate('user').populate('event');

    for (const bm of bookmarks) {
      if (!bm.event || !bm.user) continue;
      if (!bm.event.deadline) continue;

      const deadlineDate = new Date(bm.event.deadline);
      const hoursLeft = (deadlineDate - now) / (1000 * 60 * 60);

      // Check User WhatsApp consent and phone
      const hasWAConsent = !!bm.user.whatsappConsent;
      const waNumber = bm.user.whatsappNumber;

      // SINGLE 24-HOUR REMINDER (Between 23 and 25 hours away)
      if (hoursLeft <= 25 && hoursLeft >= 23 && !bm.reminderSent) {
        if (hasWAConsent && waNumber) {
          const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
          const eventUrl = `${clientUrl}/events/${bm.event._id}`;
          
          const sent = await sendWhatsAppReminder(waNumber, bm.event.title, bm.event.deadline, eventUrl);
          if (sent) {
            bm.reminderSent = true;
            await bm.save();
          }
        }
      }
    }
  } catch (err) {
    console.error('Error running checkAndSendReminders:', err.message);
  }
};

const startReminderScheduler = () => {
  console.log('Running initial deadline reminder check on startup...');
  checkAndSendReminders();

  // Run cron job based on env or default hourly
  const cronSchedule = process.env.REMINDER_CRON || '0 * * * *';
  cron.schedule(cronSchedule, () => {
    console.log('Running scheduled deadline reminder check...');
    checkAndSendReminders();
  });
};

module.exports = { startReminderScheduler, checkAndSendReminders, sendWhatsAppReminder };
