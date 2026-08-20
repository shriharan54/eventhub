const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const College = require('../models/College');
const { protect } = require('../middleware/auth');
const { rateLimiter, isStrongPassword } = require('../middleware/security');
const { writeAuditLog } = require('../services/auditLogger');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// Helper to construct mail transporter (Gmail or custom SMTP)
const createMailTransporter = () => {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// SIGNUP endpoint
router.post('/signup', async (req, res) => {
  try {
    const { 
      name, 
      email, 
      password, 
      collegeId,
      college, 
      city, 
      state, 
      country, 
      interests, 
      whatsappNumber, 
      whatsappConsent 
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    // Password strength check
    if (!isStrongPassword(password)) {
      return res.status(400).json({ 
        message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.' 
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      await writeAuditLog({
        action: 'SIGNUP_FAILURE',
        details: `Failed signup attempt for registered email: ${email}`,
        req,
      });
      return res.status(400).json({ message: 'Email already registered' });
    }

    let finalCollegeName = college || '';
    let finalCity = city || '';
    let finalState = state || '';
    let finalCountry = country || 'India';
    let validCollegeId = null;

    if (collegeId) {
      const collegeObj = await College.findById(collegeId);
      if (collegeObj) {
        validCollegeId = collegeObj._id;
        finalCollegeName = collegeObj.name;
        finalCity = city || collegeObj.city;
        finalState = state || collegeObj.state;
        finalCountry = country || collegeObj.country;
      }
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashed,
      collegeId: validCollegeId,
      college: finalCollegeName,
      city: finalCity,
      state: finalState,
      country: finalCountry,
      interests: interests || [],
      whatsappNumber: whatsappNumber || '',
      whatsappConsent: !!whatsappConsent,
      whatsappConsentDate: whatsappConsent ? new Date() : null,
      role: 'user',
    });

    await writeAuditLog({
      userId: user._id,
      action: 'SIGNUP_SUCCESS',
      details: `User registered successfully with email: ${email} (College: ${finalCollegeName})`,
      req,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      collegeId: user.collegeId,
      college: user.college,
      city: user.city,
      state: user.state,
      country: user.country,
      interests: user.interests,
      whatsappNumber: user.whatsappNumber,
      whatsappConsent: user.whatsappConsent,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// LOGIN endpoint (with Rate Limiting)
router.post(
  '/login',
  rateLimiter({ 
    windowMs: 15 * 60 * 1000, 
    max: 10, 
    message: 'Too many login attempts. Please try again after 15 minutes.' 
  }),
  async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const user = await User.findOne({ email });
      if (!user) {
        await writeAuditLog({
          action: 'LOGIN_FAILURE',
          details: `Invalid login attempt: email ${email} not found`,
          req,
        });
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        await writeAuditLog({
          userId: user._id,
          action: 'LOGIN_FAILURE',
          details: `Invalid login attempt: incorrect password for email ${email}`,
          req,
        });
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      await writeAuditLog({
        userId: user._id,
        action: 'LOGIN_SUCCESS',
        details: `User logged in successfully: ${email}`,
        req,
      });

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        collegeId: user.collegeId,
        college: user.college,
        city: user.city,
        state: user.state,
        country: user.country,
        interests: user.interests,
        whatsappNumber: user.whatsappNumber,
        whatsappConsent: user.whatsappConsent,
        role: user.role,
        token: generateToken(user._id),
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// FORGOT PASSWORD endpoint
router.post(
  '/forgot-password',
  rateLimiter({ 
    windowMs: 15 * 60 * 1000, 
    max: 5, 
    message: 'Too many password reset requests. Please try again later.' 
  }),
  async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: 'Email address is required' });
      }

      const user = await User.findOne({ email });
      const genericResponse = { 
        message: 'If that email address is in our system, we have sent a password reset link to it.' 
      };

      if (!user) {
        await writeAuditLog({
          action: 'PASSWORD_RESET_ATTEMPT',
          details: `Password reset requested for non-existing email: ${email}`,
          req,
        });
        return res.json(genericResponse);
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
      await user.save();

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      const resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;
      const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'no-reply@eventhub.com';

      const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
      const hasEmailConfig = process.env.EMAIL_USER && process.env.EMAIL_PASS;

      if (hasEmailConfig) {
        try {
          const transporter = createMailTransporter();
          await transporter.sendMail({
            from: fromEmail,
            to: user.email,
            subject: 'EventHub Password Recovery Request',
            text: `Hi ${user.name},\n\nYou requested a password reset. Click the link below to set a new password:\n\n${resetUrl}\n\nThis link is valid for 30 minutes.\n\nIf you did not request this, please ignore this email.`,
          });
          console.log(`[auth] Password reset email sent successfully to ${user.email}`);
        } catch (emailErr) {
          console.error(`[auth] Password reset email failed: ${emailErr.message}`);
        }
      } else {
        console.warn(`[auth] EMAIL_USER or EMAIL_PASS not configured. Skipping SMTP dispatch.`);
      }

      // Always print reset URL to console in development mode
      if (isDev) {
        console.log(`\n======================================================`);
        console.log(`[auth DEV MODE] Password Reset Link for ${user.email}:`);
        console.log(resetUrl);
        console.log(`======================================================\n`);
      }

      await writeAuditLog({
        userId: user._id,
        action: 'PASSWORD_RESET_REQUESTED',
        details: `Password reset token generated for: ${email}`,
        req,
      });

      res.json(genericResponse);
    } catch (err) {
      console.error('[auth] Password reset handler error:', err.message);
      res.status(500).json({ message: err.message });
    }
  }
);

// RESET PASSWORD endpoint
router.post(
  '/reset-password',
  rateLimiter({ 
    windowMs: 15 * 60 * 1000, 
    max: 5, 
    message: 'Too many password resets. Please try again later.' 
  }),
  async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) {
        return res.status(400).json({ message: 'Token and new password are required' });
      }

      if (!isStrongPassword(newPassword)) {
        return res.status(400).json({ 
          message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.' 
        });
      }

      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: Date.now() },
      });

      if (!user) {
        return res.status(400).json({ message: 'Invalid or expired password reset token.' });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();

      await writeAuditLog({
        userId: user._id,
        action: 'PASSWORD_RESET_SUCCESS',
        details: `Password reset successfully for user: ${user.email}`,
        req,
      });

      res.json({ message: 'Password has been reset successfully. You may now log in.' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// GET /me route (protected)
router.get('/me', protect, async (req, res) => {
  const user = await User.findById(req.userId).populate('collegeId').select('-password');
  res.json(user);
});

// UPDATE Profile endpoint
router.put('/profile', protect, async (req, res) => {
  try {
    const { 
      name, 
      collegeId,
      college, 
      city, 
      state, 
      country, 
      interests, 
      whatsappNumber, 
      whatsappConsent 
    } = req.body;

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (whatsappConsent && !user.whatsappConsent) {
      user.whatsappConsentDate = new Date();
    }

    if (collegeId) {
      const collegeObj = await College.findById(collegeId);
      if (collegeObj) {
        user.collegeId = collegeObj._id;
        user.college = collegeObj.name;
        if (!city) user.city = collegeObj.city;
        if (!state) user.state = collegeObj.state;
      }
    } else if (college) {
      user.college = college;
    }

    user.name = name || user.name;
    user.city = city !== undefined ? city : user.city;
    user.state = state !== undefined ? state : user.state;
    user.country = country !== undefined ? country : user.country;
    user.interests = interests !== undefined ? interests : user.interests;
    user.whatsappNumber = whatsappNumber !== undefined ? whatsappNumber : user.whatsappNumber;
    user.whatsappConsent = whatsappConsent !== undefined ? !!whatsappConsent : user.whatsappConsent;

    await user.save();

    await writeAuditLog({
      userId: user._id,
      action: 'PROFILE_UPDATE',
      details: `Profile updated successfully`,
      req,
    });

    const updatedUser = await User.findById(req.userId).populate('collegeId').select('-password');
    res.json(updatedUser);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
