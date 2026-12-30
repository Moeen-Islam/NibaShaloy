const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const PasswordResetCode = require('../models/PasswordResetCode');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { encryptPassword } = require('../utils/passwordCrypto');
const { sendPasswordResetEmail } = require('../utils/mailer');
const { validateStrongPassword } = require('../utils/passwordPolicy');
const { validatePhoneNumber } = require('../utils/phonePolicy');
const { persistVerificationDocument } = require('../utils/verificationDocuments');

const router = express.Router();

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const hashResetCode = (code) => {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
};

const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isVerified: user.isVerified,
  verificationStatus: user.verificationStatus || (user.isVerified ? 'verified' : 'unverified'),
  govtDocType: user.govtDocType || '',
  govtDocUrl: user.govtDocUrl || null,
  govtDocName: user.govtDocName || null,
  verificationNote: user.verificationNote || '',
  verificationSubmittedAt: user.verificationSubmittedAt || null,
  verifiedAt: user.verifiedAt || null,
  createdAt: user.createdAt,
});

// POST /api/auth/register (supports optional govt verification document on signup)
router.post('/register', upload.single('document'), async (req, res) => {
  try {
    const { name, email, password, phone, role, govtDocType } = req.body;

    if (!name || !email || !password || !phone || !role) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (!['tenant', 'landlord'].includes(role)) {
      return res.status(400).json({ message: 'Role must be either tenant or landlord' });
    }

    const phoneCheck = validatePhoneNumber(phone);
    if (!phoneCheck.valid) {
      return res.status(400).json({ message: phoneCheck.message });
    }

    const passCheck = validateStrongPassword(password);
    if (!passCheck.valid) {
      return res.status(400).json({ message: passCheck.message });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const encryptedPassword = encryptPassword(password);

    const hasDoc = Boolean(req.file);

    if (hasDoc) {
      await persistVerificationDocument(req.file);
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      encryptedPassword,
      phone: phoneCheck.cleaned,
      role,
      isVerified: false,
      verificationStatus: hasDoc ? 'pending' : 'unverified',
      govtDocType: hasDoc ? (govtDocType || 'National ID (NID)').trim() : '',
      govtDocUrl: hasDoc ? `/uploads/${req.file.filename}` : null,
      govtDocName: hasDoc ? req.file.originalname : null,
      verificationSubmittedAt: hasDoc ? new Date() : null,
    });

    const token = generateToken(user._id);
    return res.status(201).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Server error during registration' });
  }
});

// POST /api/auth/submit-verification - Owner or Tenant uploads valid govt document for Admin approval
router.post('/submit-verification', protect, upload.single('document'), async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts are already verified' });
    }

    if (!req.file) {
      return res.status(400).json({
        message: 'Please attach a valid government-verified document (NID, Passport, or Driving License)',
      });
    }

    const { govtDocType } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await persistVerificationDocument(req.file);

    user.govtDocType = (govtDocType || 'National ID (NID)').trim();
    user.govtDocUrl = `/uploads/${req.file.filename}`;
    user.govtDocName = req.file.originalname;
    user.verificationStatus = 'pending';
    user.isVerified = false;
    user.verificationNote = '';
    user.verificationSubmittedAt = new Date();
    await user.save();

    return res.json({
      message: 'Verification document submitted! An Admin will review and approve your profile shortly.',
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('Submit verification error:', error);
    return res.status(500).json({ message: 'Failed to submit verification document' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);
    return res.json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
});

// POST /api/auth/forgot-password - Send real 6-digit verification code via Gmail SMTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Please enter your registered email address' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address' });
    }

    const code = String(crypto.randomInt(100000, 1000000));

    await PasswordResetCode.deleteMany({ userId: user._id });
    await PasswordResetCode.create({
      userId: user._id,
      email: normalizedEmail,
      codeHash: hashResetCode(code),
      attempts: 0,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      code,
    });

    return res.json({
      message: `A 6-digit verification code has been sent to ${user.email}. Please check your inbox (and spam folder).`,
    });
  } catch (error) {
    console.error('Forgot password error:', error.message);
    return res.status(error.status || 500).json({
      message: error.message || 'Failed to send verification email',
    });
  }
});

// POST /api/auth/reset-password - Verify 6-digit email code and update password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({
        message: 'Email, 6-digit verification code, and new password are required',
      });
    }

    const trimmedCode = String(code).trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      return res.status(400).json({ message: 'Please enter a valid 6-digit verification code' });
    }

    const passCheck = validateStrongPassword(newPassword);
    if (!passCheck.valid) {
      return res.status(400).json({ message: passCheck.message });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: 'Account not found' });
    }

    const record = await PasswordResetCode.findOne({
      userId: user._id,
      email: normalizedEmail,
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      return res.status(400).json({
        message: 'Verification code has expired or was not requested. Please request a new code.',
      });
    }

    if (record.attempts >= 5) {
      await PasswordResetCode.deleteMany({ userId: user._id });
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a new 6-digit code.',
      });
    }

    if (record.codeHash !== hashResetCode(trimmedCode)) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({
        message: `Invalid 6-digit verification code (${5 - record.attempts} attempt(s) remaining)`,
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.encryptedPassword = encryptPassword(newPassword);
    await user.save();

    await PasswordResetCode.deleteMany({ userId: user._id });

    return res.json({
      message: 'Password reset successfully! You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ message: 'Failed to reset password' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  return res.json({ user: formatUserResponse(req.user) });
});

module.exports = router;
