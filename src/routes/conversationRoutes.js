const express = require('express');
const { authenticate } = require('../middleware/auth');
const validatePagination = require('../middleware/validatePagination');
const { getMessages } = require('../controllers/messageController');
const {
  listConversations,
  createPrivateConversation,
  createGroupConversation,
  getConversation,
  addMembers,
  removeMember,
  leaveConversation,
} = require('../controllers/conversationController');

const router = express.Router();
router.use(authenticate);

router.get('/', validatePagination, listConversations);
router.post('/private', createPrivateConversation);
router.post('/group', createGroupConversation);
router.get('/:id', getConversation);
router.get('/:id/messages', validatePagination, getMessages);
router.post('/:id/members', addMembers);
router.delete('/:id/members/:userId', removeMember);
router.post('/:id/leave', leaveConversation);

module.exports = router;
