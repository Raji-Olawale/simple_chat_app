const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'Simple Chat Backend API',
    version: '1.0.0',
    description: 'REST API documentation for a real-time messaging backend.',
  },
  servers: [{ url: 'http://localhost:5000', description: 'Local development' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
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
        tags: ['Health'],
        security: [],
        summary: 'Check server health',
        responses: { 200: { description: 'Server is running' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        security: [],
        summary: 'Register a user',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' } } } } },
        },
        responses: { 201: { description: 'Registration successful' }, 409: { description: 'Email already registered' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        security: [],
        summary: 'Log in a user',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } } } },
        },
        responses: { 200: { description: 'Login successful' }, 401: { description: 'Invalid credentials' } },
      },
    },
  },
};

module.exports = swaggerDefinition;
