const Chat = require('../models/Chat');
const Match = require('../models/Match');
const { paginate, getPaginationMeta } = require('../utils/helpers');

/**
 * @desc    Get all chats for current user
 * @route   GET /api/chat
 * @access  Private
 */
const getUserChats = async (req, res, next) => {
  try {
    const chats = await Chat.getUserChats(req.user._id);

    // Add unread count for each chat
    const chatsWithUnread = chats.map(chat => ({
      ...chat.toObject(),
      unreadCount: chat.getUnreadCount(req.user._id)
    }));

    res.json({
      success: true,
      chats: chatsWithUnread
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get messages for a specific match
 * @route   GET /api/chat/:matchId
 * @access  Private
 */
const getChatMessages = async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Verify match exists and user is part of it
    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    if (!match.includesUser(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view this chat'
      });
    }

    if (!match.chatEnabled) {
      return res.status(403).json({
        success: false,
        error: 'Chat is not enabled for this match'
      });
    }

    // Get or create chat
    let chat = await Chat.findOne({ match: matchId })
      .populate('participants', 'name profilePhoto isOnline lastSeen');

    if (!chat) {
      chat = await Chat.findOrCreateForMatch(matchId, match.users);
      chat = await Chat.findById(chat._id)
        .populate('participants', 'name profilePhoto isOnline lastSeen');
    }

    // Mark messages as read
    await chat.markAsRead(req.user._id);

    // Get paginated messages
    const messages = chat.getPaginatedMessages(parseInt(page), parseInt(limit));

    res.json({
      success: true,
      chat: {
        _id: chat._id,
        match: chat.match,
        participants: chat.participants,
        lastMessage: chat.lastMessage
      },
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        hasMore: chat.messages.length > page * limit
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send a message
 * @route   POST /api/chat/:matchId
 * @access  Private
 */
const sendMessage = async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const { content, messageType = 'text' } = req.body;

    // Verify match exists and chat is enabled
    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    if (!match.includesUser(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to send messages in this chat'
      });
    }

    if (!match.chatEnabled) {
      return res.status(403).json({
        success: false,
        error: 'Chat is not enabled for this match. Both users must accept the match first.'
      });
    }

    // Get or create chat
    let chat = await Chat.findOne({ match: matchId });

    if (!chat) {
      chat = await Chat.findOrCreateForMatch(matchId, match.users);
    }

    // Add message
    const message = await chat.addMessage(req.user._id, content, messageType);

    // Update match last activity
    match.lastActivity = new Date();
    await match.save();

    // Emit socket event to other participant
    const io = req.app.get('io');
    const otherUserId = match.getOtherUser(req.user._id);

    if (io) {
      io.to(`match:${matchId}`).emit('newMessage', {
        chatId: chat._id,
        matchId,
        message: {
          ...message.toObject(),
          sender: {
            _id: req.user._id,
            name: req.user.name,
            profilePhoto: req.user.profilePhoto
          }
        }
      });
    }

    res.status(201).json({
      success: true,
      message
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark messages as read
 * @route   PUT /api/chat/:matchId/read
 * @access  Private
 */
const markAsRead = async (req, res, next) => {
  try {
    const { matchId } = req.params;

    const chat = await Chat.findOne({ match: matchId });

    if (!chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat not found'
      });
    }

    if (!chat.participants.some(p => p.toString() === req.user._id.toString())) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized'
      });
    }

    await chat.markAsRead(req.user._id);

    // Notify other user about read status
    const io = req.app.get('io');
    if (io) {
      io.to(`match:${matchId}`).emit('messagesRead', {
        matchId,
        readBy: req.user._id
      });
    }

    res.json({
      success: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a message
 * @route   DELETE /api/chat/:matchId/message/:messageId
 * @access  Private
 */
const deleteMessage = async (req, res, next) => {
  try {
    const { matchId, messageId } = req.params;

    const chat = await Chat.findOne({ match: matchId });

    if (!chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat not found'
      });
    }

    await chat.deleteMessage(messageId, req.user._id);

    // Notify about deleted message
    const io = req.app.get('io');
    if (io) {
      io.to(`match:${matchId}`).emit('messageDeleted', {
        matchId,
        messageId
      });
    }

    res.json({
      success: true,
      message: 'Message deleted'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get total unread message count
 * @route   GET /api/chat/unread-count
 * @access  Private
 */
const getUnreadCount = async (req, res, next) => {
  try {
    const chats = await Chat.find({
      participants: req.user._id,
      isActive: true
    });

    let totalUnread = 0;
    chats.forEach(chat => {
      totalUnread += chat.getUnreadCount(req.user._id);
    });

    res.json({
      success: true,
      count: totalUnread
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserChats,
  getChatMessages,
  sendMessage,
  markAsRead,
  deleteMessage,
  getUnreadCount
};
