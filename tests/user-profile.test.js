const mongoose = require('mongoose');
const User = require('../src/models/User');
const { publicProfile } = require('../src/controllers/userController');

describe('User profile behavior', () => {
  test('public profile excludes account role and password', () => {
    const user = new User({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'hashed-password-placeholder',
      role: 'admin',
      isOnline: true,
    });

    const result = publicProfile(user);

    expect(result.name).toBe('Ada Lovelace');
    expect(result.isOnline).toBe(true);
    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('role');
  });

  test('presence fields accept valid timestamps and booleans', () => {
    const seen = new Date('2027-01-01T12:00:00Z');
    const user = new User({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'hashed-password-placeholder',
      isOnline: false,
      lastSeenAt: seen,
    });

    expect(user.lastSeenAt).toEqual(seen);
    expect(user.isOnline).toBe(false);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });
});
