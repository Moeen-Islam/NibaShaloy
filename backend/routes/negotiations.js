const express = require('express');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const Negotiation = require('../models/Negotiation');
const Property = require('../models/Property');
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

const populateNegotiation = (query) =>
  query
    .populate('propertyId', 'title city area address monthlyRent bedrooms bathrooms status')
    .populate('landlordId', 'name email phone')
    .populate('tenantId', 'name email phone');

// GET /api/negotiations - List negotiations for current user (or all for admin)
router.get('/', protect, async (req, res) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : req.user.role === 'landlord'
        ? { landlordId: req.user._id }
        : { tenantId: req.user._id };

    const list = await populateNegotiation(
      Negotiation.find(filter).sort({ createdAt: -1 })
    );
    return res.json(list);
  } catch (error) {
    console.error('Get negotiations error:', error);
    return res.status(500).json({ message: 'Failed to load negotiations' });
  }
});

// POST /api/negotiations - Tenant submits a negotiated rent bid + mandatory valid govt document
router.post('/', protect, requireRole('tenant'), upload.single('document'), async (req, res) => {
  try {
    if (req.user.verificationStatus !== 'verified') {
      return res.status(403).json({
        message: 'Your profile must be verified by an Admin with a valid government document before renting or bidding on a flat.',
      });
    }

    const { propertyId, offeredRent, message } = req.body;

    if (!propertyId || offeredRent === undefined || offeredRent === '') {
      return res.status(400).json({ message: 'Property and negotiated rent bid are required' });
    }

    const parsedOffer = Number(offeredRent);
    if (Number.isNaN(parsedOffer) || parsedOffer <= 0) {
      return res.status(400).json({ message: 'Please enter a valid positive monthly rent bid' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (property.status !== 'available') {
      return res.status(400).json({ message: 'This property is already occupied' });
    }

    const docUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const docName = req.file ? req.file.originalname : null;

    // If tenant already has a pending bid on this property, update it cleanly
    let negotiation = await Negotiation.findOne({
      propertyId: property._id,
      tenantId: req.user._id,
      status: 'pending',
    });

    if (!docUrl && (!negotiation || !negotiation.tenantDocumentUrl)) {
      return res.status(400).json({
        message: 'Please attach your NID or a valid government-verified document.',
      });
    }

    if (negotiation) {
      negotiation.askingRent = property.monthlyRent;
      negotiation.offeredRent = parsedOffer;
      negotiation.message = (message || '').trim();
      if (docUrl) {
        negotiation.tenantDocumentUrl = docUrl;
        negotiation.tenantDocumentName = docName;
      }
      await negotiation.save();
    } else {
      negotiation = await Negotiation.create({
        propertyId: property._id,
        landlordId: property.landlordId,
        tenantId: req.user._id,
        askingRent: property.monthlyRent,
        offeredRent: parsedOffer,
        message: (message || '').trim(),
        tenantDocumentUrl: docUrl,
        tenantDocumentName: docName,
        status: 'pending',
      });
    }

    const populated = await populateNegotiation(Negotiation.findById(negotiation._id));
    return res.status(201).json(populated);
  } catch (error) {
    console.error('Create negotiation error:', error);
    return res.status(500).json({ message: error.message || 'Failed to submit rent bid' });
  }
});

// PATCH /api/negotiations/:id/accept - Flat Owner (or Admin) accepts negotiated bid & optionally attaches doc
router.patch(
  '/:id/accept',
  protect,
  requireRole('landlord', 'admin'),
  upload.single('ownerDocument'),
  async (req, res) => {
    try {
      const negotiation = await Negotiation.findById(req.params.id);
      if (!negotiation) {
        return res.status(404).json({ message: 'Negotiation offer not found' });
      }

      if (
        req.user.role !== 'admin' &&
        negotiation.landlordId.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({ message: 'You can only accept offers on your own flats' });
      }

      if (negotiation.status !== 'pending') {
        return res.status(400).json({ message: `This offer is already ${negotiation.status}` });
      }

      const property = await Property.findById(negotiation.propertyId);
      if (!property) {
        return res.status(404).json({ message: 'Property no longer exists' });
      }

      negotiation.status = 'accepted';
      negotiation.acceptedAt = new Date();
      if (req.file) {
        negotiation.ownerDocumentUrl = `/uploads/${req.file.filename}`;
        negotiation.ownerDocumentName = req.file.originalname;
      }
      await negotiation.save();

      // Lock property to this tenant at the agreed negotiated rent
      property.status = 'occupied';
      property.currentTenantId = negotiation.tenantId;
      property.monthlyRent = negotiation.offeredRent;
      await property.save();

      // Reject any other competing pending bids on this flat
      await Negotiation.updateMany(
        {
          propertyId: property._id,
          _id: { $ne: negotiation._id },
          status: 'pending',
        },
        { $set: { status: 'rejected' } }
      );

      const populated = await populateNegotiation(Negotiation.findById(negotiation._id));
      return res.json(populated);
    } catch (error) {
      console.error('Accept negotiation error:', error);
      return res.status(500).json({ message: 'Failed to accept negotiated offer' });
    }
  }
);

// PATCH /api/negotiations/:id/reject - Flat Owner (or Admin) rejects bid
router.patch('/:id/reject', protect, requireRole('landlord', 'admin'), async (req, res) => {
  try {
    const negotiation = await Negotiation.findById(req.params.id);
    if (!negotiation) {
      return res.status(404).json({ message: 'Negotiation offer not found' });
    }

    if (
      req.user.role !== 'admin' &&
      negotiation.landlordId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'You can only reject offers on your own flats' });
    }

    if (negotiation.status !== 'pending') {
      return res.status(400).json({ message: `This offer is already ${negotiation.status}` });
    }

    negotiation.status = 'rejected';
    await negotiation.save();

    const populated = await populateNegotiation(Negotiation.findById(negotiation._id));
    return res.json(populated);
  } catch (error) {
    console.error('Reject negotiation error:', error);
    return res.status(500).json({ message: 'Failed to reject offer' });
  }
});

// GET /api/negotiations/:id/voucher - Admin generates official PDF Negotiation Voucher
router.get('/:id/voucher', protect, requireRole('admin'), async (req, res) => {
  try {
    const neg = await populateNegotiation(Negotiation.findById(req.params.id));
    if (!neg) {
      return res.status(404).json({ message: 'Negotiation record not found' });
    }

    const voucherCode = `NIB-${neg._id.toString().slice(-6).toUpperCase()}`;
    const doc = new PDFDocument({ size: 'A4', margin: 40 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Nibashaloy-Negotiation-Voucher-${voucherCode}.pdf"`
    );

    doc.pipe(res);

    // Header Banner
    doc.rect(40, 36, 515, 68).fill('#064E3B');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18).text(
      'NIBASHALOY — RENT NEGOTIATION VOUCHER',
      56,
      50
    );
    doc.fillColor('#A7F3D0').font('Helvetica').fontSize(9.5).text(
      `Voucher ID: ${voucherCode}   |   Issued: ${new Date().toLocaleDateString('en-GB')}   |   Status: ${neg.status.toUpperCase()}`,
      56,
      76
    );

    // Property Details Box
    let y = 122;
    doc.roundedRect(40, y, 515, 84, 6).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc.fillColor('#065F46').font('Helvetica-Bold').fontSize(11).text('PROPERTY DETAILS', 54, y + 12);
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10.5).text(
      neg.propertyId?.title || 'Rental Property',
      54,
      y + 30
    );
    doc.fillColor('#475569').font('Helvetica').fontSize(9.5).text(
      `Location: ${neg.propertyId?.address || ''}, ${neg.propertyId?.area || ''}, ${neg.propertyId?.city || ''}`,
      54,
      y + 47
    );
    doc.text(
      `Configuration: ${neg.propertyId?.bedrooms ?? '-'} Bedroom(s)  |  ${neg.propertyId?.bathrooms ?? '-'} Bathroom(s)`,
      54,
      y + 62
    );

    // Rent Negotiation Summary Box
    y = 222;
    doc.roundedRect(40, y, 515, 76, 6).fillAndStroke('#ECFDF5', '#059669');
    doc.fillColor('#065F46').font('Helvetica-Bold').fontSize(11).text(
      'NEGOTIATED RENT AGREEMENT',
      54,
      y + 12
    );

    const diff = Number(neg.askingRent) - Number(neg.offeredRent);
    doc.fillColor('#334155').font('Helvetica').fontSize(10).text(
      `Original Asking Offer:  BDT ${Number(neg.askingRent).toLocaleString()} / month`,
      54,
      y + 32
    );
    doc.fillColor('#047857').font('Helvetica-Bold').fontSize(12).text(
      `Final Agreed Rent:      BDT ${Number(neg.offeredRent).toLocaleString()} / month`,
      54,
      y + 50
    );
    doc.fillColor('#475569').font('Helvetica').fontSize(9.5).text(
      diff >= 0
        ? `Negotiated Reduction: BDT ${diff.toLocaleString()} / month`
        : `Increment: BDT ${Math.abs(diff).toLocaleString()} / month`,
      340,
      y + 52
    );

    // Two-column Party Details (Flat Owner vs Tenant)
    y = 316;
    const colW = 248;

    // Left Box: Flat Owner
    doc.roundedRect(40, y, colW, 132, 6).fillAndStroke('#FFFFFF', '#CBD5E1');
    doc.rect(40, y, colW, 28).fill('#0F172A');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('FLAT OWNER DETAILS', 52, y + 9);
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10).text(
      neg.landlordId?.name || 'N/A',
      52,
      y + 40
    );
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text(
      `Email: ${neg.landlordId?.email || 'N/A'}`,
      52,
      y + 58,
      { width: colW - 24 }
    );
    doc.text(`Contact: ${neg.landlordId?.phone || 'N/A'}`, 52, y + 74, { width: colW - 24 });
    doc.text(
      `Document: ${neg.ownerDocumentName || (neg.ownerDocumentUrl ? 'Attached' : 'None uploaded')}`,
      52,
      y + 92,
      { width: colW - 24 }
    );

    // Right Box: Tenant
    const rx = 40 + colW + 19;
    doc.roundedRect(rx, y, colW, 132, 6).fillAndStroke('#FFFFFF', '#CBD5E1');
    doc.rect(rx, y, colW, 28).fill('#065F46');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('TENANT DETAILS', rx + 12, y + 9);
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10).text(
      neg.tenantId?.name || 'N/A',
      rx + 12,
      y + 40
    );
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text(
      `Email: ${neg.tenantId?.email || 'N/A'}`,
      rx + 12,
      y + 58,
      { width: colW - 24 }
    );
    doc.text(`Contact: ${neg.tenantId?.phone || 'N/A'}`, rx + 12, y + 74, { width: colW - 24 });
    doc.text(
      `Document: ${neg.tenantDocumentName || (neg.tenantDocumentUrl ? 'Attached' : 'None uploaded')}`,
      rx + 12,
      y + 92,
      { width: colW - 24 }
    );

    // Negotiation Note & Timeline
    y = 466;
    doc.roundedRect(40, y, 515, 76, 6).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10).text('NEGOTIATION REMARKS & TIMELINE', 54, y + 12);
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text(
      `Tenant Note: ${neg.message || 'No additional remarks provided.'}`,
      54,
      y + 30,
      { width: 485 }
    );
    doc.text(
      `Bid Submitted: ${new Date(neg.createdAt).toLocaleString('en-GB')}   |   Accepted At: ${
        neg.acceptedAt ? new Date(neg.acceptedAt).toLocaleString('en-GB') : 'Pending'
      }`,
      54,
      y + 54
    );

    // Signature Lines
    y = 650;
    doc.strokeColor('#94A3B8').lineWidth(1);
    doc.moveTo(50, y).lineTo(190, y).stroke();
    doc.moveTo(225, y).lineTo(365, y).stroke();
    doc.moveTo(400, y).lineTo(540, y).stroke();

    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(8.5);
    doc.text('Flat Owner Signature', 50, y + 6, { width: 140, align: 'center' });
    doc.text('Tenant Signature', 225, y + 6, { width: 140, align: 'center' });
    doc.text('Admin Verification', 400, y + 6, { width: 140, align: 'center' });

    doc.fillColor('#94A3B8').font('Helvetica').fontSize(8).text(
      'Generated officially via Nibashaloy Admin Control Panel',
      40,
      760,
      { width: 515, align: 'center' }
    );

    // Optional Page 2: Embed uploaded image documents (PNG/JPG) if available on disk
    const attachableDocs = [
      { label: 'Tenant Verification Document', url: neg.tenantDocumentUrl, name: neg.tenantDocumentName },
      { label: 'Flat Owner Document', url: neg.ownerDocumentUrl, name: neg.ownerDocumentName },
    ].filter((d) => d.url && /\.(png|jpe?g)$/i.test(d.url));

    if (attachableDocs.length > 0) {
      doc.addPage();
      doc.fillColor('#064E3B').font('Helvetica-Bold').fontSize(14).text(
        `Attached Verification Documents — Voucher ${voucherCode}`,
        40,
        40
      );

      let docY = 76;
      for (const item of attachableDocs) {
        const localPath = path.join(__dirname, '..', item.url.replace(/^\/+/, ''));
        if (fs.existsSync(localPath)) {
          doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10.5).text(
            `${item.label}${item.name ? ` (${item.name})` : ''}:`,
            40,
            docY
          );
          try {
            doc.image(localPath, 40, docY + 18, { fit: [515, 290] });
            docY += 325;
          } catch {
            doc.fillColor('#64748B').font('Helvetica').fontSize(9).text(
              'Document image could not be embedded; view directly in Admin Panel.',
              40,
              docY + 18
            );
            docY += 50;
          }
        }
      }
    }

    doc.end();
  } catch (error) {
    console.error('Generate voucher PDF error:', error);
    return res.status(500).json({ message: 'Failed to generate voucher PDF' });
  }
});

module.exports = router;
