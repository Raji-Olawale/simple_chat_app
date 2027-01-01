const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  getOwnProfile,
  updateOwnProfile,
  getPublicProfile,
  getPresence,
} = require('../controllers/userController');

const router = express.Router();

router.use(authenticate);
router.get('/profile', getOwnProfile);
router.patch('/profile', updateOwnProfile);
router.get('/:id', getPublicProfile);
router.get('/:id/presence', getPresence);

module.exports = router;
