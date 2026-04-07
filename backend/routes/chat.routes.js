const express = require('express');
const router = express.Router();
const {
  getUserChats,
  getChatMessages,
  sendMessage,
  markAsRead,
  deleteMessage,
  getUnreadCount
} = require('../controllers/chat.controller');
const { protect } = require('../middleware/auth');
const { validateObjectId, validateChatMessage } = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Get all user chats
router.get('/', getUserChats);

// Get unread count
router.get('/unread-count', getUnreadCount);

// Get messages for a match
router.get('/:matchId', validateObjectId('matchId'), getChatMessages);

// Send message
router.post('/:matchId', validateObjectId('matchId'), validateChatMessage, sendMessage);

// Mark as read
router.put('/:matchId/read', validateObjectId('matchId'), markAsRead);

// Delete message
router.delete('/:matchId/message/:messageId', deleteMessage);

module.exports = router;
