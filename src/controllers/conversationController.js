const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const { isParticipant, isAdministrator } = require('../utils/conversation');

function pagination(req) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

async function listConversations(req, res) {
  const { page, limit, skip } = pagination(req);
  const filter = { participants: req.user._id };
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search.trim(), $options: 'i' } },
    ];
  }

  const [conversations, total] = await Promise.all([
    Conversation.find(filter)
      .populate('participants', 'name email profileImageUrl isOnline lastSeenAt')
      .populate('lastMessage')
      .sort({ lastActivityAt: -1 })
      .skip(skip)
      .limit(limit),
    Conversation.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: conversations,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function createPrivateConversation(req, res) {
  const { participantId } = req.body;
  if (!mongoose.isValidObjectId(participantId)) {
    return res.status(400).json({ success: false, message: 'A valid participantId is required' });
  }
  if (participantId === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'Cannot create a private conversation with yourself' });
  }

  const participant = await User.findById(participantId);
  if (!participant || participant.accountStatus !== 'active') {
    return res.status(404).json({ success: false, message: 'Participant not found' });
  }

  const participants = [req.user._id, participant._id].sort((a, b) => a.toString().localeCompare(b.toString()));
  let conversation = await Conversation.findOne({ type: 'private', participants: { $all: participants, $size: 2 } });
  let wasCreated = false;

  if (!conversation) {
    wasCreated = true;
    conversation = await Conversation.create({
      type: 'private',
      participants,
      creator: req.user._id,
      administrators: [req.user._id],
    });
  }

  await conversation.populate('participants', 'name email profileImageUrl isOnline lastSeenAt');
  return res.status(wasCreated ? 201 : 200).json({ success: true, data: conversation });
}

async function createGroupConversation(req, res) {
  const { name, participantIds = [] } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Group name is required' });
  }

  const uniqueIds = [...new Set([req.user._id.toString(), ...participantIds])];
  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    return res.status(400).json({ success: false, message: 'Invalid participant ID' });
  }

  const users = await User.find({ _id: { $in: uniqueIds }, accountStatus: 'active' });
  if (users.length !== uniqueIds.length) {
    return res.status(400).json({ success: false, message: 'One or more participants are invalid or inactive' });
  }

  const conversation = await Conversation.create({
    type: 'group',
    name: name.trim(),
    participants: uniqueIds,
    creator: req.user._id,
    administrators: [req.user._id],
  });

  await conversation.populate('participants', 'name email profileImageUrl isOnline lastSeenAt');
  return res.status(201).json({ success: true, data: conversation });
}

async function getConversation(req, res) {
  const conversation = await Conversation.findById(req.params.id)
    .populate('participants', 'name email profileImageUrl isOnline lastSeenAt')
    .populate('lastMessage');

  if (!conversation) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }
  if (!isParticipant(conversation, req.user._id)) {
    return res.status(403).json({ success: false, message: 'Conversation access denied' });
  }

  return res.status(200).json({ success: true, data: conversation });
}

async function addMembers(req, res) {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
  if (conversation.type !== 'group') return res.status(400).json({ success: false, message: 'Members can only be added to group conversations' });
  if (!isParticipant(conversation, req.user._id) || !isAdministrator(conversation, req.user._id)) {
    return res.status(403).json({ success: false, message: 'Only group administrators can add members' });
  }

  const ids = req.body.participantIds || [];
  if (!ids.length || ids.some((id) => !mongoose.isValidObjectId(id))) {
    return res.status(400).json({ success: false, message: 'Valid participantIds are required' });
  }

  const users = await User.find({ _id: { $in: ids }, accountStatus: 'active' });
  if (users.length !== ids.length) return res.status(400).json({ success: false, message: 'One or more users are invalid or inactive' });

  const existing = new Set(conversation.participants.map((id) => id.toString()));
  for (const id of ids) if (!existing.has(id)) conversation.participants.push(id);
  await conversation.save();

  await conversation.populate('participants', 'name email profileImageUrl isOnline lastSeenAt');
  return res.status(200).json({ success: true, data: conversation });
}

async function removeMember(req, res) {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
  if (conversation.type !== 'group') return res.status(400).json({ success: false, message: 'Members can only be removed from group conversations' });
  if (!isParticipant(conversation, req.user._id) || !isAdministrator(conversation, req.user._id)) {
    return res.status(403).json({ success: false, message: 'Only group administrators can remove members' });
  }

  conversation.participants = conversation.participants.filter((id) => id.toString() !== req.params.userId);
  conversation.administrators = conversation.administrators.filter((id) => id.toString() !== req.params.userId);
  await conversation.save();
  return res.status(200).json({ success: true, data: conversation });
}

async function leaveConversation(req, res) {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
  if (!isParticipant(conversation, req.user._id)) return res.status(403).json({ success: false, message: 'You are not a conversation member' });

  conversation.participants = conversation.participants.filter((id) => id.toString() !== req.user._id.toString());
  conversation.administrators = conversation.administrators.filter((id) => id.toString() !== req.user._id.toString());
  await conversation.save();
  return res.status(200).json({ success: true, message: 'Conversation left successfully' });
}

module.exports = {
  pagination,
  listConversations,
  createPrivateConversation,
  createGroupConversation,
  getConversation,
  addMembers,
  removeMember,
  leaveConversation,
};
