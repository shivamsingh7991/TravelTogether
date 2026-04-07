const mongoose = require('mongoose');

/**
 * Travel Plan Schema
 * Stores individual travel plans created by users
 */
const travelPlanSchema = new mongoose.Schema({
  // Owner of the travel plan
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Destination details
  destination: {
    name: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true
    },
    city: String,
    state: String,
    country: {
      type: String,
      required: [true, 'Country is required']
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: [Number] // [longitude, latitude]
    }
  },

  // Travel dates
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },

  // Budget
  budget: {
    min: {
      type: Number,
      required: [true, 'Minimum budget is required'],
      min: 0
    },
    max: {
      type: Number,
      required: [true, 'Maximum budget is required']
    },
    currency: {
      type: String,
      default: 'INR'
    }
  },

  // Travel type and preferences
  travelType: {
    type: String,
    enum: ['solo', 'group'],
    default: 'group'
  },
  groupSize: {
    min: {
      type: Number,
      default: 2
    },
    max: {
      type: Number,
      default: 5
    }
  },
  preferences: [{
    type: String,
    enum: [
      'adventure',
      'religious',
      'nature',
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
  
  // Accommodation preferences
  accommodationType: {
    type: String,
    enum: ['hostel', 'hotel', 'resort', 'homestay', 'camping', 'any'],
    default: 'any'
  },

  // Additional details
  description: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  activities: [{
    type: String,
    trim: true
  }],

  // Companion preferences
  companionPreferences: {
    ageRange: {
      min: {
        type: Number,
        default: 18
      },
      max: {
        type: Number,
        default: 60
      }
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'any'],
      default: 'any'
    }
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled', 'matched'],
    default: 'active'
  },
  isPublic: {
    type: Boolean,
    default: true
  },

  // Matches found for this plan
  matchesFound: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for geospatial queries
travelPlanSchema.index({ 'destination.coordinates': '2dsphere' });
// Compound index for matching queries
travelPlanSchema.index({ startDate: 1, endDate: 1, status: 1 });
travelPlanSchema.index({ 'destination.country': 1, 'destination.city': 1 });

/**
 * Validate that end date is after start date
 */
travelPlanSchema.pre('save', function(next) {
  if (this.endDate <= this.startDate) {
    const error = new Error('End date must be after start date');
    error.statusCode = 400;
    return next(error);
  }
  
  if (this.budget.max < this.budget.min) {
    const error = new Error('Maximum budget must be greater than minimum budget');
    error.statusCode = 400;
    return next(error);
  }
  
  next();
});

/**
 * Calculate trip duration in days
 */
travelPlanSchema.virtual('duration').get(function() {
  const diffTime = Math.abs(this.endDate - this.startDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

/**
 * Check if travel plan is upcoming
 */
travelPlanSchema.virtual('isUpcoming').get(function() {
  return this.startDate > new Date();
});

// Enable virtuals in JSON
travelPlanSchema.set('toJSON', { virtuals: true });
travelPlanSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('TravelPlan', travelPlanSchema);
