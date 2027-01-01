const request = require('supertest');
const app = require('../src/app');
const { pagination } = require('../src/controllers/conversationController');
const { isParticipant, isAdministrator } = require('../src/utils/conversation');

describe('Stage 6 REST utilities', () => {
  test('normalizes valid pagination values', () => {
    const result = pagination({ query: { page: '3', limit: '100' } });

    expect(result.page).toBe(3);
    expect(result.limit).toBe(50);
    expect(result.skip).toBe(100);
  });

  test('recognizes participants and administrators', () => {
    const userId = '507f1f77bcf86cd799439011';
    const conversation = {
      participants: [{ _id: userId }],
      administrators: [],
      creator: userId,
    };

    expect(isParticipant(conversation, userId)).toBe(true);
    expect(isAdministrator(conversation, userId)).toBe(true);
  });

  test('rejects unauthenticated conversation access', async () => {
    const response = await request(app).get('/api/conversations');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  test('rejects unauthenticated message access', async () => {
    const response = await request(app).get('/api/messages/unread-count');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
