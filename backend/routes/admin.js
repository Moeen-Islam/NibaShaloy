const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Property = require('../models/Property');
const Invoice = require('../models/Invoice');
const Negotiation = require('../models/Negotiation');
const { protect, requireRole } = require('../middleware/auth');
const { encryptPassword } = require('../utils/passwordCrypto');
const { validateStrongPassword } = require('../utils/passwordPolicy');
const { validatePhoneNumber } = require('../utils/phonePolicy');

const router = express.Router();

// All routes in this file are strictly restricted to authenticated Admins only
router.use(protect, requireRole('admin'));

// GET /api/admin/overview - Platform-wide summary stats
router.get('/overview', async (req, res) => {
  try {
    const [properties, users, invoices, negotiations] = await Promise.all([
      Property.find({}, 'status monthlyRent').lean(),
      User.find({}, 'role verificationStatus isVerified').lean(),
      Invoice.find({}, 'status totalAmount').lean(),
      Negotiation.find({}, 'status').lean(),
    ]);

    const totalProperties = properties.length;
    const occupiedProperties = properties.filter((p) => p.status === 'occupied').length;
    const availableProperties = totalProperties - occupiedProperties;

    const totalOwners = users.filter((u) => u.role === 'landlord').length;
    const totalRenters = users.filter((u) => u.role === 'tenant').length;
    const totalAdmins = users.filter((u) => u.role === 'admin').length;
    const pendingVerifications = users.filter(
      (u) => u.role !== 'admin' && u.verificationStatus === 'pending'
    ).length;

    const pendingBDT = invoices
      .filter((i) => i.status === 'unpaid' || i.status === 'overdue')
      .reduce((sum, i) => sum + i.totalAmount, 0);
    const paidBDT = invoices
      .filter((i) => i.status === 'paid')
      .reduce((sum, i) => sum + i.totalAmount, 0);

    return res.json({
      totalProperties,
      occupiedProperties,
      availableProperties,
      totalOwners,
      totalRenters,
      totalAdmins,
      pendingVerifications,
      totalInvoices: invoices.length,
      pendingBDT,
      paidBDT,
      totalNegotiations: negotiations.length,
      acceptedNegotiations: negotiations.filter((n) => n.status === 'accepted').length,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return res.status(500).json({ message: 'Failed to load admin overview' });
  }
});

// GET /api/admin/users - Admin-only user database (NO passwords exposed)
router.get('/users', async (req, res) => {
  try {
    const [users, properties] = await Promise.all([
      User.find({})
        .select('-passwordHash -encryptedPassword')
        .sort({ createdAt: -1 })
        .lean(),
      Property.find({}, 'title city area landlordId currentTenantId status monthlyRent').lean(),
    ]);

    const propertyCountByOwner = new Map();
    const rentalByTenant = new Map();

    for (const prop of properties) {
      if (prop.landlordId) {
        const oid = prop.landlordId.toString();
        propertyCountByOwner.set(oid, (propertyCountByOwner.get(oid) || 0) + 1);
      }
      if (prop.currentTenantId) {
        const tid = prop.currentTenantId.toString();
        if (!rentalByTenant.has(tid)) {
          rentalByTenant.set(tid, []);
        }
        rentalByTenant.get(tid).push({
          _id: prop._id,
          title: prop.title,
          city: prop.city,
          area: prop.area,
          monthlyRent: prop.monthlyRent,
        });
      }
    }

    const formatForAdmin = (u) => {
      const uid = u._id.toString();
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isVerified: u.isVerified,
        verificationStatus: u.verificationStatus || (u.isVerified ? 'verified' : 'unverified'),
        govtDocType: u.govtDocType || '',
        govtDocUrl: u.govtDocUrl || null,
        govtDocName: u.govtDocName || null,
        verificationNote: u.verificationNote || '',
        verificationSubmittedAt: u.verificationSubmittedAt || null,
        verifiedAt: u.verifiedAt || null,
        createdAt: u.createdAt,
        propertiesCount: propertyCountByOwner.get(uid) || 0,
        activeRentals: rentalByTenant.get(uid) || [],
      };
    };

    const owners = users.filter((u) => u.role === 'landlord').map(formatForAdmin);
    const renters = users.filter((u) => u.role === 'tenant').map(formatForAdmin);
    const admins = users.filter((u) => u.role === 'admin').map(formatForAdmin);

    return res.json({ owners, renters, admins });
  } catch (error) {
    console.error('Admin get users error:', error);
    return res.status(500).json({ message: 'Failed to load user database' });
  }
});

// GET /api/admin/verifications - Pending and reviewed govt verification requests
router.get('/verifications', async (req, res) => {
  try {
    const users = await User.find({
      role: { $in: ['landlord', 'tenant'] },
      verificationStatus: { $in: ['pending', 'verified', 'rejected'] },
    })
      .select('-passwordHash -encryptedPassword')
      .sort({ verificationSubmittedAt: -1, updatedAt: -1 });

    const pending = users.filter((u) => u.verificationStatus === 'pending');
    const history = users.filter((u) => u.verificationStatus !== 'pending');

    return res.json({ pending, history });
  } catch (error) {
    console.error('Admin get verifications error:', error);
    return res.status(500).json({ message: 'Failed to load verification requests' });
  }
});

// PATCH /api/admin/users/:id/verify - Approve or reject user govt document verification
router.patch('/users/:id/verify', async (req, res) => {
  try {
    const { action, note } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be approve or reject' });
    }

    const user = await User.findById(req.params.id).select('-passwordHash -encryptedPassword');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (action === 'approve') {
      user.verificationStatus = 'verified';
      user.isVerified = true;
      user.verifiedAt = new Date();
      user.verificationNote = '';
    } else {
      user.verificationStatus = 'rejected';
      user.isVerified = false;
      user.verificationNote =
        (note || '').trim() || 'Document unclear or invalid. Please re-upload a valid government document.';
    }

    await user.save();
    return res.json({
      message:
        action === 'approve'
          ? `${user.name} has been verified!`
          : `Verification rejected for ${user.name}.`,
      user,
    });
  } catch (error) {
    console.error('Admin verify user error:', error);
    return res.status(500).json({ message: 'Failed to update verification status' });
  }
});

// POST /api/admin/users - Add a new Admin (or Owner/Renter) from Admin Panel
router.post('/users', async (req, res) => {
  try {
    const { name, email, phone, password, role = 'admin' } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Name, email, contact phone, and password are required' });
    }

    if (!['admin', 'landlord', 'tenant'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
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
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const encryptedPassword = encryptPassword(password);

    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phoneCheck.cleaned,
      role,
      passwordHash,
      encryptedPassword,
      isVerified: true,
      verificationStatus: 'verified',
      verifiedAt: new Date(),
    });

    return res.status(201).json({
      _id: created._id,
      name: created.name,
      email: created.email,
      phone: created.phone,
      role: created.role,
      isVerified: created.isVerified,
      verificationStatus: created.verificationStatus,
      createdAt: created.createdAt,
    });
  } catch (error) {
    console.error('Admin create user error:', error);
    return res.status(500).json({ message: 'Failed to create user' });
  }
});

// PATCH /api/admin/users/:id/password - Admin reset user password (write-only, never displayed)
router.patch('/users/:id/password', async (req, res) => {
  try {
    const { password } = req.body;
    const passCheck = validateStrongPassword(password);
    if (!passCheck.valid) {
      return res.status(400).json({ message: passCheck.message });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);
    user.encryptedPassword = encryptPassword(password);
    await user.save();

    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Admin reset password error:', error);
    return res.status(500).json({ message: 'Failed to update password' });
  }
});

// DELETE /api/admin/users/:id - Delete a user account
router.delete('/users/:id', async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own active admin account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'tenant') {
      await Property.updateMany(
        { currentTenantId: user._id },
        { $set: { currentTenantId: null, status: 'available' } }
      );
    } else if (user.role === 'landlord') {
      await Property.deleteMany({ landlordId: user._id });
    }

    await user.deleteOne();
    return res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    return res.status(500).json({ message: 'Failed to delete user' });
  }
});

// GET /api/admin/properties - All properties (both available and occupied)
router.get('/properties', async (req, res) => {
  try {
    const properties = await Property.find({})
      .populate('landlordId', 'name email phone')
      .populate('currentTenantId', 'name email phone')
      .sort({ createdAt: -1 });
    return res.json(properties);
  } catch (error) {
    console.error('Admin get properties error:', error);
    return res.status(500).json({ message: 'Failed to fetch all properties' });
  }
});

// GET /api/admin/invoices - All invoices across the platform
router.get('/invoices', async (req, res) => {
  try {
    const invoices = await Invoice.find({})
      .populate('propertyId', 'title city area address monthlyRent')
      .populate('landlordId', 'name email phone')
      .populate('tenantId', 'name email phone')
      .sort({ createdAt: -1 });
    return res.json(invoices);
  } catch (error) {
    console.error('Admin get invoices error:', error);
    return res.status(500).json({ message: 'Failed to fetch all invoices' });
  }
});

module.exports = router;
