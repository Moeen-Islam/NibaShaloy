const mongoose = require('mongoose');

const utilityItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Utility name is required'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Utility amount is required'],
      min: 0,
    },
    proofUrl: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema({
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
  billingMonth: {
    type: String,
    required: [true, 'Billing month is required'],
    trim: true,
  },
  baseRent: {
    type: Number,
    required: true,
    min: 0,
  },
  utilities: {
    type: [utilityItemSchema],
    default: [],
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  status: {
    type: String,
    enum: ['unpaid', 'paid', 'overdue'],
    default: 'unpaid',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

invoiceSchema.index({ landlordId: 1, createdAt: -1 });
invoiceSchema.index({ tenantId: 1, createdAt: -1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
