const mongoose = require('mongoose');

const negotiationSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true,
  },
  landlordId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  askingRent: {
    type: Number,
    required: true,
    min: 0,
  },
  offeredRent: {
    type: Number,
    required: [true, 'Offered rent amount is required'],
    min: 0,
  },
  message: {
    type: String,
    trim: true,
    default: '',
  },
  tenantDocumentUrl: {
    type: String,
    default: null,
  },
  tenantDocumentName: {
    type: String,
    default: null,
  },
  ownerDocumentUrl: {
    type: String,
    default: null,
  },
  ownerDocumentName: {
    type: String,
    default: null,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending',
  },
  acceptedAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

negotiationSchema.index({ propertyId: 1, tenantId: 1, status: 1 });
negotiationSchema.index({ landlordId: 1, createdAt: -1 });

module.exports = mongoose.model('Negotiation', negotiationSchema);
