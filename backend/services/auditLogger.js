const fs = require('fs');
const path = require('path');
const AuditLog = require('../models/AuditLog');

const logPath = path.join(__dirname, '../logs/audit.log');

// Ensure the logs directory exists
const logDir = path.dirname(logPath);
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

/**
 * Writes an audit entry to the file audit.log and database.
 */
const writeAuditLog = async ({ userId, action, details, req }) => {
  const ipAddress = req ? (req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '') : '';
  const timestamp = new Date();
  const fileLog = `[${timestamp.toISOString()}] [IP: ${ipAddress}] [User: ${userId || 'GUEST'}] [Action: ${action}] - ${details}\n`;

  try {
    // Write to audit log file
    fs.appendFileSync(logPath, fileLog);

    // Save to database
    await AuditLog.create({
      userId: userId || null,
      action,
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('❌ Audit logging failed:', err.message);
  }
};

module.exports = {
  writeAuditLog,
};
