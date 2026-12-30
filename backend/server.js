const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { pipeline } = require('stream/promises');
const connectDB = require('./config/db');
const User = require('./models/User');
const { encryptPassword } = require('./utils/passwordCrypto');
const { uploadDir } = require('./middleware/upload');
const { BUCKET_NAME } = require('./utils/verificationDocuments');

dotenv.config();

const authRoutes = require('./routes/auth');
const propertyRoutes = require('./routes/properties');
const invoiceRoutes = require('./routes/invoices');
const messageRoutes = require('./routes/messages');
const adminRoutes = require('./routes/admin');
const negotiationRoutes = require('./routes/negotiations');

const app = express();

let adminEnsured = false;
const ensureDefaultAdmin = async () => {
  if (adminEnsured) return;
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount === 0) {
      const salt = await bcrypt.genSalt(10);
      const defaultPass = 'password123';
      await User.create({
        name: 'System Admin',
        email: 'admin@nibashaloy.com',
        passwordHash: await bcrypt.hash(defaultPass, salt),
        encryptedPassword: encryptPassword(defaultPass),
        phone: '+880 1700-000000',
        role: 'admin',
        isVerified: true,
        verificationStatus: 'verified',
        verifiedAt: new Date(),
      });
      console.log('Default admin initialized: admin@nibashaloy.com / password123');
    }
    adminEnsured = true;
  } catch (err) {
    console.error('Failed to ensure default admin:', err.message);
  }
};

// Support comma-separated CLIENT_URL origins (e.g., localhost + Vercel deployment URL)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes('*') || allowedOrigins.includes(clean)) {
        return cb(null, true);
      }
      return cb(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static folder for uploaded property images & verification documents
app.use('/uploads', express.static(uploadDir));

// Vercel's filesystem is temporary, so fall back to MongoDB GridFS for verification documents.
app.get('/uploads/:filename', async (req, res, next) => {
  try {
    await connectDB();
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: BUCKET_NAME,
    });
    const [file] = await bucket
      .find({ filename: req.params.filename })
      .sort({ uploadDate: -1 })
      .limit(1)
      .toArray();

    if (!file) {
      return res.status(404).send('Uploaded file not found');
    }

    res.set({
      'Content-Type': file.metadata?.contentType || 'application/octet-stream',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    await pipeline(bucket.openDownloadStream(file._id), res);
  } catch (err) {
    if (res.headersSent) return res.destroy(err);
    next(err);
  }
});

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await connectDB();
    res.json({ status: 'ok', service: 'Nibashaloy API' });
  } catch (err) {
    res.status(503).json({ status: 'error', message: err.message });
  }
});

// Ensure MongoDB connection is ready before any API route runs (crucial on Vercel serverless)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    await ensureDefaultAdmin();
    next();
  } catch (err) {
    console.error('Database connection error:', err.message);
    res.status(503).json({ message: 'Database unavailable. Please try again shortly.' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/negotiations', negotiationRoutes);

// Global Error Handler (handles Multer & unexpected errors)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'File size exceeds 5MB limit' });
  }
  return res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(ensureDefaultAdmin)
    .catch((err) => console.error('Startup DB error:', err.message));
  app.listen(PORT, () => {
    console.log(`Nibashaloy backend server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
