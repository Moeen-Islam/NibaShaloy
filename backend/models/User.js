const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  encryptedPassword: {
    type: String,
    default: null,
    select: false,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  role: {
    type: String,
    enum: ['tenant', 'landlord', 'admin'],
    required: [true, 'Role is required'],
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  verificationStatus: {
    type: String,
    enum: ['unverified', 'pending', 'verified', 'rejected'],
    default: 'unverified',
  },
  govtDocType: {
    type: String,
    default: '',
    trim: true,
  },
  govtDocUrl: {
    type: String,
    default: null,
  },
  govtDocName: {
    type: String,
    default: null,
  },
  verificationNote: {
    type: String,
    default: '',
    trim: true,
  },
  verificationSubmittedAt: {
    type: Date,
    default: null,
  },
  verifiedAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

userSchema.index({ role: 1, verificationStatus: 1, createdAt: -1 });

module.exports = mongoose.model('User', userSchema);
