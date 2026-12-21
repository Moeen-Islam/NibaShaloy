const express = require('express');
const Message = require('../models/Message');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/messages/threads - Get all conversation threads for the current user
router.get('/threads', protect, async (req, res) => {
  try {
    const userId = req.user._id.toString();

    const messages = await Message.find({
      $or: [{ senderId: req.user._id }, { receiverId: req.user._id }],
    })
      .populate('propertyId', 'title city area monthlyRent images status')
      .populate('senderId', 'name email role phone')
      .populate('receiverId', 'name email role phone')
      .sort({ createdAt: -1 });

    const threadMap = new Map();

    for (const msg of messages) {
      if (!msg.propertyId || !msg.senderId || !msg.receiverId) continue;

      const isSender = msg.senderId._id.toString() === userId;
      const otherUser = isSender ? msg.receiverId : msg.senderId;
      const threadKey = `${msg.propertyId._id.toString()}_${otherUser._id.toString()}`;

      if (!threadMap.has(threadKey)) {
        threadMap.set(threadKey, {
          threadKey,
          property: msg.propertyId,
          otherUser,
          lastMessage: {
            text: msg.text,
            createdAt: msg.createdAt,
            senderId: msg.senderId._id,
          },
        });
      }
    }

    return res.json(Array.from(threadMap.values()));
  } catch (error) {
    console.error('Get message threads error:', error);
    return res.status(500).json({ message: 'Failed to load chat threads' });
  }
});

// GET /api/messages/:propertyId/:otherUserId - Get 1-on-1 messages for a property
router.get('/:propertyId/:otherUserId', protect, async (req, res) => {
  try {
    const { propertyId, otherUserId } = req.params;
    const currentUserId = req.user._id;

    const messages = await Message.find({
      propertyId,
      $or: [
        { senderId: currentUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUserId },
      ],
    })
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role')
      .sort({ createdAt: 1 });

    return res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    return res.status(500).json({ message: 'Failed to load messages' });
  }
});

// POST /api/messages - Send a 1-on-1 message tied to a property
router.post('/', protect, async (req, res) => {
  try {
    const { propertyId, receiverId, text } = req.body;

    if (!propertyId || !receiverId || !text || !text.trim()) {
      return res.status(400).json({ message: 'Property, receiver, and message text are required' });
    }

    if (receiverId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot send a message to yourself' });
    }

    const [property, receiver] = await Promise.all([
      Property.findById(propertyId),
      User.findById(receiverId),
    ]);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (!receiver) {
      return res.status(404).json({ message: 'Recipient user not found' });
    }

    if (property.status === 'occupied') {
      const uid = req.user._id.toString();
      const isInvolved =
        req.user.role === 'admin' ||
        property.landlordId.toString() === uid ||
        (property.currentTenantId && property.currentTenantId.toString() === uid);
      if (!isInvolved) {
        return res.status(403).json({
          message: 'This property is already rented/occupied and closed for inquiries.',
        });
      }
    }

    const message = await Message.create({
      propertyId,
      senderId: req.user._id,
      receiverId,
      text: text.trim(),
    });

    const populated = await Message.findById(message._id)
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role');

    return res.status(201).json(populated);
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(500).json({ message: 'Failed to send message' });
  }
});

module.exports = router;
