const mongoose = require('mongoose');
const DISTRICTS = require('../utils/districts');

const propertySchema = new mongoose.Schema(
  {
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    city: {
      type: String,
      enum: DISTRICTS,
      required: [true, 'District is required'],
    },
    area: {
      type: String,
      required: [true, 'Area/neighborhood is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: 0,
    },
    bedrooms: {
      type: Number,
      required: [true, 'Bedroom count is required'],
      min: 0,
    },
    bathrooms: {
      type: Number,
      required: [true, 'Bathroom count is required'],
      min: 0,
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['available', 'occupied'],
      default: 'available',
    },
    currentTenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

propertySchema.index({ status: 1, city: 1, monthlyRent: 1, createdAt: -1 });
propertySchema.index({ landlordId: 1, createdAt: -1 });
propertySchema.index({ currentTenantId: 1 });

module.exports = mongoose.model('Property', propertySchema);
