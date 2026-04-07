/**
 * Utility Helper Functions
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} - Distance in kilometers
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
};

/**
 * Convert degrees to radians
 * @param {number} degrees - Degrees to convert
 * @returns {number} - Radians
 */
const toRad = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Calculate date overlap in days
 * @param {Date} start1 - Start date of first range
 * @param {Date} end1 - End date of first range
 * @param {Date} start2 - Start date of second range
 * @param {Date} end2 - End date of second range
 * @returns {number} - Number of overlapping days
 */
const calculateDateOverlap = (start1, end1, start2, end2) => {
  const overlapStart = new Date(Math.max(start1.getTime(), start2.getTime()));
  const overlapEnd = new Date(Math.min(end1.getTime(), end2.getTime()));
  
  if (overlapStart > overlapEnd) {
    return 0;
  }
  
  const diffTime = Math.abs(overlapEnd - overlapStart);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays + 1; // Include both start and end days
};

/**
 * Calculate budget overlap percentage
 * @param {Object} budget1 - First budget range { min, max }
 * @param {Object} budget2 - Second budget range { min, max }
 * @returns {number} - Overlap percentage (0-100)
 */
const calculateBudgetOverlap = (budget1, budget2) => {
  const overlapMin = Math.max(budget1.min, budget2.min);
  const overlapMax = Math.min(budget1.max, budget2.max);
  
  if (overlapMin > overlapMax) {
    return 0;
  }
  
  // Calculate overlap range
  const overlapRange = overlapMax - overlapMin;
  
  // Calculate total possible range
  const totalMin = Math.min(budget1.min, budget2.min);
  const totalMax = Math.max(budget1.max, budget2.max);
  const totalRange = totalMax - totalMin;
  
  if (totalRange === 0) {
    return 100;
  }
  
  return Math.round((overlapRange / totalRange) * 100);
};

/**
 * Calculate interest match percentage
 * @param {Array} interests1 - First user's interests
 * @param {Array} interests2 - Second user's interests
 * @returns {number} - Match percentage (0-100)
 */
const calculateInterestMatch = (interests1, interests2) => {
  if (!interests1.length || !interests2.length) {
    return 0;
  }
  
  const set1 = new Set(interests1);
  const set2 = new Set(interests2);
  
  let intersection = 0;
  set1.forEach(interest => {
    if (set2.has(interest)) {
      intersection++;
    }
  });
  
  // Jaccard similarity
  const union = set1.size + set2.size - intersection;
  
  return Math.round((intersection / union) * 100);
};

/**
 * Paginate results
 * @param {number} page - Current page (1-based)
 * @param {number} limit - Items per page
 * @returns {Object} - Skip and limit values
 */
const paginate = (page = 1, limit = 10) => {
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  const skip = (pageNum - 1) * limitNum;
  
  return { skip, limit: limitNum, page: pageNum };
};

/**
 * Create pagination metadata
 * @param {number} total - Total number of items
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {Object} - Pagination metadata
 */
const getPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
};

/**
 * Sanitize user object for public view
 * @param {Object} user - User object
 * @returns {Object} - Sanitized user
 */
const sanitizeUser = (user) => {
  const sanitized = user.toObject ? user.toObject() : { ...user };
  
  delete sanitized.password;
  delete sanitized.emailVerificationToken;
  delete sanitized.emailVerificationExpires;
  delete sanitized.resetPasswordToken;
  delete sanitized.resetPasswordExpires;
  delete sanitized.blockedUsers;
  delete sanitized.reportedBy;
  delete sanitized.__v;
  
  return sanitized;
};

/**
 * Format date for display
 * @param {Date} date - Date to format
 * @returns {string} - Formatted date string
 */
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

/**
 * Generate random string
 * @param {number} length - Length of string
 * @returns {string} - Random string
 */
const generateRandomString = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

module.exports = {
  calculateDistance,
  toRad,
  calculateDateOverlap,
  calculateBudgetOverlap,
  calculateInterestMatch,
  paginate,
  getPaginationMeta,
  sanitizeUser,
  formatDate,
  generateRandomString
};
