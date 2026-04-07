const User = require('../models/User');
const { paginate, getPaginationMeta, sanitizeUser } = require('../utils/helpers');

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'age',
      'gender',
      'location',
      'bio',
      'profilePhoto',
      'preferredDestinations',
      'travelBudgetRange',
      'preferredTravelDates',
      'interests',
      'travelStyle'
    ];

    // Filter only allowed fields
    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user by ID (public profile)
 * @route   GET /api/users/:id
 * @access  Private
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check if current user is blocked
    if (user.blockedUsers.includes(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'You cannot view this user\'s profile'
      });
    }

    // Return sanitized public profile
    res.json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Block a user
 * @route   POST /api/users/block/:id
 * @access  Private
 */
const blockUser = async (req, res, next) => {
  try {
    const userToBlock = req.params.id;

    if (userToBlock === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'You cannot block yourself'
      });
    }

    // Check if user exists
    const targetUser = await User.findById(userToBlock);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Add to blocked list if not already blocked
    const user = await User.findById(req.user._id);
    
    if (user.blockedUsers.includes(userToBlock)) {
      return res.status(400).json({
        success: false,
        error: 'User is already blocked'
      });
    }

    user.blockedUsers.push(userToBlock);
    await user.save();

    res.json({
      success: true,
      message: 'User blocked successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unblock a user
 * @route   DELETE /api/users/block/:id
 * @access  Private
 */
const unblockUser = async (req, res, next) => {
  try {
    const userToUnblock = req.params.id;

    const user = await User.findById(req.user._id);
    
    const index = user.blockedUsers.indexOf(userToUnblock);
    if (index === -1) {
      return res.status(400).json({
        success: false,
        error: 'User is not blocked'
      });
    }

    user.blockedUsers.splice(index, 1);
    await user.save();

    res.json({
      success: true,
      message: 'User unblocked successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get blocked users list
 * @route   GET /api/users/blocked
 * @access  Private
 */
const getBlockedUsers = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('blockedUsers', 'name profilePhoto');

    res.json({
      success: true,
      blockedUsers: user.blockedUsers
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Report a user
 * @route   POST /api/users/report/:id
 * @access  Private
 */
const reportUser = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const userToReport = req.params.id;

    if (userToReport === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'You cannot report yourself'
      });
    }

    const targetUser = await User.findById(userToReport);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check if already reported by this user
    const alreadyReported = targetUser.reportedBy.some(
      report => report.user.toString() === req.user._id.toString()
    );

    if (alreadyReported) {
      return res.status(400).json({
        success: false,
        error: 'You have already reported this user'
      });
    }

    // Add report
    targetUser.reportedBy.push({
      user: req.user._id,
      reason,
      reportedAt: new Date()
    });

    // Auto-deactivate if too many reports
    if (targetUser.reportedBy.length >= 5) {
      targetUser.isActive = false;
    }

    await targetUser.save();

    res.json({
      success: true,
      message: 'User reported successfully. Our team will review this report.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Deactivate own account
 * @route   PUT /api/users/deactivate
 * @access  Private
 */
const deactivateAccount = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      isActive: false,
      isOnline: false
    });

    res.json({
      success: true,
      message: 'Account deactivated successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Search users (for admin)
 * @route   GET /api/users/search
 * @access  Private (Admin)
 */
const searchUsers = async (req, res, next) => {
  try {
    const { page, limit } = paginate(req.query.page, req.query.limit);
    const { q, gender, minAge, maxAge } = req.query;

    const query = { isActive: true };

    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ];
    }

    if (gender) {
      query.gender = gender;
    }

    if (minAge || maxAge) {
      query.age = {};
      if (minAge) query.age.$gte = parseInt(minAge);
      if (maxAge) query.age.$lte = parseInt(maxAge);
    }

    const users = await User.find(query)
      .select('name email profilePhoto age gender location isOnline')
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      users,
      pagination: getPaginationMeta(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getUserById,
  blockUser,
  unblockUser,
  getBlockedUsers,
  reportUser,
  deactivateAccount,
  searchUsers
};
