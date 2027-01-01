# Simple Chat Backend

A Node.js, Express, MongoDB, Mongoose, and Socket.IO backend for private and group messaging.

## Requirements

- Node.js 18 or newer
- npm
- MongoDB local instance or MongoDB Atlas

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead.

3. Replace the example values in `.env`, especially `MONGODB_URI` and `JWT_ACCESS_SECRET`.

4. Start the server:

```bash
npm start
```

For automatic restarts during development:

```bash
npm run dev
```

## URLs

- Health: `http://localhost:5000/api/health`
- Swagger UI: `http://localhost:5000/api/docs`
- REST API: `http://localhost:5000/api`
- Socket.IO: `http://localhost:5000`

## Test

```bash
npm test
```

## Main API Groups

- `/api/auth`: Registration, login, current user, logout
- `/api/users`: Profile and presence
- `/api/conversations`: Private and group conversations
- `/api/messages`: Sending, history, search, deletion, receipts

## Real-Time Client Example

```javascript
const socket = io('http://localhost:5000', {
  auth: { token: accessToken }
});

socket.emit('join_conversation', { conversationId }, (response) => {
  console.log(response);
});

socket.emit('send_message', {
  conversationId,
  content: 'Hello'
}, (response) => {
  console.log(response);
});
```

## Security

Do not commit `.env`, database passwords, JWT secrets, or private API keys. Use strong random JWT secrets and configure the production CORS origin.
