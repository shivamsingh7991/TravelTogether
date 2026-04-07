const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  getUserById,
  blockUser,
  unblockUser,
  getBlockedUsers,
  reportUser,
  deactivateAccount,
  searchUsers
} = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth');
const { validateProfileUpdate, validateObjectId, validateReport } = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Profile routes
router.get('/profile', getProfile);
router.put('/profile', validateProfileUpdate, updateProfile);

// Blocked users
router.get('/blocked', getBlockedUsers);
router.post('/block/:id', validateObjectId('id'), blockUser);
router.delete('/block/:id', validateObjectId('id'), unblockUser);

// Report user
router.post('/report/:id', validateObjectId('id'), validateReport, reportUser);

// Account management
router.put('/deactivate', deactivateAccount);

// Search (admin only)
router.get('/search', authorize('admin'), searchUsers);

// Get user by ID (must be last to avoid conflicts)
router.get('/:id', validateObjectId('id'), getUserById);

module.exports = router;
