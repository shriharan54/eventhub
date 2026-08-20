const mongoose = require('mongoose');

const prizeSchema = new mongoose.Schema(
  {
    amount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR', trim: true, uppercase: true },
    description: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    organizer: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true }],
    deadline: { type: Date },
    eventDate: { type: Date },
    startDate: { type: Date },
    endDate: { type: Date },
    location: { type: String, default: 'Online', trim: true },
    link: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    
    // Audience & College Association metadata
    audienceType: {
      type: String,
      enum: ['public', 'college_specific', 'city_specific', 'state_specific'],
      default: 'public',
      index: true,
    },
    collegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'College', index: true }],
    collegeNames: [{ type: String, trim: true }],
    institutionName: { type: String, default: '', trim: true },
    institutionId: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    isOnline: { type: Boolean, default: false },

    // Admin Review Flags for Importer Matching
    reviewStatus: {
      type: String,
      enum: ['approved', 'pending_review'],
      default: 'approved',
      index: true,
    },
    uncertainColleges: [{ type: String, trim: true }],

    prize: { type: prizeSchema, default: () => ({}) },
    source: {
      type: String,
      enum: ['manual', 'devfolio', 'unstop'],
      default: 'manual',
      index: true,
    },
    sourceEventId: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    contentHash: { type: String, trim: true },
    lastSyncedAt: { type: Date },
    status: {
      type: String,
      enum: ['upcoming', 'open', 'closed', 'ended'],
      default: 'upcoming',
      index: true,
    },
  },
  { timestamps: true }
);

eventSchema.index(
  { source: 1, sourceEventId: 1 },
  { unique: true, partialFilterExpression: { sourceEventId: { $type: 'string' } } }
);

eventSchema.index({ sourceUrl: 1 }, { sparse: true });
eventSchema.index({ deadline: 1 });
eventSchema.index({ 'prize.amount': -1 });

module.exports = mongoose.model('Event', eventSchema);
