const bcrypt = require('bcryptjs');

// Pre-seeded colleges with unique IDs
const defaultColleges = [
  {
    _id: '665000000000000000000001',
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
    _id: '665000000000000000000002',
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
    _id: '665000000000000000000003',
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
    _id: '665000000000000000000004',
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
    _id: '665000000000000000000005',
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
    _id: '665000000000000000000006',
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
    _id: '665000000000000000000007',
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
    _id: '665000000000000000000008',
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
    _id: '665000000000000000000009',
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
    _id: '665000000000000000000010',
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
    _id: '665000000000000000000011',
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
    _id: '665000000000000000000012',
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

// Pre-seeded events
const defaultEvents = [
  {
    _id: '665100000000000000000001',
    title: 'Kongu National Web Conclave 2026',
    description: 'The premier national web development conclave. Special tracks for AI integration and cloud architectures.',
    organizer: 'Kongu Tech Department',
    category: 'Conference',
    tags: ['web dev', 'AI/ML'],
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString(),
    location: 'Perundurai, Tamil Nadu',
    link: 'https://example.com/kongu-conclave',
    prize: { amount: 50000, currency: 'INR', description: '₹50,000 total cash prizes' },
    audienceType: 'college_specific',
    collegeIds: ['665000000000000000000001'],
    collegeNames: ['Kongu Engineering College'],
    institutionName: 'Kongu Engineering College',
    institutionId: 'KEC01',
    city: 'Perundurai',
    state: 'Tamil Nadu',
    isOnline: false,
    source: 'manual',
    reviewStatus: 'approved',
    status: 'open',
    createdAt: new Date().toISOString(),
  },
  {
    _id: '665100000000000000000002',
    title: 'Alumni Pitch Challenge',
    description: 'Pitch your startup ideas to prominent venture funds and alumni angels with live feedback and mentoring.',
    organizer: 'Kongu Engineering College Alumni Association',
    category: 'Competition',
    tags: ['business', 'product'],
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    eventDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
    location: 'Erode, Tamil Nadu',
    link: 'https://example.com/alumni-pitch',
    prize: { amount: 100000, currency: 'INR', description: 'Seed funding opportunities' },
    audienceType: 'college_specific',
    collegeIds: ['665000000000000000000001'],
    collegeNames: ['Kongu Engineering College'],
    institutionName: 'Kongu Engineering College',
    city: 'Erode',
    state: 'Tamil Nadu',
    isOnline: false,
    source: 'manual',
    reviewStatus: 'approved',
    status: 'open',
    createdAt: new Date().toISOString(),
  },
  {
    _id: '665100000000000000000003',
    title: 'Perundurai Ideation Hack',
    description: 'Solve civic problems in Perundurai area using technology, IoT, and data science.',
    organizer: 'Nandha Tech Club',
    category: 'Hackathon',
    tags: ['AI/ML', 'data science'],
    deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    eventDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
    location: 'Perundurai',
    link: 'https://example.com/perundurai-hack',
    prize: { amount: 25000, currency: 'INR', description: 'Cash prizes plus trophies' },
    audienceType: 'city_specific',
    collegeIds: ['665000000000000000000011'],
    collegeNames: ['Nandha Engineering College'],
    institutionName: 'Nandha Engineering College',
    city: 'Perundurai',
    state: 'Tamil Nadu',
    isOnline: false,
    source: 'manual',
    reviewStatus: 'approved',
    status: 'open',
    createdAt: new Date().toISOString(),
  },
  {
    _id: '665100000000000000000004',
    title: 'Tamil Nadu State Coders League',
    description: 'Statewide competitive coding league for all engineering institutions across Tamil Nadu.',
    organizer: 'PSG Coding Forum',
    category: 'Contest',
    tags: ['web dev', 'AI/ML'],
    deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    eventDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    location: 'Coimbatore, Tamil Nadu',
    link: 'https://example.com/tn-coders',
    prize: { amount: 75000, currency: 'INR', description: 'Cash prizes and certificates' },
    audienceType: 'state_specific',
    collegeIds: ['665000000000000000000003'],
    collegeNames: ['PSG College of Technology'],
    institutionName: 'PSG College of Technology',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    isOnline: false,
    source: 'manual',
    reviewStatus: 'approved',
    status: 'open',
    createdAt: new Date().toISOString(),
  },
  {
    _id: '665100000000000000000005',
    title: 'Global Javascript Jam 2026',
    description: 'Free virtual hackathon. Build open-source libraries, web tools, or components using modern JavaScript.',
    organizer: 'WebDev Global',
    category: 'Hackathon',
    tags: ['web dev'],
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    eventDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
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
    status: 'open',
    createdAt: new Date().toISOString(),
  },
  {
    _id: '665100000000000000000006',
    title: 'IIT Bombay Mega Hackathon',
    description: 'The biggest college hackathon in Western India with tracks in FinTech, EdTech, and HealthTech.',
    organizer: 'IITB TechFest',
    category: 'Hackathon',
    tags: ['AI/ML', 'web dev', 'finance'],
    deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
    eventDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
    location: 'Mumbai, Maharashtra',
    link: 'https://example.com/iitb-hack',
    prize: { amount: 150000, currency: 'INR', description: '₹1.5 Lakh total prize money' },
    audienceType: 'college_specific',
    collegeIds: ['665000000000000000000005'],
    collegeNames: ['Indian Institute of Technology Bombay'],
    institutionName: 'IIT Bombay',
    city: 'Mumbai',
    state: 'Maharashtra',
    isOnline: false,
    source: 'manual',
    reviewStatus: 'approved',
    status: 'open',
    createdAt: new Date().toISOString(),
  },
];

// Pre-seeded users with hashed passwords
const defaultUsers = [
  {
    _id: '665200000000000000000001',
    name: 'Kongu Student',
    email: 'student@kongu.edu',
    // bcrypt hash of 'Student@123'
    password: bcrypt.hashSync('Student@123', 10),
    role: 'user',
    collegeId: '665000000000000000000001',
    college: 'Kongu Engineering College',
    city: 'Perundurai',
    state: 'Tamil Nadu',
    country: 'India',
    interests: ['web dev', 'AI/ML'],
    whatsappNumber: '+916385837155',
    whatsappConsent: true,
    whatsappConsentDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    _id: '665200000000000000000002',
    name: 'System Administrator',
    email: 'admin@eventhub.com',
    // bcrypt hash of 'Admin@12345'
    password: bcrypt.hashSync('Admin@12345', 10),
    role: 'admin',
    collegeId: null,
    college: 'EventHub HQ',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    interests: ['business'],
    whatsappNumber: '+916385837155',
    whatsappConsent: false,
    createdAt: new Date().toISOString(),
  },
];

class InMemoryStore {
  constructor() {
    this.colleges = [...defaultColleges];
    this.events = [...defaultEvents];
    this.users = [...defaultUsers];
    this.bookmarks = [];
    this.syncLogs = [];
    this.auditLogs = [];
  }

  // Colleges
  searchColleges(query = '') {
    const q = query.trim().toLowerCase();
    if (!q) {
      return this.colleges.filter((c) => c.isVerified).slice(0, 15);
    }
    return this.colleges
      .filter((c) => {
        if (!c.isVerified) return false;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.shortName && c.shortName.toLowerCase().includes(q)) ||
          (c.city && c.city.toLowerCase().includes(q)) ||
          (c.state && c.state.toLowerCase().includes(q)) ||
          (c.aliases && c.aliases.some((a) => a.toLowerCase().includes(q)))
        );
      })
      .slice(0, 15);
  }

  findCollegeById(id) {
    return this.colleges.find((c) => String(c._id) === String(id)) || null;
  }

  findCollege(predicate) {
    return this.colleges.find(predicate) || null;
  }

  createCollege(data) {
    const newCollege = {
      _id: '6650' + Math.random().toString(16).substring(2, 10) + '00000000',
      isVerified: false,
      aliases: [],
      createdAt: new Date().toISOString(),
      ...data,
    };
    this.colleges.push(newCollege);
    return newCollege;
  }

  // Events
  filterEvents({ category, source, status, minPrize, scope, userCollege, userCity, userState, search, sort = 'deadline' } = {}) {
    let list = [...this.events];

    if (category && category !== 'All') {
      list = list.filter((e) => e.category === category);
    }
    if (source && source !== 'All') {
      list = list.filter((e) => e.source === source);
    }
    if (status) {
      list = list.filter((e) => e.status === status);
    }
    if (minPrize) {
      const min = Number(minPrize) || 0;
      list = list.filter((e) => (e.prize?.amount || 0) >= min);
    }

    if (scope === 'my_college' && userCollege) {
      const colRegex = new RegExp(userCollege, 'i');
      list = list.filter(
        (e) =>
          (e.collegeNames && e.collegeNames.some((n) => colRegex.test(n))) ||
          colRegex.test(e.institutionName || '') ||
          colRegex.test(e.organizer || '') ||
          colRegex.test(e.description || '')
      );
    } else if (scope === 'my_city' && userCity) {
      const cityRegex = new RegExp(userCity, 'i');
      list = list.filter((e) => cityRegex.test(e.city || '') || cityRegex.test(e.location || ''));
    } else if (scope === 'my_state' && userState) {
      const stateRegex = new RegExp(userState, 'i');
      list = list.filter((e) => stateRegex.test(e.state || ''));
    } else if (scope === 'online') {
      list = list.filter((e) => e.isOnline || /online|virtual/i.test(e.location || ''));
    } else if (scope === 'everyone') {
      list = list.filter((e) => e.audienceType === 'public');
    }

    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (e) =>
          (e.title && e.title.toLowerCase().includes(s)) ||
          (e.description && e.description.toLowerCase().includes(s)) ||
          (e.organizer && e.organizer.toLowerCase().includes(s)) ||
          (e.tags && e.tags.some((t) => t.toLowerCase().includes(s))) ||
          (e.institutionName && e.institutionName.toLowerCase().includes(s)) ||
          (e.city && e.city.toLowerCase().includes(s))
      );
    }

    if (sort === 'prize_desc') {
      list.sort((a, b) => (b.prize?.amount || 0) - (a.prize?.amount || 0));
    } else {
      list.sort((a, b) => new Date(a.deadline || 0) - new Date(b.deadline || 0));
    }

    return list.slice(0, 200);
  }

  findEventById(id) {
    const ev = this.events.find((e) => String(e._id) === String(id));
    if (!ev) return null;
    const populated = { ...ev };
    if (Array.isArray(ev.collegeIds)) {
      populated.collegeIds = ev.collegeIds.map((cid) => this.findCollegeById(cid) || { _id: cid, name: 'College' });
    }
    return populated;
  }

  createEvent(data) {
    const newEvent = {
      _id: '6651' + Math.random().toString(16).substring(2, 10) + '00000000',
      createdAt: new Date().toISOString(),
      source: 'manual',
      reviewStatus: 'approved',
      status: 'open',
      prize: { amount: 0, currency: 'INR', description: '' },
      collegeIds: [],
      collegeNames: [],
      tags: [],
      ...data,
    };
    this.events.push(newEvent);
    return newEvent;
  }

  // Users
  findUserByEmail(email) {
    if (!email) return null;
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  findUserById(id) {
    const user = this.users.find((u) => String(u._id) === String(id));
    if (!user) return null;
    const populated = { ...user };
    if (user.collegeId) {
      populated.collegeId = this.findCollegeById(user.collegeId) || null;
    }
    return populated;
  }

  createUser(data) {
    const newUser = {
      _id: '6652' + Math.random().toString(16).substring(2, 10) + '00000000',
      role: 'user',
      interests: [],
      createdAt: new Date().toISOString(),
      ...data,
    };
    this.users.push(newUser);
    return newUser;
  }

  updateUser(id, updates) {
    const user = this.users.find((u) => String(u._id) === String(id));
    if (!user) return null;
    Object.assign(user, updates);
    return this.findUserById(id);
  }

  // Bookmarks
  getBookmarksByUser(userId) {
    return this.bookmarks
      .filter((b) => String(b.user) === String(userId))
      .map((b) => ({
        ...b,
        event: this.findEventById(b.event),
      }));
  }

  addBookmark(userId, eventId) {
    const existing = this.bookmarks.find(
      (b) => String(b.user) === String(userId) && String(b.event) === String(eventId)
    );
    if (existing) {
      const err = new Error('Already bookmarked');
      err.code = 11000;
      throw err;
    }
    const bookmark = {
      _id: '6653' + Math.random().toString(16).substring(2, 10) + '00000000',
      user: userId,
      event: eventId,
      reminderSent: false,
      createdAt: new Date().toISOString(),
    };
    this.bookmarks.push(bookmark);
    return bookmark;
  }

  removeBookmark(userId, eventId) {
    this.bookmarks = this.bookmarks.filter(
      (b) => !(String(b.user) === String(userId) && String(b.event) === String(eventId))
    );
    return true;
  }
}

const inMemoryStore = new InMemoryStore();

module.exports = inMemoryStore;
