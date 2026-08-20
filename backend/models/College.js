const mongoose = require('mongoose');

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    normalizedName: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    shortName: { type: String, default: '', trim: true, index: true },
    city: { type: String, default: '', trim: true, index: true },
    state: { type: String, default: '', trim: true, index: true },
    country: { type: String, default: 'India', trim: true },
    institutionType: {
      type: String,
      enum: ['Engineering', 'University', 'Arts & Science', 'Medical', 'Management', 'Other'],
      default: 'Engineering',
    },
    website: { type: String, default: '', trim: true },
    aliases: [{ type: String, trim: true, index: true }],
    isVerified: { type: Boolean, default: true, index: true },
    suggestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Compound text index for efficient autocomplete searching across name, shortName, and aliases
collegeSchema.index({
  name: 'text',
  shortName: 'text',
  aliases: 'text',
  city: 'text',
});

module.exports = mongoose.model('College', collegeSchema);
