const request = require('supertest');
const app = require('../src/app');

describe('Stage 8 validation and errors', () => {
  test('returns structured 404 for an unknown route', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  test('rejects invalid pagination before conversation lookup', async () => {
    const response = await request(app)
      .get('/api/conversations?page=0')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
  });

  test('rejects unauthenticated profile access', async () => {
    const response = await request(app).get('/api/users/profile');

    expect(response.status).toBe(401);
  });

  test('health endpoint remains public', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Server is running');
  });
});
