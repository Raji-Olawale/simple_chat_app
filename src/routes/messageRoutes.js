const express = require('express');
const { authenticate } = require('../middleware/auth');
const validatePagination = require('../middleware/validatePagination');
const {
  sendMessage,
  getMessages,
  deleteMessage,
  markMessageRead,
  getUnreadCount,
  getTotalUnreadCount,
  searchMessages,
} = require('../controllers/messageController');

const router = express.Router();
router.use(authenticate);

router.post('/', sendMessage);
router.delete('/:id', deleteMessage);
router.patch('/:id/read', markMessageRead);
router.get('/search', validatePagination, searchMessages);
router.get('/unread-count', getTotalUnreadCount);

module.exports = router;
