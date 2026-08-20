const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'organizer', 'admin'], default: 'user', index: true },
    
    // College Reference & Student Profile details
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', index: true },
    college: { type: String, default: '', trim: true }, // cached display name
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    country: { type: String, default: '', trim: true },
    interests: [{ type: String, trim: true }],
    whatsappNumber: { type: String, default: '', trim: true },
    whatsappConsent: { type: Boolean, default: false },
    whatsappConsentDate: { type: Date },

    // Password reset fields
    resetPasswordToken: { type: String, index: true },
    resetPasswordExpire: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
