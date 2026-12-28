const express = require('express');
const jwt = require('jsonwebtoken');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const DISTRICTS = require('../utils/districts');

const router = express.Router();

const getOptionalUser = async (req) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(decoded.id).select('-passwordHash -encryptedPassword');
  } catch {
    return null;
  }
};

const parseListInput = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch (_) {
      // Fallback to comma-separated string
    }
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

// GET /api/properties - Public search & discovery for available properties
router.get('/', async (req, res) => {
  try {
    const { city, area, search, minRent, maxRent, bedrooms, amenities, sort, limit } = req.query;

    const query = { status: 'available' };

    if (city && DISTRICTS.includes(city)) {
      query.city = city;
    }

    if (area && area.trim()) {
      const areaTerm = area.trim();
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { area: { $regex: areaTerm, $options: 'i' } },
          { address: { $regex: areaTerm, $options: 'i' } },
          { city: { $regex: areaTerm, $options: 'i' } },
        ],
      });
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { title: { $regex: term, $options: 'i' } },
          { area: { $regex: term, $options: 'i' } },
          { city: { $regex: term, $options: 'i' } },
          { address: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
        ],
      });
    }

    if (minRent || maxRent) {
      query.monthlyRent = {};
      if (minRent && !Number.isNaN(Number(minRent))) {
        query.monthlyRent.$gte = Number(minRent);
      }
      if (maxRent && !Number.isNaN(Number(maxRent))) {
        query.monthlyRent.$lte = Number(maxRent);
      }
    }

    if (bedrooms && !Number.isNaN(Number(bedrooms))) {
      const beds = Number(bedrooms);
      if (beds >= 4) {
        query.bedrooms = { $gte: 4 };
      } else if (beds > 0) {
        query.bedrooms = beds;
      }
    }

    if (amenities) {
      const amenityList = parseListInput(amenities);
      if (amenityList.length > 0) {
        query.amenities = { $all: amenityList };
      }
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { monthlyRent: 1, createdAt: -1 };
    if (sort === 'price_desc') sortObj = { monthlyRent: -1, createdAt: -1 };

    const maxLimit = limit && !Number.isNaN(Number(limit)) ? Number(limit) : 100;

    const properties = await Property.find(query)
      .select('-description')
      .populate('landlordId', 'name verificationStatus')
      .sort(sortObj)
      .limit(maxLimit)
      .lean();

    return res.json(properties);
  } catch (error) {
    console.error('Get properties error:', error);
    return res.status(500).json({ message: 'Failed to fetch properties' });
  }
});

// GET /api/properties/my - Landlord's own properties
router.get('/my', protect, requireRole('landlord'), async (req, res) => {
  try {
    const properties = await Property.find({ landlordId: req.user._id })
      .populate('currentTenantId', 'name email phone')
      .sort({ createdAt: -1 });
    return res.json(properties);
  } catch (error) {
    console.error('Get landlord properties error:', error);
    return res.status(500).json({ message: 'Failed to load your properties' });
  }
});

// GET /api/properties/my-rental - Tenant's assigned rental properties
router.get('/my-rental', protect, requireRole('tenant'), async (req, res) => {
  try {
    const properties = await Property.find({ currentTenantId: req.user._id })
      .populate('landlordId', 'name email phone')
      .sort({ updatedAt: -1 });
    return res.json(properties);
  } catch (error) {
    console.error('Get tenant rental error:', error);
    return res.status(500).json({ message: 'Failed to load your rented flat' });
  }
});

// GET /api/properties/:id - Property detail (occupied/rented flats cannot be visited by other tenants)
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('landlordId', 'name email phone verificationStatus')
      .populate('currentTenantId', 'name email phone');

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (property.status === 'occupied') {
      const viewer = await getOptionalUser(req);
      const viewerId = viewer?._id?.toString();
      const ownerId = property.landlordId?._id?.toString();
      const tenantId = property.currentTenantId?._id?.toString();

      const isAllowed =
        viewer &&
        (viewer.role === 'admin' ||
          viewerId === ownerId ||
          (tenantId && viewerId === tenantId));

      if (!isAllowed) {
        return res.status(403).json({
          message: 'This property is already rented/occupied and is no longer open for visits.',
          status: 'occupied',
        });
      }
    }

    return res.json(property);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Property not found' });
    }
    console.error('Get property detail error:', error);
    return res.status(500).json({ message: 'Failed to fetch property details' });
  }
});

// POST /api/properties - Create property (Verified Landlord or Admin)
router.post('/', protect, requireRole('landlord', 'admin'), upload.array('images', 8), async (req, res) => {
  try {
    if (req.user.role === 'landlord' && req.user.verificationStatus !== 'verified') {
      return res.status(403).json({
        message: 'Your profile must be verified by an Admin with a valid government document before posting a flat.',
      });
    }

    const {
      title,
      description,
      city,
      area,
      address,
      monthlyRent,
      bedrooms,
      bathrooms,
      amenities,
      imageUrls,
      landlordId,
    } = req.body;

    if (!title || !description || !city || !area || !address || !monthlyRent || !bedrooms || !bathrooms) {
      return res.status(400).json({ message: 'Please provide all required property details' });
    }

    const uploadedPaths = (req.files || []).map((file) => `/uploads/${file.filename}`);
    const extraUrls = parseListInput(imageUrls);
    const images = [...uploadedPaths, ...extraUrls];

    const ownerId = req.user.role === 'admin' && landlordId ? landlordId : req.user._id;

    const property = await Property.create({
      landlordId: ownerId,
      title: title.trim(),
      description: description.trim(),
      city,
      area: area.trim(),
      address: address.trim(),
      monthlyRent: Number(monthlyRent),
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      amenities: parseListInput(amenities),
      images,
      status: 'available',
      currentTenantId: null,
    });

    return res.status(201).json(property);
  } catch (error) {
    console.error('Create property error:', error);
    return res.status(500).json({ message: error.message || 'Failed to create property' });
  }
});

// PUT /api/properties/:id - Update property (Landlord or Admin)
router.put('/:id', protect, requireRole('landlord', 'admin'), upload.array('images', 8), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (req.user.role !== 'admin' && property.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own properties' });
    }

    const {
      title,
      description,
      city,
      area,
      address,
      monthlyRent,
      bedrooms,
      bathrooms,
      amenities,
      status,
      existingImages,
      imageUrls,
    } = req.body;

    if (title !== undefined) property.title = title.trim();
    if (description !== undefined) property.description = description.trim();
    if (city !== undefined) property.city = city;
    if (area !== undefined) property.area = area.trim();
    if (address !== undefined) property.address = address.trim();
    if (monthlyRent !== undefined) property.monthlyRent = Number(monthlyRent);
    if (bedrooms !== undefined) property.bedrooms = Number(bedrooms);
    if (bathrooms !== undefined) property.bathrooms = Number(bathrooms);
    if (amenities !== undefined) property.amenities = parseListInput(amenities);
    if (status && ['available', 'occupied'].includes(status)) {
      property.status = status;
      if (status === 'available') {
        property.currentTenantId = null;
      }
    }

    const uploadedPaths = (req.files || []).map((file) => `/uploads/${file.filename}`);
    const keptImages = existingImages !== undefined ? parseListInput(existingImages) : property.images;
    const extraUrls = parseListInput(imageUrls);

    if (existingImages !== undefined || uploadedPaths.length > 0 || extraUrls.length > 0) {
      property.images = [...keptImages, ...uploadedPaths, ...extraUrls];
    }

    await property.save();
    const updated = await Property.findById(property._id).populate('currentTenantId', 'name email phone');
    return res.json(updated);
  } catch (error) {
    console.error('Update property error:', error);
    return res.status(500).json({ message: 'Failed to update property' });
  }
});

// PATCH /api/properties/:id/toggle-status - One-click available <-> occupied toggle
router.patch('/:id/toggle-status', protect, requireRole('landlord', 'admin'), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (req.user.role !== 'admin' && property.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own properties' });
    }

    property.status = property.status === 'available' ? 'occupied' : 'available';
    if (property.status === 'available') {
      property.currentTenantId = null;
    }

    await property.save();
    const updated = await Property.findById(property._id).populate('currentTenantId', 'name email phone');
    return res.json(updated);
  } catch (error) {
    console.error('Toggle status error:', error);
    return res.status(500).json({ message: 'Failed to toggle property status' });
  }
});

// PATCH /api/properties/:id/assign-tenant - Assign registered tenant by email
router.patch('/:id/assign-tenant', protect, requireRole('landlord', 'admin'), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (req.user.role !== 'admin' && property.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only assign tenants to your own properties' });
    }

    const { tenantEmail } = req.body;

    // Allow unassigning tenant if empty/null passed
    if (!tenantEmail || !tenantEmail.trim()) {
      property.currentTenantId = null;
      property.status = 'available';
      await property.save();
      return res.json(property);
    }

    const tenant = await User.findOne({
      email: tenantEmail.trim().toLowerCase(),
      role: 'tenant',
    });

    if (!tenant) {
      return res.status(404).json({
        message: 'No registered tenant account found with that email address',
      });
    }

    if (tenant.verificationStatus !== 'verified') {
      return res.status(400).json({
        message: 'This tenant profile is not verified by Admin yet.',
      });
    }

    property.currentTenantId = tenant._id;
    property.status = 'occupied';
    await property.save();

    const updated = await Property.findById(property._id).populate('currentTenantId', 'name email phone');
    return res.json(updated);
  } catch (error) {
    console.error('Assign tenant error:', error);
    return res.status(500).json({ message: 'Failed to assign tenant' });
  }
});

// DELETE /api/properties/:id - Delete property (Landlord or Admin)
router.delete('/:id', protect, requireRole('landlord', 'admin'), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (req.user.role !== 'admin' && property.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own properties' });
    }

    await property.deleteOne();
    return res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error('Delete property error:', error);
    return res.status(500).json({ message: 'Failed to delete property' });
  }
});

module.exports = router;
