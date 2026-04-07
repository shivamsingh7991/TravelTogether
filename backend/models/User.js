const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * User Schema
 * Stores user account information, profile details, and preferences
 */
const userSchema = new mongoose.Schema({
  // Authentication fields
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't include password by default in queries
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },

  // Email verification
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,

  // Password reset
  resetPasswordToken: String,
  resetPasswordExpires: Date,

  // Profile fields
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  age: {
    type: Number,
    min: [18, 'Must be at least 18 years old'],
    max: [100, 'Age must be realistic']
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say']
  },
  location: {
    city: String,
    state: String,
    country: String,
    coordinates: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: [Number] // [longitude, latitude]
    }
  },
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters']
  },
  profilePhoto: {
    type: String,
    default: ''
  },

  // Travel preferences
  preferredDestinations: [{
    type: String,
    trim: true
  }],
  travelBudgetRange: {
    min: {
      type: Number,
      default: 0
    },
    max: {
      type: Number,
      default: 100000
    },
    currency: {
      type: String,
      default: 'INR'
    }
  },
  preferredTravelDates: {
    startDate: Date,
    endDate: Date
  },
  interests: [{
    type: String,
    enum: [
      'adventure',
      'religious',
      'nature',
      'solo',
      'group',
      'beach',
      'mountains',
      'cultural',
      'historical',
      'food',
      'photography',
      'wildlife',
      'city',
      'nightlife',
      'relaxation',
      'trekking',
      'water_sports',
      'winter_sports'
    ]
  }],
  travelStyle: {
    type: String,
    enum: ['budget', 'mid_range', 'luxury'],
    default: 'mid_range'
  },

  // Social features
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reportedBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    reportedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  socketId: String,

  // Profile completion tracking
  profileCompletionPercentage: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for geospatial queries
userSchema.index({ 'location.coordinates': '2dsphere' });
// Index for faster search
userSchema.index({ email: 1 });
userSchema.index({ 'preferredDestinations': 1 });
userSchema.index({ interests: 1 });

/**
 * Hash password before saving
 */
userSchema.pre('save', async function(next) {
  // Only hash if password is modified
  if (!this.isModified('password')) {
    return next();
  }
  
  // Generate salt and hash password
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * Calculate profile completion percentage before saving
 */
userSchema.pre('save', function(next) {
  const fields = [
    'name',
    'age',
    'gender',
    'location.city',
    'bio',
    'profilePhoto',
    'preferredDestinations',
    'interests'
  ];
  
  let completed = 0;
  
  if (this.name) completed++;
  if (this.age) completed++;
  if (this.gender) completed++;
  if (this.location && this.location.city) completed++;
  if (this.bio) completed++;
  if (this.profilePhoto) completed++;
  if (this.preferredDestinations && this.preferredDestinations.length > 0) completed++;
  if (this.interests && this.interests.length > 0) completed++;
  
  this.profileCompletionPercentage = Math.round((completed / fields.length) * 100);
  next();
});

/**
 * Compare password for login
 * @param {string} candidatePassword - Password to compare
 * @returns {boolean} - Whether password matches
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

/**
 * Generate JWT token
 * @returns {string} - JWT token
 */
userSchema.methods.generateAuthToken = function() {
  return jwt.sign(
    { id: this._id, email: this.email, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

/**
 * Generate email verification token
 * @returns {string} - Verification token
 */
userSchema.methods.generateEmailVerificationToken = function() {
  const { v4: uuidv4 } = require('uuid');
  const token = uuidv4();
  
  this.emailVerificationToken = token;
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  
  return token;
};

/**
 * Generate password reset token
 * @returns {string} - Reset token
 */
userSchema.methods.generateResetPasswordToken = function() {
  const { v4: uuidv4 } = require('uuid');
  const token = uuidv4();
  
  this.resetPasswordToken = token;
  this.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  
  return token;
};

/**
 * Transform user object for response (remove sensitive data)
 */
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  delete user.emailVerificationToken;
  delete user.emailVerificationExpires;
  delete user.resetPasswordToken;
  delete user.resetPasswordExpires;
  delete user.__v;
  return user;
};

module.exports = mongoose.model('User', userSchema);
