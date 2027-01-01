require('dotenv').config();

const http = require('http');
const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { initializeSocketServer } = require('./sockets/socketServer');

const port = process.env.PORT || 5000;
const server = http.createServer(app);
const io = initializeSocketServer(server);

async function startServer() {
  if (process.env.MONGODB_URI) {
    await connectDatabase();
    console.log('MongoDB connected');
  } else {
    console.warn('MONGODB_URI is not set; MongoDB connection skipped');
  }

  server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

async function stopServer() {
  io.close(async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  });
}

process.once('SIGINT', stopServer);
process.once('SIGTERM', stopServer);

startServer().catch((error) => {
  console.error('Unable to start server:', error.message);
  process.exit(1);
});
