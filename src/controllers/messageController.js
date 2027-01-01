const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const MessageReceipt = require('../models/MessageReceipt');
const { isParticipant } = require('../utils/conversation');

function getPagination(req) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

async function findAuthorizedConversation(conversationId, userId) {
  if (!mongoose.isValidObjectId(conversationId)) return null;
  const conversation = await Conversation.findById(conversationId);
  if (!conversation || !isParticipant(conversation, userId)) return null;
  return conversation;
}

async function sendMessage(req, res) {
  const { conversationId, content, type = 'text' } = req.body;
  if (!mongoose.isValidObjectId(conversationId)) {
    return res.status(400).json({ success: false, message: 'A valid conversationId is required' });
  }
  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, message: 'Message content is required' });
  }

  const conversation = await findAuthorizedConversation(conversationId, req.user._id);
  if (!conversation) {
    return res.status(403).json({ success: false, message: 'Conversation access denied' });
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    content: content.trim(),
    type,
  });

  const recipientIds = conversation.participants.filter((id) => id.toString() !== req.user._id.toString());
  await MessageReceipt.insertMany(
    recipientIds.map((userId) => ({
      message: message._id,
      conversation: conversation._id,
      user: userId,
      status: 'sent',
    })),
    { ordered: false }
  ).catch(() => null);

  conversation.lastMessage = message._id;
  conversation.lastActivityAt = new Date();
  await conversation.save();

  await message.populate('sender', 'name email profileImageUrl');
  return res.status(201).json({ success: true, data: message });
}

async function getMessages(req, res) {
  const conversation = await findAuthorizedConversation(req.params.id, req.user._id);
  if (!conversation) {
    return res.status(403).json({ success: false, message: 'Conversation not found or access denied' });
  }

  const { page, limit, skip } = getPagination(req);
  const filter = { conversation: conversation._id, isDeleted: false };
  const [messages, total] = await Promise.all([
    Message.find(filter)
      .populate('sender', 'name email profileImageUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Message.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: messages.reverse(),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function deleteMessage(req, res) {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ success: false, message: 'Message not found' });
  if (message.sender.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'You can only delete your own messages' });
  }

  message.isDeleted = true;
  await message.save();
  return res.status(200).json({ success: true, message: 'Message deleted successfully' });
}

async function markMessageRead(req, res) {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ success: false, message: 'Message not found' });

  const conversation = await findAuthorizedConversation(message.conversation, req.user._id);
  if (!conversation) return res.status(403).json({ success: false, message: 'Conversation access denied' });

  const receipt = await MessageReceipt.findOneAndUpdate(
    { message: message._id, user: req.user._id },
    { status: 'read', statusUpdatedAt: new Date() },
    { new: true, upsert: false }
  );

  if (!receipt) {
    return res.status(400).json({ success: false, message: 'This user does not have a receipt for this message' });
  }

  return res.status(200).json({ success: true, data: receipt });
}

async function getUnreadCount(req, res) {
  const conversation = await findAuthorizedConversation(req.params.id, req.user._id);
  if (!conversation) {
    return res.status(403).json({ success: false, message: 'Conversation not found or access denied' });
  }

  const unreadCount = await MessageReceipt.countDocuments({
    conversation: conversation._id,
    user: req.user._id,
    status: { $ne: 'read' },
  });

  return res.status(200).json({ success: true, data: { unreadCount } });
}

async function getTotalUnreadCount(req, res) {
  const unreadCount = await MessageReceipt.countDocuments({
    user: req.user._id,
    status: { $ne: 'read' },
  });

  return res.status(200).json({ success: true, data: { unreadCount } });
}

async function searchMessages(req, res) {
  const search = (req.query.q || '').trim();
  if (!search) return res.status(400).json({ success: false, message: 'Search query q is required' });

  const conversations = await Conversation.find({ participants: req.user._id }).select('_id');
  const conversationIds = conversations.map((conversation) => conversation._id);
  const { page, limit, skip } = getPagination(req);
  const filter = {
    conversation: { $in: conversationIds },
    isDeleted: false,
    content: { $regex: search, $options: 'i' },
  };

  const [messages, total] = await Promise.all([
    Message.find(filter).populate('sender', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Message.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: messages,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

module.exports = {
  sendMessage,
  getMessages,
  deleteMessage,
  markMessageRead,
  getUnreadCount,
  getTotalUnreadCount,
  searchMessages,
  findAuthorizedConversation,
};
