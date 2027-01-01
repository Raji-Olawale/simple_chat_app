const User = require('../models/User');
const {
  comparePassword,
  createAccessToken,
} = require('../utils/auth');

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileImageUrl: user.profileImageUrl,
    accountStatus: user.accountStatus,
    isOnline: user.isOnline,
    lastSeenAt: user.lastSeenAt,
  };
}

async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const user = await User.create({ name: name.trim(), email: normalizedEmail, password });
    const token = createAccessToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: { user: publicUser(user), accessToken: token },
    });
  } catch (error) {
    console.error('REGISTER ERROR:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration data',
        errors: Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, value.message])),
      });
    }

    return res.status(500).json({ success: false, message: 'Unable to register user' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');

    if (!user || !(await comparePassword(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({ success: false, message: 'Account is not active' });
    }

    const token = createAccessToken(user);
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user: publicUser(user), accessToken: token },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to log in' });
  }
}

async function getCurrentUser(req, res) {
  return res.status(200).json({ success: true, data: { user: publicUser(req.user) } });
}

async function logout(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logout successful. Delete the access token from the client.',
  });
}

module.exports = { register, login, getCurrentUser, logout };
