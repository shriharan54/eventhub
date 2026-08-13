const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const Event = require('./models/Event');

const sampleEvents = [
  {
    title: 'AI Innovators Hackathon 2026',
    description: 'Build AI-powered solutions in 24 hours. Open to all students.',
    organizer: 'TechCircle',
    category: 'Hackathon',
    tags: ['AI/ML', 'web dev'],
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    location: 'Online',
    link: 'https://example.com/ai-hackathon',
    prize: { amount: 50000, currency: 'INR', description: '₹50,000 total cash prizes plus internship opportunities' },
  },
  {
    title: 'UI/UX Design Sprint',
    description: 'A weekend design challenge for aspiring product designers.',
    organizer: 'DesignHub',
    category: 'Competition',
    tags: ['design', 'product'],
    deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    location: 'Chennai',
    link: 'https://example.com/design-sprint',
    prize: { amount: 25000, currency: 'INR', description: 'Cash prizes and product design mentorship' },
  },
  {
    title: 'Fintech Case Study Challenge',
    description: 'Solve real-world finance case studies and win prizes.',
    organizer: 'FinLeague',
    category: 'Competition',
    tags: ['finance', 'business'],
    deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    eventDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    location: 'Online',
    link: 'https://example.com/fintech-challenge',
    prize: { amount: 100000, currency: 'INR', description: '₹1,00,000 total prizes for the top teams' },
  },
  {
    title: 'Full-Stack Web Dev Bootcamp',
    description: 'Free 3-day intensive workshop on MERN stack development.',
    organizer: 'CodeCamp',
    category: 'Workshop',
    tags: ['web dev'],
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    eventDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
    location: 'Online',
    link: 'https://example.com/webdev-bootcamp',
    prize: { amount: 0, currency: 'INR', description: 'Certificates and mentor feedback' },
  },
  {
    title: 'Summer Internship - Data Science',
    description: '8-week paid internship program for data science enthusiasts.',
    organizer: 'DataWorks Inc.',
    category: 'Internship',
    tags: ['AI/ML', 'data science'],
    deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    eventDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    location: 'Bangalore',
    link: 'https://example.com/ds-internship',
    prize: { amount: 0, currency: 'INR', description: 'Paid internship opportunity' },
  },
];

const seedDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('MONGO_URI is missing from your .env file.');
      process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    await Event.deleteMany({});
    await Event.insertMany(sampleEvents);
    console.log(`✅ Inserted ${sampleEvents.length} sample events!`);
    process.exit();
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
};

seedDB();
