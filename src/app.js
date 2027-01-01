const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errors');
const { apiLimiter } = require('./middleware/security');
const swaggerUi = require('swagger-ui-express');
const swaggerDefinition = require('./config/swagger');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDefinition));

app.use('/api', routes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
