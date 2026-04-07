const mongoose = require('mongoose');

/**
 * Match Schema
 * Stores matching information between two users/travel plans
 */
const matchSchema = new mongoose.Schema({
  // Users involved in the match
  users: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],

  // Travel plans that matched
  travelPlans: {
    initiator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TravelPlan',
      required: true
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TravelPlan',
      required: true
    }
  },

  // Who initiated the match request
  initiatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Match request status
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'unmatched', 'expired'],
    default: 'pending'
  },

  // Compatibility score (0-100)
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100,
    required: true
  },

  // Detailed score breakdown
  scoreBreakdown: {
    destinationScore: {
      type: Number,
      default: 0
    },
    dateOverlapScore: {
      type: Number,
      default: 0
    },
    budgetScore: {
      type: Number,
      default: 0
    },
    interestScore: {
      type: Number,
      default: 0
    }
  },

  // Timestamps for status changes
  requestedAt: {
    type: Date,
    default: Date.now
  },
  respondedAt: Date,
  unmatchedAt: Date,
  unmatchedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Chat enabled after mutual acceptance
  chatEnabled: {
    type: Boolean,
    default: false
  },

  // Expiry for pending requests (7 days)
  expiresAt: {
    type: Date,
    default: function() {
      return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }
  },

  // Last activity in this match
  lastActivity: {
    type: Date,
    default: Date.now
  },

  // Notification flags
  notifications: {
    initiatorNotified: {
      type: Boolean,
      default: true
    },
    receiverNotified: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
matchSchema.index({ users: 1 });
matchSchema.index({ status: 1 });
matchSchema.index({ initiatedBy: 1 });
matchSchema.index({ 'travelPlans.initiator': 1 });
matchSchema.index({ 'travelPlans.receiver': 1 });
matchSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index for auto-expiry

/**
 * Get the other user in the match
 * @param {ObjectId} userId - Current user's ID
 * @returns {ObjectId} - Other user's ID
 */
matchSchema.methods.getOtherUser = function(userId) {
  return this.users.find(user => user.toString() !== userId.toString());
};

/**
 * Check if a specific user is part of this match
 * @param {ObjectId} userId - User ID to check
 * @returns {boolean}
 */
matchSchema.methods.includesUser = function(userId) {
  return this.users.some(user => user.toString() === userId.toString());
};

/**
 * Accept the match request
 * @param {ObjectId} userId - User accepting the match
 */
matchSchema.methods.accept = async function(userId) {
  // Verify the user is the receiver (not the initiator)
  if (this.initiatedBy.toString() === userId.toString()) {
    throw new Error('Cannot accept your own match request');
  }
  
  this.status = 'accepted';
  this.respondedAt = new Date();
  this.chatEnabled = true;
  this.lastActivity = new Date();
  
  await this.save();
};

/**
 * Reject the match request
 * @param {ObjectId} userId - User rejecting the match
 */
matchSchema.methods.reject = async function(userId) {
  this.status = 'rejected';
  this.respondedAt = new Date();
  this.lastActivity = new Date();
  
  await this.save();
};

/**
 * Unmatch from a user
 * @param {ObjectId} userId - User unmatching
 */
matchSchema.methods.unmatch = async function(userId) {
  this.status = 'unmatched';
  this.unmatchedAt = new Date();
  this.unmatchedBy = userId;
  this.chatEnabled = false;
  this.lastActivity = new Date();
  
  await this.save();
};

/**
 * Static method to find matches for a user
 */
matchSchema.statics.findUserMatches = function(userId, status = null) {
  const query = { users: userId };
  if (status) {
    query.status = status;
  }
  return this.find(query)
    .populate('users', 'name profilePhoto isOnline lastSeen')
    .populate('travelPlans.initiator')
    .populate('travelPlans.receiver')
    .sort({ lastActivity: -1 });
};

/**
 * Check if match already exists between two users for specific travel plans
 */
matchSchema.statics.matchExists = async function(userId1, userId2, planId1, planId2) {
  return await this.findOne({
    users: { $all: [userId1, userId2] },
    $or: [
      { 'travelPlans.initiator': planId1, 'travelPlans.receiver': planId2 },
      { 'travelPlans.initiator': planId2, 'travelPlans.receiver': planId1 }
    ],
    status: { $in: ['pending', 'accepted'] }
  });
};

module.exports = mongoose.model('Match', matchSchema);
