const request = require('supertest');
const app = require('../src/app');
const { hashPassword, comparePassword, createAccessToken, verifyAccessToken } = require('../src/utils/auth');

describe('Authentication utilities', () => {
  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = 'stage-three-test-secret';
  });

  test('hashes and compares passwords', async () => {
    const hash = await hashPassword('A-strong-password');

    expect(hash).not.toBe('A-strong-password');
    await expect(comparePassword('A-strong-password', hash)).resolves.toBe(true);
    await expect(comparePassword('Wrong-password', hash)).resolves.toBe(false);
  });

  test('creates and verifies a JWT', () => {
    const user = { _id: '507f1f77bcf86cd799439011', role: 'user' };
    const token = createAccessToken(user);
    const payload = verifyAccessToken(token);

    expect(payload.sub).toBe(user._id);
    expect(payload.role).toBe('user');
  });

  test('rejects an unauthenticated profile request', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
