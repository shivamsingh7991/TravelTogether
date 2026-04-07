const { body, param, query, validationResult } = require('express-validator');

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

/**
 * User Registration Validation
 */
const validateRegistration = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 50 })
    .withMessage('Name cannot exceed 50 characters'),
  handleValidationErrors
];

/**
 * User Login Validation
 */
const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

/**
 * Profile Update Validation
 */
const validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Name must be between 1 and 50 characters'),
  body('age')
    .optional()
    .isInt({ min: 18, max: 100 })
    .withMessage('Age must be between 18 and 100'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other', 'prefer_not_to_say'])
    .withMessage('Invalid gender value'),
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),
  body('interests')
    .optional()
    .isArray()
    .withMessage('Interests must be an array'),
  body('interests.*')
    .optional()
    .isIn([
      'adventure', 'religious', 'nature', 'solo', 'group', 'beach',
      'mountains', 'cultural', 'historical', 'food', 'photography',
      'wildlife', 'city', 'nightlife', 'relaxation', 'trekking',
      'water_sports', 'winter_sports'
    ])
    .withMessage('Invalid interest value'),
  handleValidationErrors
];

/**
 * Travel Plan Validation
 */
const validateTravelPlan = [
  body('destination.name')
    .trim()
    .notEmpty()
    .withMessage('Destination name is required'),
  body('destination.country')
    .trim()
    .notEmpty()
    .withMessage('Country is required'),
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .custom((value) => {
      if (new Date(value) < new Date()) {
        throw new Error('Start date cannot be in the past');
      }
      return true;
    }),
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  body('budget.min')
    .isFloat({ min: 0 })
    .withMessage('Minimum budget must be a positive number'),
  body('budget.max')
    .isFloat({ min: 0 })
    .withMessage('Maximum budget must be a positive number')
    .custom((value, { req }) => {
      if (parseFloat(value) < parseFloat(req.body.budget.min)) {
        throw new Error('Maximum budget must be greater than minimum budget');
      }
      return true;
    }),
  body('travelType')
    .optional()
    .isIn(['solo', 'group'])
    .withMessage('Travel type must be solo or group'),
  body('preferences')
    .optional()
    .isArray()
    .withMessage('Preferences must be an array'),
  handleValidationErrors
];

/**
 * Travel Plan Update Validation (more lenient)
 */
const validateTravelPlanUpdate = [
  body('destination.name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Destination name cannot be empty'),
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  body('budget.min')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum budget must be a positive number'),
  body('budget.max')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum budget must be a positive number'),
  handleValidationErrors
];

/**
 * MongoDB ObjectId Validation
 */
const validateObjectId = (paramName) => [
  param(paramName)
    .isMongoId()
    .withMessage('Invalid ID format'),
  handleValidationErrors
];

/**
 * Match Request Validation
 */
const validateMatchRequest = [
  body('travelPlanId')
    .isMongoId()
    .withMessage('Valid travel plan ID is required'),
  body('targetTravelPlanId')
    .isMongoId()
    .withMessage('Valid target travel plan ID is required'),
  handleValidationErrors
];

/**
 * Chat Message Validation
 */
const validateChatMessage = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Message content is required')
    .isLength({ max: 2000 })
    .withMessage('Message cannot exceed 2000 characters'),
  body('messageType')
    .optional()
    .isIn(['text', 'image', 'location'])
    .withMessage('Invalid message type'),
  handleValidationErrors
];

/**
 * Report User Validation
 */
const validateReport = [
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Report reason is required')
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateRegistration,
  validateLogin,
  validateProfileUpdate,
  validateTravelPlan,
  validateTravelPlanUpdate,
  validateObjectId,
  validateMatchRequest,
  validateChatMessage,
  validateReport
};
