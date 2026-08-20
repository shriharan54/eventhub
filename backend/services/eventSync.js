const crypto = require('crypto');
const Event = require('../models/Event');
const College = require('../models/College');
const SyncLog = require('../models/SyncLog');

const matchCollegesInText = async (text = '') => {
  if (!text) return { collegeIds: [], collegeNames: [], uncertainColleges: [], reviewStatus: 'approved', audienceType: 'public' };

  try {
    const colleges = await College.find({ isVerified: true });
    const lowerText = text.toLowerCase();

    const matchedCollegeIds = [];
    const matchedCollegeNames = [];
    const uncertainColleges = [];

    for (const col of colleges) {
      let matched = false;

      // Check normalized name
      if (col.normalizedName && lowerText.includes(col.normalizedName)) {
        matched = true;
      } 
      // Check aliases with word boundaries
      else if (Array.isArray(col.aliases)) {
        for (const alias of col.aliases) {
          if (!alias || alias.length < 3) continue;
          const regex = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
          if (regex.test(text)) {
            matched = true;
            break;
          }
        }
      }

      if (matched) {
        matchedCollegeIds.push(col._id);
        matchedCollegeNames.push(col.name);
      }
    }

    // Identify potential college names in text for admin review queue if not confidently matched
    const potentialMatches = text.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:College|Institute|University|Tech|Polytechnic))\b/g) || [];
    for (const pm of potentialMatches) {
      const isAlreadyMatched = matchedCollegeNames.some((cn) => cn.toLowerCase().includes(pm.toLowerCase()));
      if (!isAlreadyMatched && pm.length > 5) {
        uncertainColleges.push(pm);
      }
    }

    const reviewStatus = uncertainColleges.length > 0 && matchedCollegeIds.length === 0 ? 'pending_review' : 'approved';
    const audienceType = matchedCollegeIds.length > 0 ? 'college_specific' : 'public';

    return {
      collegeIds: matchedCollegeIds,
      collegeNames: matchedCollegeNames,
      uncertainColleges: [...new Set(uncertainColleges)].slice(0, 5),
      reviewStatus,
      audienceType,
    };
  } catch (err) {
    console.error('College text matching error:', err.message);
    return { collegeIds: [], collegeNames: [], uncertainColleges: [], reviewStatus: 'approved', audienceType: 'public' };
  }
};

const SOURCES = {
  devfolio: {
    listingUrl: process.env.DEVFOLIO_EVENTS_URL || 'https://devfolio.co/hackathons',
    hostPattern: /(^|\.)devfolio\.co$/i,
    category: 'Other',
  },
  unstop: {
    listingUrl: process.env.UNSTOP_EVENTS_URL || 'https://unstop.com/hackathons',
    hostPattern: /(^|\.)unstop\.com$/i,
    category: 'Other',
  },
};

const detectCategory = ({ title = '', description = '', tags = [], link = '', source = '' }) => {
  const fullText = `${title} ${description} ${tags.join(' ')} ${link}`.toLowerCase();

  if (/hack/i.test(fullText) && !/hackerrank/i.test(fullText)) {
    return 'Hackathon';
  }
  if (/webinar|online seminar|virtual seminar|live talk|ask me anything|ama/i.test(fullText)) {
    return 'Webinar';
  }
  if (/workshop|bootcamp|hands-on class|masterclass/i.test(fullText)) {
    return 'Workshop';
  }
  if (/conference|summit|symposium|conclave|meetup/i.test(fullText)) {
    return 'Conference';
  }
  if (/internship|co-op|apprentice/i.test(fullText)) {
    return 'Internship';
  }
  if (/contest|olympiad|quiz|hackerrank|codeforces|codewars/i.test(fullText)) {
    return 'Contest';
  }
  if (/course|tutorial|class|training|curriculum/i.test(fullText)) {
    return 'Course';
  }
  if (/competition|challenge|tournament|championship|code|coding/i.test(fullText)) {
    return 'Competition';
  }
  if (source === 'devfolio') {
    return 'Hackathon';
  }

  return 'Other';
};

const htmlToText = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&quot;/gi, '"')
  .replace(/\s+/g, ' ')
  .trim();

const decode = (value) => value
  .replace(/\\u002F/g, '/')
  .replace(/\\\//g, '/')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&#x27;|&#39;/gi, "'");

const absoluteUrl = (href, baseUrl) => {
  try {
    return new URL(decode(href), baseUrl).toString().split('#')[0];
  } catch {
    return null;
  }
};

const stripTags = (value = '') => htmlToText(value).slice(0, 4000);

const extractMeta = (html, key, attribute = 'property') => {
  const pattern = new RegExp(`<meta[^>]+${attribute}=["']${key.replace(':', '\\:')}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i');
  const reversePattern = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attribute}=["']${key.replace(':', '\\:')}["'][^>]*>`, 'i');
  return decode(html.match(pattern)?.[1] || html.match(reversePattern)?.[1] || '').trim();
};

const extractAllJsonObjects = (html) => {
  const values = [];
  const pattern = /<script[^>]+(?:type=["']application\/(?:ld\+)?json["']|id=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(pattern)) {
    try {
      const parsed = JSON.parse(match[1].trim());
      values.push(...(Array.isArray(parsed) ? parsed : [parsed]));
    } catch {
      // ignore
    }
  }
  return values;
};

const findDatesInObject = (obj, result = { startDate: null, endDate: null, deadline: null }) => {
  if (!obj || typeof obj !== 'object') return result;

  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val && typeof val === 'string') {
      const isDateString = /^\d{4}-\d{2}-\d{2}/.test(val) || !Number.isNaN(Date.parse(val));
      if (isDateString) {
        if (!result.startDate && /^(starts_at|startsAt|startDate|start_time|startTime)$/i.test(key)) {
          result.startDate = parseDate(val);
        } else if (!result.endDate && /^(ends_at|endsAt|endDate|end_time|endTime)$/i.test(key)) {
          result.endDate = parseDate(val);
        } else if (!result.deadline && /^(reg_ends_at|regEndsAt|registrationDeadline|deadline)$/i.test(key)) {
          result.deadline = parseDate(val);
        }
      }
    } else if (val && typeof val === 'object') {
      findDatesInObject(val, result);
    }
  }
  return result;
};

const extractMetaDate = (html, keys) => {
  for (const key of keys) {
    const value = extractMeta(html, key) || extractMeta(html, key, 'name');
    if (value) {
      const parsed = parseDate(value);
      if (parsed) return parsed;
    }
  }
  return null;
};

const extractOriginalDates = (html) => {
  const result = { startDate: null, endDate: null, deadline: null };

  const jsonObjects = extractAllJsonObjects(html);
  for (const json of jsonObjects) {
    findDatesInObject(json, result);
  }

  if (!result.startDate) {
    result.startDate = extractMetaDate(html, ['event:start_time', 'og:start_time', 'start_time', 'startTime', 'startDate']);
  }
  if (!result.endDate) {
    result.endDate = extractMetaDate(html, ['event:end_time', 'og:end_time', 'end_time', 'endTime', 'endDate']);
  }
  if (!result.deadline) {
    result.deadline = extractMetaDate(html, ['event:deadline', 'og:deadline', 'deadline', 'reg_ends_at', 'regEndsAt', 'registration_deadline']);
  }

  const pageText = htmlToText(html);

  if (!result.startDate) {
    const match = pageText.match(/(?:starts|start date|starts on)\s*[:\-]?\s*([^|.\n]{6,40})/i);
    if (match) result.startDate = parseDate(match[1].trim());
  }
  if (!result.endDate) {
    const match = pageText.match(/(?:ends|end date|ends on)\s*[:\-]?\s*([^|.\n]{6,40})/i);
    if (match) result.endDate = parseDate(match[1].trim());
  }
  if (!result.deadline) {
    const match = pageText.match(/(?:deadline|registration ends?|last date|ends?)\s*[:\-]?\s*([^|.\n]{6,40})/i);
    if (match) result.deadline = parseDate(match[1].trim());
  }

  return result;
};

const parseDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  const match = String(value).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})/);
  if (!match) return null;
  const fallback = new Date(`${match[3]}-${match[2]}-${match[1]}T23:59:59`);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

const parsePrize = (text) => {
  const match = text.match(/(?:prize|worth|winning|rewards?)[^₹$€£\d]{0,30}([₹$€£]?\s?[\d,]+(?:\.\d+)?\s?(?:lakh|lakhs|k|million|mn)?)/i);
  if (!match) return { amount: 0, currency: 'INR', description: '' };
  const raw = match[1].replace(/\s+/g, ' ').trim();
  const currency = raw.includes('$') ? 'USD' : raw.includes('€') ? 'EUR' : raw.includes('£') ? 'GBP' : 'INR';
  const numeric = Number(raw.replace(/[^\d.]/g, '').replace(/,/g, '')) || 0;
  const multiplier = /lakh/i.test(raw) ? 100000 : /million|mn/i.test(raw) ? 1000000 : /k/i.test(raw) ? 1000 : 1;
  return { amount: numeric * multiplier, currency, description: raw };
};

const statusFor = (deadline) => {
  if (!deadline) return 'upcoming';
  return deadline.getTime() < Date.now() ? 'closed' : 'open';
};

const hashEvent = (event) => crypto.createHash('sha256').update(JSON.stringify({
  title: event.title,
  description: event.description,
  deadline: event.deadline,
  eventDate: event.eventDate,
  startDate: event.startDate,
  endDate: event.endDate,
  location: event.location,
  link: event.link,
  prize: event.prize,
})).digest('hex');

const collectLinks = (html, sourceConfig, baseUrl) => {
  const links = [];
  for (const match of html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const link = absoluteUrl(match[1], baseUrl);
    if (!link) continue;
    const url = new URL(link);
    if (!sourceConfig.hostPattern.test(url.hostname)) continue;
    if (sourceConfig.source === 'devfolio' && !url.hostname.endsWith('.devfolio.co')) continue;
    if (sourceConfig.source === 'unstop') {
      const allowedPaths = /hackathon|competition|workshop|conference|webinar|contest|course|internship|event|job/i;
      const excludedPaths = /about|contact|login|signup|privacy|terms|faq|dashboard|profile|settings/i;
      if (!allowedPaths.test(url.pathname) || excludedPaths.test(url.pathname)) continue;
    }
    const title = stripTags(match[2]);
    if (!title || title.length < 4 || /home|blog|login|sign up|apply now/i.test(title)) continue;
    links.push({ title, link });
  }
  return [...new Map(links.map((item) => [item.link, item])).values()];
};

const parseRecord = async ({ title, link, html, sourceConfig }) => {
  const dates = extractOriginalDates(html);

  const startDate = dates.startDate;
  const endDate = dates.endDate;
  const deadline = dates.deadline;

  const json = extractAllJsonObjects(html).find(
    (item) => /event|course|contest/i.test(item['@type'] || '')
  ) || {};

  const pageText = htmlToText(html);

  const description = stripTags(
    json.description ||
    extractMeta(html, 'description', 'name') ||
    pageText
  ).slice(0, 1500);

  const organizer =
    typeof json.organizer === 'object'
      ? json.organizer?.name
      : json.organizer;

  const location =
    typeof json.location === 'object'
      ? (
          json.location?.name ||
          json.location?.address?.addressLocality
        )
      : json.location;

  const prize = parsePrize(
    `${json.description || ''} ${pageText}`
  );

  const sourceEventId =
    new URL(link).pathname.replace(/\/$/, '') || link;

  const category = detectCategory({
    title: json.name || title,
    description,
    tags: Array.isArray(json.keywords) ? json.keywords : [],
    link,
    source: sourceConfig.source,
  });

  const fullEventText = `${title} ${description} ${organizer} ${location}`;
  const collegeMatch = await matchCollegesInText(fullEventText);

  const record = {
    title: stripTags(json.name || title).slice(0, 240),

    description:
      description ||
      `${category} listed on ${sourceConfig.source}.`,

    organizer:
      stripTags(
        organizer || sourceConfig.source
      ).slice(0, 160),

    category,

    tags:
      Array.isArray(json.keywords)
        ? json.keywords
        : [],

    deadline,

    eventDate: startDate || deadline || null,

    startDate,

    endDate,

    location:
      stripTags(
        location || 'Online'
      ).slice(0, 160),

    link,

    source: sourceConfig.source,

    sourceEventId,

    sourceUrl: link,

    prize,

    status: statusFor(deadline || endDate || startDate),

    lastSyncedAt: new Date(),

    audienceType: collegeMatch.audienceType,

    collegeIds: collegeMatch.collegeIds,

    collegeNames: collegeMatch.collegeNames,

    uncertainColleges: collegeMatch.uncertainColleges,

    reviewStatus: collegeMatch.reviewStatus,
  };

  record.contentHash = hashEvent(record);

  return record;
};

const fetchHtml = async (url) => {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'EventHub event indexer/1.0 (+public event aggregation)',
      Accept: 'text/html,application/xhtml+xml',
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
};

const syncSource = async (source) => {
  const sourceConfig = { ...SOURCES[source], source };
  const listingHtml = await fetchHtml(sourceConfig.listingUrl);
  const listingLinks = collectLinks(listingHtml, sourceConfig, sourceConfig.listingUrl).slice(0, 60);

  console.log(
    `[event-sync] ${source}: found ${listingLinks.length} event links`
  );

  if (listingLinks.length > 0) {
    console.log(
      `[event-sync] ${source}:`,
      listingLinks.slice(0, 5)
    );
  }
  const records = [];
  for (const item of listingLinks) {
    try {
      const detailHtml = item.link === sourceConfig.listingUrl ? listingHtml : await fetchHtml(item.link);
      const record = await parseRecord({ ...item, html: detailHtml, sourceConfig });
      if (record) records.push(record);
    } catch (error) {
      console.warn(`[event-sync] ${source} skipped ${item.link}: ${error.message}`);
    }
  }
  return records;
};

const upsertRecord = async (record) => {
  const query = record.sourceEventId
    ? { source: record.source, sourceEventId: record.sourceEventId }
    : { sourceUrl: record.sourceUrl };
  const existing = await Event.findOne(query);
  if (existing) {
    Object.assign(existing, record);
    await existing.save();
    return 'updated';
  }
  await Event.create(record);
  return 'created';
};

let isSyncing = false;
let lastSync = null;

const syncEvents = async ({ sources = Object.keys(SOURCES) } = {}) => {
  if (isSyncing) {
    console.log('[event-sync] Synchronization already in progress, skipping duplicate run');
    return { ok: false, message: 'Sync already in progress' };
  }

  isSyncing = true;
  const stats = { startedAt: new Date(), sources: {}, created: 0, updated: 0, skipped: 0, errors: [] };

  try {
    for (const source of sources) {
      try {
        const records = await syncSource(source);
        stats.sources[source] = { fetched: records.length };
        for (const record of records) {
          try {
            const result = await upsertRecord(record);
            stats[result] += 1;
          } catch (error) {
            stats.skipped += 1;
            stats.errors.push(`${source}: ${error.message}`);
          }
        }
      } catch (error) {
        stats.sources[source] = { fetched: 0, error: error.message };
        stats.errors.push(`${source}: ${error.message}`);
      }
    }
    stats.finishedAt = new Date();
    stats.ok = stats.errors.length === 0;

    try {
      const logDoc = await SyncLog.create(stats);
      lastSync = logDoc.toObject();
    } catch (logErr) {
      console.error('[event-sync] Failed to persist SyncLog to MongoDB:', logErr.message);
      lastSync = stats;
    }
  } finally {
    isSyncing = false;
  }

  return lastSync;
};

const getLastSync = async () => {
  if (lastSync) return lastSync;
  try {
    const latest = await SyncLog.findOne().sort({ createdAt: -1 });
    if (latest) {
      lastSync = latest.toObject();
      return lastSync;
    }
  } catch (err) {
    // Return null if database query fails
  }
  return null;
};

const startEventSyncScheduler = () => {
  if (process.env.AUTO_SYNC_ENABLED === 'false') {
    console.log('[event-sync] Automatic event sync disabled');
    return;
  }
  const cron = require('node-cron');
  const schedule = process.env.EVENT_SYNC_CRON || '0 * * * *';
  cron.schedule(schedule, async () => {
    console.log(`[event-sync] Starting scheduled hourly sync (${schedule})`);
    lastSync = await syncEvents();
    console.log(`[event-sync] Finished: ${JSON.stringify(lastSync)}`);
  });
  if (process.env.SYNC_ON_STARTUP === 'true') {
    console.log('[event-sync] Starting startup sync...');
    syncEvents().then((stats) => { lastSync = stats; }).catch((error) => console.error('[event-sync] Startup sync failed:', error.message));
  }
  console.log(`[event-sync] Automatic sync scheduled with cron: ${schedule}`);
};

module.exports = { startEventSyncScheduler, syncEvents, getLastSync };
