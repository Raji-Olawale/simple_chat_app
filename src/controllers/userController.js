const User = require('../models/User');

function publicProfile(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    profileImageUrl: user.profileImageUrl,
    isOnline: user.isOnline,
    lastSeenAt: user.lastSeenAt,
  };
}

async function getOwnProfile(req, res) {
  return res.status(200).json({ success: true, data: { user: publicProfile(req.user) } });
}

async function updateOwnProfile(req, res) {
  const allowedFields = ['name', 'profileImageUrl'];
  const updates = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ success: false, message: 'Provide name or profileImageUrl to update' });
  }

  Object.assign(req.user, updates);

  try {
    await req.user.save();
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid profile data',
        errors: Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, value.message])),
      });
    }
    throw error;
  }

  return res.status(200).json({ success: true, data: { user: publicProfile(req.user) } });
}

async function getPublicProfile(req, res) {
  const user = await User.findById(req.params.id);

  if (!user || user.accountStatus !== 'active') {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  return res.status(200).json({ success: true, data: { user: publicProfile(user) } });
}

async function getPresence(req, res) {
  const user = await User.findById(req.params.id).select('name isOnline lastSeenAt accountStatus');

  if (!user || user.accountStatus !== 'active') {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  return res.status(200).json({
    success: true,
    data: {
      userId: user._id,
      name: user.name,
      isOnline: user.isOnline,
      lastSeenAt: user.lastSeenAt,
    },
  });
}

module.exports = {
  publicProfile,
  getOwnProfile,
  updateOwnProfile,
  getPublicProfile,
  getPresence,
};
