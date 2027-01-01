const mongoose = require('mongoose');
const User = require('../src/models/User');

describe('User model', () => {
  test('normalizes valid user values and applies defaults', async () => {
    const user = new User({
      name: '  Ada Lovelace  ',
      email: '  ADA@example.com  ',
      password: 'hashed-password-placeholder',
    });

    await expect(user.validate()).resolves.toBeUndefined();
    expect(user.name).toBe('Ada Lovelace');
    expect(user.email).toBe('ada@example.com');
    expect(user.role).toBe('user');
    expect(user.accountStatus).toBe('active');
    expect(user.isOnline).toBe(false);
  });

  test('rejects an invalid email', async () => {
    const user = new User({
      name: 'Ada Lovelace',
      email: 'not-an-email',
      password: 'hashed-password-placeholder',
    });

    await expect(user.validate()).rejects.toMatchObject({
      errors: { email: expect.any(Object) },
    });
  });

  test('rejects a short password', async () => {
    const user = new User({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'short',
    });

    await expect(user.validate()).rejects.toMatchObject({
      errors: { password: expect.any(Object) },
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });
});
