const mongoose = require('mongoose');

const syncLogSchema = new mongoose.Schema(
  {
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date },
    ok: { type: Boolean, default: true },
    created: { type: Number, default: 0 },
    updated: { type: Number, default: 0 },
    skipped: { type: Number, default: 0 },
    sources: { type: mongoose.Schema.Types.Mixed, default: {} },
    errors: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('SyncLog', syncLogSchema);
