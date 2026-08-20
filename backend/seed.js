const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Event = require('./models/Event');
const User = require('./models/User');
const College = require('./models/College');

const sampleColleges = [
  {
    name: 'Kongu Engineering College',
    normalizedName: 'kongu engineering college',
    shortName: 'KEC',
    city: 'Perundurai',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['KEC', 'Kongu', 'Kongu Engg College', 'Kongu Engineering'],
    isVerified: true,
  },
  {
    name: 'Anna University',
    normalizedName: 'anna university',
    shortName: 'AU',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'University',
    aliases: ['AU', 'Anna Univ', 'Anna University Chennai'],
    isVerified: true,
  },
  {
    name: 'PSG College of Technology',
    normalizedName: 'psg college of technology',
    shortName: 'PSG Tech',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['PSG', 'PSG Tech', 'PSG College'],
    isVerified: true,
  },
  {
    name: 'Indian Institute of Technology Madras',
    normalizedName: 'indian institute of technology madras',
    shortName: 'IIT Madras',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['IITM', 'IIT Madras', 'IITM Chennai'],
    isVerified: true,
  },
  {
    name: 'Indian Institute of Technology Bombay',
    normalizedName: 'indian institute of technology bombay',
    shortName: 'IIT Bombay',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['IITB', 'IIT Bombay', 'IITB Mumbai'],
    isVerified: true,
  },
  {
    name: 'SRM Institute of Science and Technology',
    normalizedName: 'srm institute of science and technology',
    shortName: 'SRM',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'University',
    aliases: ['SRM', 'SRMIST', 'SRM Kattankulathur'],
    isVerified: true,
  },
  {
    name: 'Vellore Institute of Technology',
    normalizedName: 'vellore institute of technology',
    shortName: 'VIT',
    city: 'Vellore',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'University',
    aliases: ['VIT', 'VIT Vellore'],
    isVerified: true,
  },
  {
    name: 'BITS Pilani',
    normalizedName: 'bits pilani',
    shortName: 'BITS',
    city: 'Pilani',
    state: 'Rajasthan',
    country: 'India',
    institutionType: 'University',
    aliases: ['BITS', 'Birla Institute of Technology and Science'],
    isVerified: true,
  },
  {
    name: 'National Institute of Technology Tiruchirappalli',
    normalizedName: 'national institute of technology tiruchirappalli',
    shortName: 'NIT Trichy',
    city: 'Tiruchirappalli',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['NITT', 'NIT Trichy', 'NIT Tiruchirappalli'],
    isVerified: true,
  },
  {
    name: 'Indian Institute of Science',
    normalizedName: 'indian institute of science',
    shortName: 'IISc',
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    institutionType: 'University',
    aliases: ['IISc', 'IISc Bangalore'],
    isVerified: true,
  },
  {
    name: 'Nandha Engineering College',
    normalizedName: 'nandha engineering college',
    shortName: 'NEC',
    city: 'Perundurai',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['NEC', 'Nandha'],
    isVerified: true,
  },
  {
    name: 'Coimbatore Institute of Technology',
    normalizedName: 'coimbatore institute of technology',
    shortName: 'CIT',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    country: 'India',
    institutionType: 'Engineering',
    aliases: ['CIT', 'CIT Coimbatore'],
    isVerified: true,
  },
];

const seedDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('MONGO_URI is missing from your .env file.');
      process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    
    // 1. Seed Colleges
    await College.deleteMany({});
    const insertedColleges = await College.insertMany(sampleColleges);
    console.log(`✅ Seeded ${insertedColleges.length} verified colleges!`);

    // Helper to find college ID by shortName or name
    const getCollege = (nameKey) => insertedColleges.find(
      (c) => c.shortName === nameKey || c.name === nameKey || c.aliases.includes(nameKey)
    );

    const kongu = getCollege('KEC');
    const psg = getCollege('PSG Tech');
    const iitb = getCollege('IIT Bombay');
    const nandha = getCollege('NEC');

    // 2. Seed Events
    const sampleEvents = [
      {
        title: 'Kongu National Web Conclave 2026',
        description: 'The premier national web development conclave. Special tracks for AI integration.',
        organizer: 'Kongu Tech Department',
        category: 'Conference',
        tags: ['web dev', 'AI/ML'],
        deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        location: 'Perundurai, Tamil Nadu',
        link: 'https://example.com/kongu-conclave',
        prize: { amount: 50000, currency: 'INR', description: '₹50,000 total cash prizes' },
        audienceType: 'college_specific',
        collegeIds: kongu ? [kongu._id] : [],
        collegeNames: [kongu ? kongu.name : 'Kongu Engineering College'],
        institutionName: 'Kongu Engineering College',
        institutionId: 'KEC01',
        city: 'Perundurai',
        state: 'Tamil Nadu',
        isOnline: false,
        source: 'manual',
        reviewStatus: 'approved',
      },
      {
        title: 'Alumni Pitch Challenge',
        description: 'Pitch your startup ideas to prominent venture funds and alumni angels.',
        organizer: 'Kongu Engineering College Alumni Association',
        category: 'Competition',
        tags: ['business', 'product'],
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        eventDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
        location: 'Erode, Tamil Nadu',
        link: 'https://example.com/alumni-pitch',
        prize: { amount: 100000, currency: 'INR', description: 'Seed funding opportunities' },
        audienceType: 'college_specific',
        collegeIds: kongu ? [kongu._id] : [],
        collegeNames: [kongu ? kongu.name : 'Kongu Engineering College'],
        institutionName: 'Kongu Engineering College',
        city: 'Erode',
        state: 'Tamil Nadu',
        isOnline: false,
        source: 'manual',
        reviewStatus: 'approved',
      },
      {
        title: 'Perundurai Ideation Hack',
        description: 'Solve civic problems in Perundurai area using technology and science.',
        organizer: 'Nandha Tech Club',
        category: 'Hackathon',
        tags: ['AI/ML', 'data science'],
        deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        eventDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
        location: 'Perundurai',
        link: 'https://example.com/perundurai-hack',
        prize: { amount: 25000, currency: 'INR', description: 'Cash prizes plus trophies' },
        audienceType: 'city_specific',
        collegeIds: nandha ? [nandha._id] : [],
        collegeNames: [nandha ? nandha.name : 'Nandha Engineering College'],
        institutionName: 'Nandha Engineering College',
        city: 'Perundurai',
        state: 'Tamil Nadu',
        isOnline: false,
        source: 'manual',
        reviewStatus: 'approved',
      },
      {
        title: 'Tamil Nadu State Coders League',
        description: 'Statewide competitive coding league for all engineering institutions.',
        organizer: 'PSG Coding Forum',
        category: 'Contest',
        tags: ['web dev', 'AI/ML'],
        deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        eventDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        location: 'Coimbatore, Tamil Nadu',
        link: 'https://example.com/tn-coders',
        prize: { amount: 75000, currency: 'INR', description: 'Cash prizes and certificates' },
        audienceType: 'state_specific',
        collegeIds: psg ? [psg._id] : [],
        collegeNames: [psg ? psg.name : 'PSG College of Technology'],
        institutionName: 'PSG College of Technology',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        isOnline: false,
        source: 'manual',
        reviewStatus: 'approved',
      },
      {
        title: 'Global Javascript Jam 2026',
        description: 'Free virtual hackathon. Build open-source libraries or components using Javascript.',
        organizer: 'WebDev Global',
        category: 'Hackathon',
        tags: ['web dev'],
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        eventDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
        location: 'Online',
        link: 'https://example.com/js-jam',
        prize: { amount: 30000, currency: 'INR', description: 'Cash prizes for top 3 creations' },
        audienceType: 'public',
        collegeIds: [],
        collegeNames: [],
        city: '',
        state: '',
        isOnline: true,
        source: 'manual',
        reviewStatus: 'approved',
      },
      {
        title: 'IIT Bombay Mega Hackathon',
        description: 'The biggest college hackathon in Western India.',
        organizer: 'IITB TechFest',
        category: 'Hackathon',
        tags: ['AI/ML', 'web dev', 'finance'],
        deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
        eventDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        location: 'Mumbai, Maharashtra',
        link: 'https://example.com/iitb-hack',
        prize: { amount: 150000, currency: 'INR', description: '₹1.5 Lakh total prize money' },
        audienceType: 'college_specific',
        collegeIds: iitb ? [iitb._id] : [],
        collegeNames: [iitb ? iitb.name : 'Indian Institute of Technology Bombay'],
        institutionName: 'IIT Bombay',
        city: 'Mumbai',
        state: 'Maharashtra',
        isOnline: false,
        source: 'manual',
        reviewStatus: 'approved',
      },
    ];

    await Event.deleteMany({});
    await Event.insertMany(sampleEvents);
    console.log(`✅ Seeded ${sampleEvents.length} sample events!`);

    // 3. Seed Users
    await User.deleteMany({});
    
    const hashedUserPassword = await bcrypt.hash('Student@123', 10);
    const studentUser = await User.create({
      name: 'Kongu Student',
      email: 'student@kongu.edu',
      password: hashedUserPassword,
      role: 'user',
      collegeId: kongu ? kongu._id : null,
      college: kongu ? kongu.name : 'Kongu Engineering College',
      city: 'Perundurai',
      state: 'Tamil Nadu',
      country: 'India',
      interests: ['web dev', 'AI/ML'],
      whatsappNumber: '+916385837155',
      whatsappConsent: true,
      whatsappConsentDate: new Date(),
    });
    console.log(`✅ Seeded student test user: ${studentUser.email} (Password: Student@123)`);

    const hashedAdminPassword = await bcrypt.hash('Admin@12345', 10);
    const adminUser = await User.create({
      name: 'System Administrator',
      email: 'admin@eventhub.com',
      password: hashedAdminPassword,
      role: 'admin',
      collegeId: null,
      college: 'EventHub HQ',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      interests: ['business'],
      whatsappNumber: '+916385837155',
      whatsappConsent: false,
    });
    console.log(`✅ Seeded admin test user: ${adminUser.email} (Password: Admin@12345)`);

    process.exit();
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
};

seedDB();
