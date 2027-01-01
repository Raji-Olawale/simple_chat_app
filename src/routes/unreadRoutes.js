const express = require('express');
const { authenticate } = require('../middleware/auth');
const { getUnreadCount } = require('../controllers/messageController');

const router = express.Router();
router.use(authenticate);
router.get('/:id/unread-count', getUnreadCount);

module.exports = router;
