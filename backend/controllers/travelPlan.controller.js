const TravelPlan = require('../models/TravelPlan');
const { paginate, getPaginationMeta } = require('../utils/helpers');

/**
 * @desc    Create a new travel plan
 * @route   POST /api/travel-plans
 * @access  Private
 */
const createTravelPlan = async (req, res, next) => {
  try {
    const travelPlanData = {
      ...req.body,
      user: req.user._id
    };

    const travelPlan = await TravelPlan.create(travelPlanData);

    res.status(201).json({
      success: true,
      message: 'Travel plan created successfully',
      travelPlan
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all travel plans for current user
 * @route   GET /api/travel-plans
 * @access  Private
 */
const getUserTravelPlans = async (req, res, next) => {
  try {
    const { page, limit, skip } = paginate(req.query.page, req.query.limit);
    const { status } = req.query;

    const query = { user: req.user._id };
    
    if (status) {
      query.status = status;
    }

    const travelPlans = await TravelPlan.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await TravelPlan.countDocuments(query);

    res.json({
      success: true,
      travelPlans,
      pagination: getPaginationMeta(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single travel plan by ID
 * @route   GET /api/travel-plans/:id
 * @access  Private
 */
const getTravelPlanById = async (req, res, next) => {
  try {
    const travelPlan = await TravelPlan.findById(req.params.id)
      .populate('user', 'name profilePhoto isOnline');

    if (!travelPlan) {
      return res.status(404).json({
        success: false,
        error: 'Travel plan not found'
      });
    }

    // Check if user owns this plan or if it's public
    if (
      travelPlan.user._id.toString() !== req.user._id.toString() &&
      !travelPlan.isPublic
    ) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view this travel plan'
      });
    }

    res.json({
      success: true,
      travelPlan
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a travel plan
 * @route   PUT /api/travel-plans/:id
 * @access  Private
 */
const updateTravelPlan = async (req, res, next) => {
  try {
    let travelPlan = await TravelPlan.findById(req.params.id);

    if (!travelPlan) {
      return res.status(404).json({
        success: false,
        error: 'Travel plan not found'
      });
    }

    // Check ownership
    if (travelPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this travel plan'
      });
    }

    // Don't allow updating if plan is already matched or completed
    if (['matched', 'completed'].includes(travelPlan.status)) {
      return res.status(400).json({
        success: false,
        error: `Cannot update a ${travelPlan.status} travel plan`
      });
    }

    // Allowed fields to update
    const allowedFields = [
      'destination',
      'startDate',
      'endDate',
      'budget',
      'travelType',
      'groupSize',
      'preferences',
      'accommodationType',
      'description',
      'activities',
      'companionPreferences',
      'isPublic'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    travelPlan = await TravelPlan.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Travel plan updated successfully',
      travelPlan
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a travel plan
 * @route   DELETE /api/travel-plans/:id
 * @access  Private
 */
const deleteTravelPlan = async (req, res, next) => {
  try {
    const travelPlan = await TravelPlan.findById(req.params.id);

    if (!travelPlan) {
      return res.status(404).json({
        success: false,
        error: 'Travel plan not found'
      });
    }

    // Check ownership
    if (travelPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this travel plan'
      });
    }

    await TravelPlan.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Travel plan deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel a travel plan
 * @route   PUT /api/travel-plans/:id/cancel
 * @access  Private
 */
const cancelTravelPlan = async (req, res, next) => {
  try {
    const travelPlan = await TravelPlan.findById(req.params.id);

    if (!travelPlan) {
      return res.status(404).json({
        success: false,
        error: 'Travel plan not found'
      });
    }

    // Check ownership
    if (travelPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to cancel this travel plan'
      });
    }

    if (travelPlan.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Travel plan is already cancelled'
      });
    }

    travelPlan.status = 'cancelled';
    await travelPlan.save();

    res.json({
      success: true,
      message: 'Travel plan cancelled successfully',
      travelPlan
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Search public travel plans
 * @route   GET /api/travel-plans/search
 * @access  Private
 */
const searchTravelPlans = async (req, res, next) => {
  try {
    const { page, limit, skip } = paginate(req.query.page, req.query.limit);
    const {
      destination,
      country,
      startDate,
      endDate,
      minBudget,
      maxBudget,
      travelType,
      preferences
    } = req.query;

    // Build query
    const query = {
      isPublic: true,
      status: 'active',
      user: { $ne: req.user._id }, // Exclude current user's plans
      startDate: { $gte: new Date() } // Only future plans
    };

    // Filter by destination
    if (destination) {
      query['destination.name'] = { $regex: destination, $options: 'i' };
    }

    if (country) {
      query['destination.country'] = { $regex: country, $options: 'i' };
    }

    // Filter by dates
    if (startDate) {
      query.startDate = { ...query.startDate, $gte: new Date(startDate) };
    }

    if (endDate) {
      query.endDate = { $lte: new Date(endDate) };
    }

    // Filter by budget
    if (minBudget) {
      query['budget.max'] = { $gte: parseFloat(minBudget) };
    }

    if (maxBudget) {
      query['budget.min'] = { $lte: parseFloat(maxBudget) };
    }

    // Filter by travel type
    if (travelType) {
      query.travelType = travelType;
    }

    // Filter by preferences
    if (preferences) {
      const prefsArray = preferences.split(',');
      query.preferences = { $in: prefsArray };
    }

    // Exclude plans from blocked users
    const blockedUsers = req.user.blockedUsers || [];
    if (blockedUsers.length > 0) {
      query.user = { $nin: blockedUsers };
    }

    const travelPlans = await TravelPlan.find(query)
      .populate('user', 'name profilePhoto age gender location isOnline interests')
      .skip(skip)
      .limit(limit)
      .sort({ startDate: 1 });

    const total = await TravelPlan.countDocuments(query);

    res.json({
      success: true,
      travelPlans,
      pagination: getPaginationMeta(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get upcoming travel plans
 * @route   GET /api/travel-plans/upcoming
 * @access  Private
 */
const getUpcomingPlans = async (req, res, next) => {
  try {
    const travelPlans = await TravelPlan.find({
      user: req.user._id,
      status: { $in: ['active', 'matched'] },
      startDate: { $gte: new Date() }
    })
      .sort({ startDate: 1 })
      .limit(5);

    res.json({
      success: true,
      travelPlans
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTravelPlan,
  getUserTravelPlans,
  getTravelPlanById,
  updateTravelPlan,
  deleteTravelPlan,
  cancelTravelPlan,
  searchTravelPlans,
  getUpcomingPlans
};
