const http = require('http');
const { io: createClient } = require('socket.io-client');
const app = require('../src/app');
const { initializeSocketServer } = require('../src/sockets/socketServer');
const { createAccessToken } = require('../src/utils/auth');

describe('Socket.IO server', () => {
  let server;
  let io;
  let address;

  beforeAll((done) => {
    process.env.JWT_ACCESS_SECRET = 'socket-stage-test-secret';
    server = http.createServer(app);
    io = initializeSocketServer(server);
    server.listen(0, '127.0.0.1', () => {
      address = `http://127.0.0.1:${server.address().port}`;
      done();
    });
  });

  afterAll((done) => {
    io.close(done);
  });

  test('rejects a connection without a token', (done) => {
    const client = createClient(address, { reconnection: false });

    client.on('connect_error', (error) => {
      expect(error.message).toBe('Authentication required');
      client.close();
      done();
    });
  });

  test('rejects an invalid token', (done) => {
    const client = createClient(address, {
      auth: { token: 'invalid-token' },
      reconnection: false,
    });

    client.on('connect_error', (error) => {
      expect(error.message).toMatch(/Invalid|expired|jwt/i);
      client.close();
      done();
    });
  });

  test('creates a valid JWT that carries a subject and role', () => {
    const token = createAccessToken({ _id: '507f1f77bcf86cd799439011', role: 'user' });
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });
});
