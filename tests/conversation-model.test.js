const mongoose = require('mongoose');
const Conversation = require('../src/models/Conversation');
const Message = require('../src/models/Message');
const MessageReceipt = require('../src/models/MessageReceipt');

const ids = () => ['507f1f77bcf86cd799439011', '507f191e810c19729de860ea'];

describe('Conversation and message models', () => {
  test('accepts a valid private conversation', async () => {
    const [firstId, secondId] = ids();
    const conversation = new Conversation({
      type: 'private',
      participants: [firstId, secondId],
      creator: firstId,
      administrators: [firstId],
    });

    await expect(conversation.validate()).resolves.toBeUndefined();
  });

  test('rejects a private conversation with the wrong participant count', async () => {
    const conversation = new Conversation({
      type: 'private',
      participants: ['507f1f77bcf86cd799439011'],
      creator: '507f1f77bcf86cd799439011',
    });

    await expect(conversation.validate()).rejects.toBeDefined();
  });

  test('accepts a valid group conversation', async () => {
    const [creatorId, memberId] = ids();
    const conversation = new Conversation({
      type: 'group',
      name: 'Project Team',
      participants: [creatorId, memberId],
      creator: creatorId,
      administrators: [creatorId],
    });

    await expect(conversation.validate()).resolves.toBeUndefined();
  });

  test('rejects empty message content', async () => {
    const message = new Message({
      conversation: '507f1f77bcf86cd799439011',
      sender: '507f191e810c19729de860ea',
      content: '   ',
    });

    await expect(message.validate()).rejects.toBeDefined();
  });

  test('defaults message and receipt status correctly', () => {
    const message = new Message({
      conversation: '507f1f77bcf86cd799439011',
      sender: '507f191e810c19729de860ea',
      content: 'Hello',
    });
    const receipt = new MessageReceipt({
      message: '507f1f77bcf86cd799439011',
      conversation: '507f191e810c19729de860ea',
      user: '507f1f77bcf86cd799439012',
    });

    expect(message.type).toBe('text');
    expect(receipt.status).toBe('sent');
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });
});
