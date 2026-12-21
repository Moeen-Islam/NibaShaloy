const express = require('express');
const Invoice = require('../models/Invoice');
const Property = require('../models/Property');
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// GET /api/invoices - List invoices for logged-in landlord, tenant, or admin
router.get('/', protect, async (req, res) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : req.user.role === 'landlord'
        ? { landlordId: req.user._id }
        : { tenantId: req.user._id };

    const invoices = await Invoice.find(filter)
      .populate('propertyId', 'title city area address monthlyRent')
      .populate('landlordId', 'name email phone')
      .populate('tenantId', 'name email phone')
      .sort({ createdAt: -1 });

    return res.json(invoices);
  } catch (error) {
    console.error('Get invoices error:', error);
    return res.status(500).json({ message: 'Failed to fetch invoices' });
  }
});

// POST /api/invoices - Generate monthly hybrid invoice (Landlord or Admin)
router.post('/', protect, requireRole('landlord', 'admin'), upload.any(), async (req, res) => {
  try {
    const { propertyId, billingMonth, utilities } = req.body;

    if (!propertyId || !billingMonth) {
      return res.status(400).json({ message: 'Property and billing month are required' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (req.user.role !== 'admin' && property.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only create invoices for your own properties' });
    }

    if (!property.currentTenantId) {
      return res.status(400).json({
        message: 'Cannot create an invoice for a property without an assigned tenant',
      });
    }

    let parsedUtilities = [];
    if (utilities) {
      try {
        parsedUtilities = typeof utilities === 'string' ? JSON.parse(utilities) : utilities;
      } catch (_) {
        return res.status(400).json({ message: 'Invalid utilities format' });
      }
    }

    if (!Array.isArray(parsedUtilities)) {
      return res.status(400).json({ message: 'Utilities must be an array' });
    }

    // Build lookup map of uploaded files by fieldname (e.g., proof_0, proof_1)
    const filesByField = {};
    for (const file of req.files || []) {
      filesByField[file.fieldname] = `/uploads/${file.filename}`;
    }

    const cleanUtilities = parsedUtilities
      .filter((u) => u && u.name && u.name.trim() !== '')
      .map((u, idx) => {
        const amount = Number(u.amount) || 0;
        if (amount < 0) {
          throw new Error('Utility amount cannot be negative');
        }
        const proofKey = u.proofField || `proof_${idx}`;
        return {
          name: u.name.trim(),
          amount,
          proofUrl: filesByField[proofKey] || u.proofUrl || null,
        };
      });

    const baseRent = Number(property.monthlyRent);
    const utilitiesTotal = cleanUtilities.reduce((sum, item) => sum + item.amount, 0);
    const totalAmount = baseRent + utilitiesTotal;

    const invoice = await Invoice.create({
      propertyId: property._id,
      landlordId: property.landlordId,
      tenantId: property.currentTenantId,
      billingMonth: billingMonth.trim(),
      baseRent,
      utilities: cleanUtilities,
      totalAmount,
      status: 'unpaid',
    });

    const populated = await Invoice.findById(invoice._id)
      .populate('propertyId', 'title city area address monthlyRent')
      .populate('landlordId', 'name email phone')
      .populate('tenantId', 'name email phone');

    return res.status(201).json(populated);
  } catch (error) {
    console.error('Create invoice error:', error);
    return res.status(500).json({ message: error.message || 'Failed to create invoice' });
  }
});

// PATCH /api/invoices/:id/status - Update invoice status (Landlord or Admin)
router.patch('/:id/status', protect, requireRole('landlord', 'admin'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['unpaid', 'paid', 'overdue'].includes(status)) {
      return res.status(400).json({ message: 'Status must be unpaid, paid, or overdue' });
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (req.user.role !== 'admin' && invoice.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own invoices' });
    }

    invoice.status = status;
    await invoice.save();

    const populated = await Invoice.findById(invoice._id)
      .populate('propertyId', 'title city area address monthlyRent')
      .populate('landlordId', 'name email phone')
      .populate('tenantId', 'name email phone');

    return res.json(populated);
  } catch (error) {
    console.error('Update invoice status error:', error);
    return res.status(500).json({ message: 'Failed to update invoice status' });
  }
});

// DELETE /api/invoices/:id - Delete invoice (Landlord or Admin)
router.delete('/:id', protect, requireRole('landlord', 'admin'), async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (req.user.role !== 'admin' && invoice.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own invoices' });
    }

    await invoice.deleteOne();
    return res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('Delete invoice error:', error);
    return res.status(500).json({ message: 'Failed to delete invoice' });
  }
});

module.exports = router;
