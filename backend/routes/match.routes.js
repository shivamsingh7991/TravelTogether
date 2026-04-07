const express = require('express');
const router = express.Router();
const {
  findMatches,
  sendMatchRequest,
  getUserMatches,
  getMatchById,
  acceptMatch,
  rejectMatch,
  unmatch,
  getPendingCount
} = require('../controllers/match.controller');
const { protect } = require('../middleware/auth');
const { validateObjectId, validateMatchRequest } = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Find matches
router.get('/find', findMatches);

// Get pending count
router.get('/pending-count', getPendingCount);

// Send match request
router.post('/request', validateMatchRequest, sendMatchRequest);

// Get user's matches
router.get('/', getUserMatches);

// Get specific match
router.get('/:id', validateObjectId('id'), getMatchById);

// Accept match
router.put('/:id/accept', validateObjectId('id'), acceptMatch);

// Reject match
router.put('/:id/reject', validateObjectId('id'), rejectMatch);

// Unmatch
router.delete('/:id', validateObjectId('id'), unmatch);

module.exports = router;
