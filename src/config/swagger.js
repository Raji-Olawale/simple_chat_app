const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'Simple Chat Backend API',
    version: '1.0.0',
    description: 'REST API documentation for a real-time private and group messaging backend.',
  },
  servers: [
    { url: 'http://localhost:5000', description: 'Local development' },
    {
      url: process.env.PUBLIC_API_URL || 'https://simplechatapp-production-4a47e564.up.railway.app',
      description: 'Railway deployment',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'object', additionalProperties: { type: 'string' } },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '507f1f77bcf86cd799439011' },
          name: { type: 'string', example: 'Ada Lovelace' },
          email: { type: 'string', format: 'email', example: 'ada@example.com' },
          role: { type: 'string', enum: ['user', 'admin'] },
          profileImageUrl: { type: 'string', example: '' },
          isOnline: { type: 'boolean' },
          lastSeenAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Health' },
    { name: 'Authentication' },
    { name: 'Users' },
    { name: 'Conversations' },
    { name: 'Messages' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'], security: [], summary: 'Check server health',
        responses: { 200: { description: 'Server is running' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'], security: [], summary: 'Register a user',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', minLength: 2 }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 } } } } },
        },
        responses: { 201: { description: 'Registration successful' }, 400: { description: 'Invalid registration data' }, 409: { description: 'Email already registered' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'], security: [], summary: 'Log in a user',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } } } },
        },
        responses: { 200: { description: 'Login successful' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/me': {
      get: { tags: ['Authentication'], summary: 'Get current authenticated user', responses: { 200: { description: 'Current user' }, 401: { description: 'Authentication required' } } },
    },
    '/api/auth/logout': {
      post: { tags: ['Authentication'], summary: 'Log out the current client session', responses: { 200: { description: 'Logout instruction returned' }, 401: { description: 'Authentication required' } } },
    },
    '/api/users/profile': {
      get: { tags: ['Users'], summary: 'Get own profile', responses: { 200: { description: 'Own profile' }, 401: { description: 'Authentication required' } } },
      patch: {
        tags: ['Users'], summary: 'Update own profile',
        requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string', minLength: 2 }, profileImageUrl: { type: 'string' } } } } } },
        responses: { 200: { description: 'Profile updated' }, 400: { description: 'Invalid profile data' }, 401: { description: 'Authentication required' } },
      },
    },
    '/api/users/{id}': {
      get: { tags: ['Users'], summary: 'Get public profile', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Public profile' }, 404: { description: 'User not found' } } },
    },
    '/api/users/{id}/presence': {
      get: { tags: ['Users'], summary: 'Get user online presence', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Presence information' }, 404: { description: 'User not found' } } },
    },
    '/api/conversations': {
      get: { tags: ['Conversations'], summary: 'List authorized conversations', parameters: [{ name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } }, { name: 'search', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'Conversation list' }, 401: { description: 'Authentication required' } } },
    },
    '/api/conversations/private': {
      post: { tags: ['Conversations'], summary: 'Create or retrieve private conversation', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['participantId'], properties: { participantId: { type: 'string' } } } } } }, responses: { 200: { description: 'Existing conversation' }, 201: { description: 'Conversation created' }, 400: { description: 'Invalid participant' }, 404: { description: 'Participant not found' } } },
    },
    '/api/conversations/group': {
      post: { tags: ['Conversations'], summary: 'Create group conversation', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name'], properties: { name: { type: 'string', maxLength: 100 }, participantIds: { type: 'array', items: { type: 'string' } } } } } } }, responses: { 201: { description: 'Group created' }, 400: { description: 'Invalid group data' } } },
    },
    '/api/conversations/{id}': {
      get: { tags: ['Conversations'], summary: 'Get conversation details', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Conversation details' }, 403: { description: 'Conversation access denied' }, 404: { description: 'Conversation not found' } } },
    },
    '/api/conversations/{id}/messages': {
      get: { tags: ['Messages'], summary: 'Get authorized message history', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } }], responses: { 200: { description: 'Message history' }, 403: { description: 'Conversation access denied' } } },
    },
    '/api/conversations/{id}/members': {
      post: { tags: ['Conversations'], summary: 'Add group members', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['participantIds'], properties: { participantIds: { type: 'array', items: { type: 'string' } } } } } } }, responses: { 200: { description: 'Members added' }, 403: { description: 'Administrator access required' } } },
    },
    '/api/conversations/{id}/members/{userId}': {
      delete: { tags: ['Conversations'], summary: 'Remove group member', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Member removed' }, 403: { description: 'Administrator access required' } } },
    },
    '/api/conversations/{id}/leave': {
      post: { tags: ['Conversations'], summary: 'Leave conversation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Conversation left' }, 403: { description: 'Not a conversation member' } } },
    },
    '/api/conversations/{id}/unread-count': {
      get: { tags: ['Messages'], summary: 'Get unread count for one conversation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Unread count' }, 403: { description: 'Conversation access denied' } } },
    },
    '/api/messages': {
      post: { tags: ['Messages'], summary: 'Send and persist message', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['conversationId', 'content'], properties: { conversationId: { type: 'string' }, content: { type: 'string', maxLength: 5000 }, type: { type: 'string', enum: ['text', 'image', 'file', 'system'], default: 'text' } } } } } }, responses: { 201: { description: 'Message created' }, 400: { description: 'Invalid message payload' }, 403: { description: 'Conversation access denied' } } },
    },
    '/api/messages/{id}': {
      delete: { tags: ['Messages'], summary: 'Soft-delete own message', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Message deleted' }, 403: { description: 'Only sender can delete message' }, 404: { description: 'Message not found' } } },
    },
    '/api/messages/{id}/read': {
      patch: { tags: ['Messages'], summary: 'Mark a message read', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Read receipt updated' }, 400: { description: 'Receipt unavailable' }, 403: { description: 'Conversation access denied' } } },
    },
    '/api/messages/search': {
      get: { tags: ['Messages'], summary: 'Search authorized conversation messages', parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } }], responses: { 200: { description: 'Search results' }, 400: { description: 'Search query missing' } } },
    },
    '/api/messages/unread-count': {
      get: { tags: ['Messages'], summary: 'Get total unread count', responses: { 200: { description: 'Total unread count' }, 401: { description: 'Authentication required' } } },
    },
  },
};

module.exports = swaggerDefinition;
