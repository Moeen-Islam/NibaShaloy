const fs = require('fs');
const { pipeline } = require('stream/promises');
const mongoose = require('mongoose');

const BUCKET_NAME = 'verificationDocuments';

const persistVerificationDocument = async (file) => {
  if (!process.env.VERCEL || !file) return;

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB must be connected before saving verification documents');
  }

  const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
  try {
    await pipeline(
      fs.createReadStream(file.path),
      bucket.openUploadStream(file.filename, {
        metadata: {
          contentType: file.mimetype,
          originalName: file.originalname,
        },
      })
    );
  } finally {
    await fs.promises.unlink(file.path).catch(() => {});
  }
};

module.exports = { BUCKET_NAME, persistVerificationDocument };
