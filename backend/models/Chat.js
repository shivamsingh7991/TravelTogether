const mongoose = require('mongoose');

/**
 * Message Schema (embedded in Chat)
 */
const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'location', 'system'],
    default: 'text'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

/**
 * Chat Schema
 * Stores conversation between matched users
 */
const chatSchema = new mongoose.Schema({
  // Reference to the match
  match: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true,
    unique: true,
    index: true
  },

  // Participants in the chat
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],

  // Messages in the conversation
  messages: [messageSchema],

  // Last message preview for quick access
  lastMessage: {
    content: String,
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    sentAt: Date,
    isRead: Boolean
  },

  // Unread count for each participant
  unreadCount: {
    type: Map,
    of: Number,
    default: new Map()
  },

  // Chat status
  isActive: {
    type: Boolean,
    default: true
  },

  // Typing indicators (stored in memory via Socket.IO, this is for reference)
  typingUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes
chatSchema.index({ participants: 1 });
chatSchema.index({ 'lastMessage.sentAt': -1 });

/**
 * Add a message to the chat
 * @param {ObjectId} senderId - Sender's user ID
 * @param {string} content - Message content
 * @param {string} messageType - Type of message
 * @returns {Object} - The new message
 */
chatSchema.methods.addMessage = async function(senderId, content, messageType = 'text') {
  const message = {
    sender: senderId,
    content,
    messageType,
    isRead: false
  };

  this.messages.push(message);
  
  // Update last message
  this.lastMessage = {
    content: content.substring(0, 100), // Truncate for preview
    sender: senderId,
    sentAt: new Date(),
    isRead: false
  };

  // Increment unread count for other participants
  this.participants.forEach(participantId => {
    if (participantId.toString() !== senderId.toString()) {
      const currentCount = this.unreadCount.get(participantId.toString()) || 0;
      this.unreadCount.set(participantId.toString(), currentCount + 1);
    }
  });

  await this.save();
  
  return this.messages[this.messages.length - 1];
};

/**
 * Mark messages as read for a user
 * @param {ObjectId} userId - User who read the messages
 */
chatSchema.methods.markAsRead = async function(userId) {
  let updated = false;
  
  this.messages.forEach(message => {
    if (message.sender.toString() !== userId.toString() && !message.isRead) {
      message.isRead = true;
      message.readAt = new Date();
      updated = true;
    }
  });

  // Reset unread count for this user
  this.unreadCount.set(userId.toString(), 0);

  // Update last message read status if applicable
  if (this.lastMessage && this.lastMessage.sender && 
      this.lastMessage.sender.toString() !== userId.toString()) {
    this.lastMessage.isRead = true;
  }

  if (updated) {
    await this.save();
  }

  return updated;
};

/**
 * Get unread count for a specific user
 * @param {ObjectId} userId - User ID
 * @returns {number} - Unread message count
 */
chatSchema.methods.getUnreadCount = function(userId) {
  return this.unreadCount.get(userId.toString()) || 0;
};

/**
 * Get paginated messages
 * @param {number} page - Page number (1-based)
 * @param {number} limit - Messages per page
 * @returns {Array} - Messages for the page
 */
chatSchema.methods.getPaginatedMessages = function(page = 1, limit = 50) {
  const start = Math.max(0, this.messages.length - (page * limit));
  const end = this.messages.length - ((page - 1) * limit);
  
  return this.messages.slice(start, end).filter(msg => !msg.isDeleted);
};

/**
 * Delete a message (soft delete)
 * @param {ObjectId} messageId - Message ID
 * @param {ObjectId} userId - User requesting deletion
 */
chatSchema.methods.deleteMessage = async function(messageId, userId) {
  const message = this.messages.id(messageId);
  
  if (!message) {
    throw new Error('Message not found');
  }
  
  if (message.sender.toString() !== userId.toString()) {
    throw new Error('Can only delete your own messages');
  }
  
  message.isDeleted = true;
  message.content = 'This message was deleted';
  
  await this.save();
};

/**
 * Static method to find or create chat for a match
 */
chatSchema.statics.findOrCreateForMatch = async function(matchId, participants) {
  let chat = await this.findOne({ match: matchId });
  
  if (!chat) {
    chat = await this.create({
      match: matchId,
      participants,
      messages: [],
      unreadCount: new Map(participants.map(p => [p.toString(), 0]))
    });
  }
  
  return chat;
};

/**
 * Static method to get all chats for a user
 */
chatSchema.statics.getUserChats = function(userId) {
  return this.find({ 
    participants: userId,
    isActive: true 
  })
    .populate('participants', 'name profilePhoto isOnline lastSeen')
    .populate('match', 'status compatibilityScore')
    .sort({ 'lastMessage.sentAt': -1 });
};

module.exports = mongoose.model('Chat', chatSchema);
