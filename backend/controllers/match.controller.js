const Match = require('../models/Match');
const TravelPlan = require('../models/TravelPlan');
const User = require('../models/User');
const Chat = require('../models/Chat');
const MatchingService = require('../services/matchingService');
const emailService = require('../utils/emailService');
const { paginate, getPaginationMeta } = require('../utils/helpers');

/**
 * @desc    Find matching travel plans
 * @route   GET /api/matches/find
 * @access  Private
 */
const findMatches = async (req, res, next) => {
  try {
    const { travelPlanId, limit = 20 } = req.query;

    let matches;

    if (travelPlanId) {
      // Find matches for a specific travel plan
      const travelPlan = await TravelPlan.findById(travelPlanId);

      if (!travelPlan) {
        return res.status(404).json({
          success: false,
          error: 'Travel plan not found'
        });
      }

      if (travelPlan.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to find matches for this travel plan'
        });
      }

      matches = await MatchingService.findMatches(travelPlan, req.user, { limit });
    } else {
      // Find matches across all user's travel plans
      matches = await MatchingService.getSuggestionsForUser(req.user._id, { limit });
    }

    res.json({
      success: true,
      count: matches.length,
      matches
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send match request
 * @route   POST /api/matches/request
 * @access  Private
 */
const sendMatchRequest = async (req, res, next) => {
  try {
    const { travelPlanId, targetTravelPlanId } = req.body;

    // Get both travel plans
    const userPlan = await TravelPlan.findById(travelPlanId);
    const targetPlan = await TravelPlan.findById(targetTravelPlanId)
      .populate('user', 'name email blockedUsers');

    if (!userPlan || !targetPlan) {
      return res.status(404).json({
        success: false,
        error: 'Travel plan not found'
      });
    }

    // Verify ownership of user's plan
    if (userPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to use this travel plan'
      });
    }

    // Check if target user has blocked the current user
    if (targetPlan.user.blockedUsers &&
        targetPlan.user.blockedUsers.some(id => id.toString() === req.user._id.toString())) {
      return res.status(403).json({
        success: false,
        error: 'Cannot send request to this user'
      });
    }

    // Check if match already exists
    const existingMatch = await Match.matchExists(
      req.user._id,
      targetPlan.user._id,
      travelPlanId,
      targetTravelPlanId
    );

    if (existingMatch) {
      return res.status(400).json({
        success: false,
        error: 'Match request already exists'
      });
    }

    // Calculate compatibility score
    const targetUser = await User.findById(targetPlan.user._id);
    const scoreResult = MatchingService.calculateCompatibilityScore(
      userPlan,
      targetPlan,
      req.user,
      targetUser
    );

    // Create match
    const match = await Match.create({
      users: [req.user._id, targetPlan.user._id],
      travelPlans: {
        initiator: travelPlanId,
        receiver: targetTravelPlanId
      },
      initiatedBy: req.user._id,
      compatibilityScore: scoreResult.totalScore,
      scoreBreakdown: scoreResult.breakdown
    });

    // Send notification email to target user
    await emailService.sendMatchNotificationEmail(
      targetPlan.user.email,
      targetPlan.user.name,
      req.user.name,
      targetPlan.destination.name
    );

    // Emit socket event for real-time notification
    const io = req.app.get('io');
    if (io && targetUser.socketId) {
      io.to(targetUser.socketId).emit('matchRequest', {
        match: await Match.findById(match._id)
          .populate('initiatedBy', 'name profilePhoto')
          .populate('travelPlans.initiator')
          .populate('travelPlans.receiver')
      });
    }

    res.status(201).json({
      success: true,
      message: 'Match request sent successfully',
      match
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's matches (requests sent and received)
 * @route   GET /api/matches
 * @access  Private
 */
const getUserMatches = async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const { page, limit, skip } = paginate(req.query.page, req.query.limit);

    const query = { users: req.user._id };

    if (status) {
      query.status = status;
    }

    // Filter by type (sent or received)
    if (type === 'sent') {
      query.initiatedBy = req.user._id;
    } else if (type === 'received') {
      query.initiatedBy = { $ne: req.user._id };
    }

    const matches = await Match.find(query)
      .populate('users', 'name profilePhoto isOnline lastSeen')
      .populate('travelPlans.initiator')
      .populate('travelPlans.receiver')
      .skip(skip)
      .limit(limit)
      .sort({ lastActivity: -1 });

    const total = await Match.countDocuments(query);

    res.json({
      success: true,
      matches,
      pagination: getPaginationMeta(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a specific match
 * @route   GET /api/matches/:id
 * @access  Private
 */
const getMatchById = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('users', 'name profilePhoto age gender bio interests isOnline lastSeen')
      .populate('travelPlans.initiator')
      .populate('travelPlans.receiver');

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    // Verify user is part of this match
    if (!match.includesUser(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view this match'
      });
    }

    res.json({
      success: true,
      match
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Accept match request
 * @route   PUT /api/matches/:id/accept
 * @access  Private
 */
const acceptMatch = async (req, res, next) => {
  try 
  {
    const match = await Match.findById(req.params.id)
      .populate('users', 'name socketId');

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    // Verify user is part of this match and is the receiver
    if (!match.includesUser(req.user._id)) {
      console.log("user", req.user.id);
      return res.status(200).json({
        success: true,
        success: 'authorized to accept this match'
      });
    }

    // if (match.initiatedBy.toString() === req.user._id.toString()) {
    //   return res.status(400).json({
    //     success: false,
    //     error: 'Cannot accept your own match request'
    //   });
    // }

    // if (match.status !== 'pending') {
    //   return res.status(400).json({
    //     success: false,
    //     error: `Match is already ${match.status}`
    //   });
    // }

    // Accept the match
    await match.accept(req.user._id);

    // Create chat for this match
    await Chat.findOrCreateForMatch(match._id, match.users.map(u => u._id));

    // Notify initiator via socket
    const io = req.app.get('io');
    const initiator = match.users.find(
      u => u._id.toString() === match.initiatedBy.toString()
    );

    if (io && initiator.socketId) {
      io.to(initiator.socketId).emit('matchAccepted', {
        matchId: match._id,
        acceptedBy: req.user.name
      });
    }

    res.json({
      success: true,
      message: 'Match accepted! You can now chat with your travel companion.',
      match
    });
  } catch (error) {
    next(error);
  }
};

const rejectMatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    // Verify user is part of this match
    if (!match.includesUser(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to reject this match'
      });
    }

    if (match.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: `Match is already ${match.status}`
      });
    }

    // Reject the match
    await match.reject(req.user._id);

    res.json({
      success: true,
      message: 'Match request rejected',
      match
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unmatch from a user
 * @route   DELETE /api/matches/:id
 * @access  Private
 */
const unmatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    // Verify user is part of this match
    if (!match.includesUser(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to unmatch'
      });
    }

    // Unmatch
    await match.unmatch(req.user._id);

    // Deactivate chat
    await Chat.findOneAndUpdate(
      { match: match._id },
      { isActive: false }
    );

    res.json({
      success: true,
      message: 'Successfully unmatched'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get pending match requests count
 * @route   GET /api/matches/pending-count
 * @access  Private
 */
const getPendingCount = async (req, res, next) => {
  try {
    const count = await Match.countDocuments({
      users: req.user._id,
      initiatedBy: { $ne: req.user._id },
      status: 'pending'
    });

    res.json({
      success: true,
      count
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  findMatches,
  sendMatchRequest,
  getUserMatches,
  getMatchById,
  acceptMatch,
  rejectMatch,
  unmatch,
  getPendingCount
};
