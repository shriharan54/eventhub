const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const User = require('./models/User');
const Event = require('./models/Event');
const College = require('./models/College');
const AuditLog = require('./models/AuditLog');
const { sendWhatsAppReminder } = require('./services/reminderScheduler');

const runTests = async () => {
  console.log('============ STARTING EVENTHUB UNIVERSAL TEST SUITE ============');
  let passed = 0;
  let failed = 0;

  const assert = (condition, testName) => {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}`);
      failed++;
    }
  };

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for testing.');

    // SCENARIO 1: College Directory Autocomplete & Alias Search
    console.log('\n--- Scenario 1: College Search Autocomplete ---');
    const kecResults = await College.find({
      isVerified: true,
      $or: [{ name: /KEC/i }, { shortName: /KEC/i }, { aliases: /KEC/i }],
    });
    assert(kecResults.some((c) => c.name === 'Kongu Engineering College'), 'Searching "KEC" resolves to Kongu Engineering College');

    const iitResults = await College.find({
      isVerified: true,
      $or: [{ name: /IIT/i }, { shortName: /IIT/i }, { aliases: /IIT/i }],
    });
    assert(iitResults.length >= 2, 'Searching "IIT" returns multiple IIT campuses (Madras, Bombay)');

    // SCENARIO 2: Prevention of Duplicate College Suggestions
    console.log('\n--- Scenario 2: Duplicate Suggestion Prevention ---');
    const existingCheck = await College.findOne({
      $or: [
        { normalizedName: 'anna university' },
        { name: new RegExp('^Anna University$', 'i') },
        { aliases: 'anna university' },
      ],
    });
    assert(existingCheck !== null, 'Duplicate check correctly identifies existing "Anna University"');

    // SCENARIO 3: User Profile College Reference
    console.log('\n--- Scenario 3: User Profile College Reference ---');
    const student = await User.findOne({ email: 'student@kongu.edu' }).populate('collegeId');
    assert(student.collegeId !== null && student.collegeId.shortName === 'KEC', 'Student record stores valid College._id reference to KEC');

    // SCENARIO 4: Universal Recommendation Engine for Different Colleges
    console.log('\n--- Scenario 4: Universal Recommendations across Colleges ---');
    const allEvents = await Event.find({});
    const scoreForUser = (event, user) => {
      let score = 0;
      const userCollegeName = (user.college || '').toLowerCase().trim();
      const userCollegeIdStr = user.collegeId ? user.collegeId._id.toString() : '';
      const instName = (event.institutionName || '').toLowerCase().trim();
      const eventCollegeIdStrs = (event.collegeIds || []).map((id) => id.toString());

      if (userCollegeIdStr && eventCollegeIdStrs.includes(userCollegeIdStr)) {
        score += 1000;
      } else if (userCollegeName && instName.includes(userCollegeName)) {
        score += 500;
      }
      return score;
    };

    // Test 4A: Kongu Student
    const konguScored = allEvents.map((e) => ({ ...e.toObject(), score: scoreForUser(e, student) }));
    konguScored.sort((a, b) => b.score - a.score);
    assert(
      konguScored[0].institutionName === 'Kongu Engineering College',
      'Kongu student receives Kongu Engineering College event as #1 recommendation'
    );

    // Test 4B: Switch student to PSG Tech
    const psgCollege = await College.findOne({ shortName: 'PSG Tech' });
    student.collegeId = psgCollege._id;
    student.college = psgCollege.name;
    student.city = psgCollege.city;

    const psgScored = allEvents.map((e) => ({ ...e.toObject(), score: scoreForUser(e, student) }));
    psgScored.sort((a, b) => b.score - a.score);
    assert(
      psgScored[0].institutionName === 'PSG College of Technology',
      'Switching student to PSG Tech immediately updates #1 recommendation to PSG College of Technology event'
    );

    // Test 4C: Switch student to IIT Bombay
    const iitbCollege = await College.findOne({ shortName: 'IIT Bombay' });
    student.collegeId = iitbCollege._id;
    student.college = iitbCollege.name;
    student.city = iitbCollege.city;

    const iitbScored = allEvents.map((e) => ({ ...e.toObject(), score: scoreForUser(e, student) }));
    iitbScored.sort((a, b) => b.score - a.score);
    assert(
      iitbScored[0].institutionName === 'IIT Bombay',
      'Switching student to IIT Bombay updates #1 recommendation to IIT Bombay event'
    );

    // Reset student back to Kongu
    const originalKongu = await College.findOne({ shortName: 'KEC' });
    student.collegeId = originalKongu._id;
    student.college = originalKongu.name;
    student.city = originalKongu.city;
    await student.save();

    // SCENARIO 5: WhatsApp E.164 Validation & Delivery
    console.log('\n--- Scenario 5: WhatsApp E.164 Validation & Delivery ---');
    process.env.WHATSAPP_ENABLED = 'true';
    const validSent = await sendWhatsAppReminder('+916385837155', 'Universal Test Event', new Date(), 'http://localhost:5173');
    assert(validSent === true, 'Opted-in valid E.164 phone delivers reminder successfully');

    const invalidSent = await sendWhatsAppReminder('invalid_phone', 'Universal Test Event', new Date(), 'http://localhost:5173');
    assert(invalidSent === false, 'Invalid non-E.164 phone number is rejected and logged');

    // SCENARIO 6: Security Audit Logs
    console.log('\n--- Scenario 6: Security Audit Logging ---');
    const auditCount = await AuditLog.countDocuments({});
    assert(auditCount > 0, `Security audit logs recorded in database (${auditCount} entries)`);

    console.log(`\n================ TEST RESULTS ================`);
    console.log(`PASSED: ${passed}`);
    console.log(`FAILED: ${failed}`);
    console.log(`===============================================`);

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err.message);
    process.exit(1);
  }
};

runTests();
