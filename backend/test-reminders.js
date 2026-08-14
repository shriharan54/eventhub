const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const User = require('./models/User');
const Event = require('./models/Event');
const Bookmark = require('./models/Bookmark');
const { checkAndSendReminders } = require('./services/reminderScheduler');

async function runTest() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Database connected!');

    // 1. Get or create test user
    let user = await User.findOne({ email: 'hackathonalerter@gmail.com' });
    if (!user) {
      console.log('Creating test user...');
      user = await User.create({
        name: 'Test Alerter',
        email: 'hackathonalerter@gmail.com',
        password: 'hashed_password_placeholder',
        interests: ['AI/ML'],
      });
    }

    // Update settings based on arguments or environment
    const testEmail = process.argv[2] || user.email;
    const testPhone = process.argv[3] || '+1234567890';
    const enableWhatsapp = process.argv[4] === 'true' || true;

    console.log(`Setting test user parameters:`);
    console.log(`- Email: ${testEmail}`);
    console.log(`- WhatsApp Number: ${testPhone}`);
    console.log(`- WhatsApp Reminders Enabled: ${enableWhatsapp}`);

    user.email = testEmail;
    user.whatsappNumber = testPhone;
    user.whatsappReminders = enableWhatsapp;
    await user.save();

    // 2. Get or create test event (deadline in 5 days)
    let event = await Event.findOne({ title: 'E2E Email Test Hackathon' });
    if (!event) {
      console.log('Creating test event: "E2E Email Test Hackathon"');
      event = await Event.create({
        title: 'E2E Email Test Hackathon',
        description: 'Testing email and whatsapp reminder system.',
        organizer: 'EventHub Test Suite',
        category: 'Hackathon',
        tags: ['AI/ML'],
        deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        location: 'Online',
        link: 'https://example.com/e2e-test-hackathon',
        prize: { amount: 100, currency: 'USD', description: 'Test prizes' }
      });
    } else {
      // Ensure deadline is within the 1-week range (5 days)
      event.deadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
      await event.save();
    }

    // 3. Get or create bookmark
    let bookmark = await Bookmark.findOne({ user: user._id, event: event._id });
    if (!bookmark) {
      console.log('Creating bookmark for test user and event...');
      bookmark = await Bookmark.create({
        user: user._id,
        event: event._id,
        reminders: {
          oneWeekSent: false,
          oneDaySent: false,
          threeHoursSent: false
        },
        whatsappReminders: {
          oneWeekSent: false,
          oneDaySent: false,
          threeHoursSent: false
        }
      });
    } else {
      // Reset reminder status to force sending
      console.log('Resetting bookmark reminder flags...');
      bookmark.reminders = {
        oneWeekSent: false,
        oneDaySent: false,
        threeHoursSent: false
      };
      bookmark.whatsappReminders = {
        oneWeekSent: false,
        oneDaySent: false,
        threeHoursSent: false
      };
      await bookmark.save();
    }

    console.log('\n--- Running checkAndSendReminders Scheduler Test ---');
    await checkAndSendReminders();
    console.log('--- Scheduler Test Finished ---\n');

    // Check updated bookmark in database to verify state change (prevent duplicate messages)
    const updatedBookmark = await Bookmark.findById(bookmark._id);
    console.log('Updated Bookmark Reminder Flags:');
    console.log('- Email: One Week Sent =', updatedBookmark.reminders.oneWeekSent);
    console.log('- WhatsApp: One Week Sent =', updatedBookmark.whatsappReminders ? updatedBookmark.whatsappReminders.oneWeekSent : 'N/A');

    // Run scheduler check again to verify duplicate prevention
    console.log('\n--- Running checkAndSendReminders Again (Duplicate Prevention Test) ---');
    await checkAndSendReminders();
    console.log('--- Second Run Finished ---\n');

    process.exit(0);
  } catch (err) {
    console.error('Test Execution Error:', err);
    process.exit(1);
  }
}

runTest();
