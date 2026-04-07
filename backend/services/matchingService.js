const TravelPlan = require('../models/TravelPlan');
const User = require('../models/User');
const Match = require('../models/Match');
const {
  calculateDateOverlap,
  calculateBudgetOverlap,
  calculateInterestMatch
} = require('../utils/helpers');

/**
 * Matching Service
 * Contains the core matching algorithm logic
 */
class MatchingService {
  /**
   * Weight distribution for compatibility scoring
   * Total should equal 100
   */
  static WEIGHTS = {
    destination: 30,     // 30% - Same or nearby destination
    dateOverlap: 25,     // 25% - Overlapping travel dates
    budget: 25,          // 25% - Similar budget range
    interests: 20        // 20% - Shared interests
  };

  /**
   * Minimum compatibility score to be considered a match
   */
  static MIN_COMPATIBILITY_SCORE = 30;

  /**
   * Find potential matches for a travel plan
   * @param {Object} travelPlan - The travel plan to find matches for
   * @param {Object} user - The user who owns the travel plan
   * @param {Object} options - Search options
   * @returns {Array} - Array of potential matches with scores
   */
  static async findMatches(travelPlan, user, options = {}) {
    const { limit = 20, minScore = this.MIN_COMPATIBILITY_SCORE } = options;

    // Build query for potential matching travel plans
    const query = {
      user: { $ne: user._id }, // Exclude own plans
      status: 'active',
      isPublic: true,
      startDate: { $gte: new Date() } // Only future plans
    };

    // Exclude blocked users
    if (user.blockedUsers && user.blockedUsers.length > 0) {
      query.user.$nin = user.blockedUsers;
    }

    // Get all potential travel plans
    const potentialPlans = await TravelPlan.find(query)
      .populate('user', 'name profilePhoto age gender location interests isOnline blockedUsers');

    // Filter out plans where current user is blocked
    const filteredPlans = potentialPlans.filter(plan => {
      if (plan.user.blockedUsers) {
        return !plan.user.blockedUsers.some(
          blockedId => blockedId.toString() === user._id.toString()
        );
      }
      return true;
    });

    // Calculate compatibility scores
    const matches = [];

    for (const candidatePlan of filteredPlans) {
      // Check if match already exists
      const existingMatch = await Match.matchExists(
        user._id,
        candidatePlan.user._id,
        travelPlan._id,
        candidatePlan._id
      );

      if (existingMatch) {
        continue;
      }

      // Calculate compatibility score
      const scoreResult = this.calculateCompatibilityScore(
        travelPlan,
        candidatePlan,
        user,
        candidatePlan.user
      );

      if (scoreResult.totalScore >= minScore) {
        matches.push({
          travelPlan: candidatePlan,
          user: candidatePlan.user,
          compatibilityScore: scoreResult.totalScore,
          scoreBreakdown: scoreResult.breakdown
        });
      }
    }

    // Sort by compatibility score (highest first)
    matches.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    // Return limited results
    return matches.slice(0, limit);
  }

  /**
   * Calculate compatibility score between two travel plans
   * @param {Object} plan1 - First travel plan
   * @param {Object} plan2 - Second travel plan
   * @param {Object} user1 - First user
   * @param {Object} user2 - Second user
   * @returns {Object} - Total score and breakdown
   */
  static calculateCompatibilityScore(plan1, plan2, user1, user2) {
    const breakdown = {
      destinationScore: 0,
      dateOverlapScore: 0,
      budgetScore: 0,
      interestScore: 0
    };

    // 1. Destination Score (30%)
    breakdown.destinationScore = this.calculateDestinationScore(
      plan1.destination,
      plan2.destination
    );

    // 2. Date Overlap Score (25%)
    breakdown.dateOverlapScore = this.calculateDateScore(
      plan1.startDate,
      plan1.endDate,
      plan2.startDate,
      plan2.endDate
    );

    // 3. Budget Score (25%)
    breakdown.budgetScore = this.calculateBudgetScore(
      plan1.budget,
      plan2.budget
    );

    // 4. Interest Score (20%)
    const plan1Interests = plan1.preferences || [];
    const plan2Interests = plan2.preferences || [];
    const user1Interests = user1.interests || [];
    const user2Interests = user2.interests || [];

    // Combine plan preferences and user interests
    const combined1 = [...new Set([...plan1Interests, ...user1Interests])];
    const combined2 = [...new Set([...plan2Interests, ...user2Interests])];

    breakdown.interestScore = calculateInterestMatch(combined1, combined2);

    // Calculate weighted total score
    const totalScore = Math.round(
      (breakdown.destinationScore * this.WEIGHTS.destination / 100) +
      (breakdown.dateOverlapScore * this.WEIGHTS.dateOverlap / 100) +
      (breakdown.budgetScore * this.WEIGHTS.budget / 100) +
      (breakdown.interestScore * this.WEIGHTS.interests / 100)
    );

    return {
      totalScore,
      breakdown
    };
  }

  /**
   * Calculate destination similarity score
   * @param {Object} dest1 - First destination
   * @param {Object} dest2 - Second destination
   * @returns {number} - Score 0-100
   */
  static calculateDestinationScore(dest1, dest2) {
    // Exact match on destination name
    if (dest1.name.toLowerCase() === dest2.name.toLowerCase()) {
      return 100;
    }

    // Same city
    if (dest1.city && dest2.city &&
        dest1.city.toLowerCase() === dest2.city.toLowerCase()) {
      return 90;
    }

    // Same state/region
    if (dest1.state && dest2.state &&
        dest1.state.toLowerCase() === dest2.state.toLowerCase()) {
      return 70;
    }

    // Same country
    if (dest1.country && dest2.country &&
        dest1.country.toLowerCase() === dest2.country.toLowerCase()) {
      return 50;
    }

    // Check if destination names are similar (partial match)
    const name1 = dest1.name.toLowerCase();
    const name2 = dest2.name.toLowerCase();

    if (name1.includes(name2) || name2.includes(name1)) {
      return 60;
    }

    return 0;
  }

  /**
   * Calculate date overlap score
   * @param {Date} start1 - First plan start date
   * @param {Date} end1 - First plan end date
   * @param {Date} start2 - Second plan start date
   * @param {Date} end2 - Second plan end date
   * @returns {number} - Score 0-100
   */
  static calculateDateScore(start1, end1, start2, end2) {
    const overlapDays = calculateDateOverlap(
      new Date(start1),
      new Date(end1),
      new Date(start2),
      new Date(end2)
    );

    if (overlapDays === 0) {
      // Check if plans are within 7 days of each other
      const gap = Math.min(
        Math.abs(new Date(end1) - new Date(start2)),
        Math.abs(new Date(end2) - new Date(start1))
      ) / (1000 * 60 * 60 * 24);

      if (gap <= 7) {
        return Math.max(0, 30 - (gap * 4)); // Decreasing score for nearby dates
      }
      return 0;
    }

    // Calculate the shorter trip duration
    const duration1 = Math.ceil((new Date(end1) - new Date(start1)) / (1000 * 60 * 60 * 24)) + 1;
    const duration2 = Math.ceil((new Date(end2) - new Date(start2)) / (1000 * 60 * 60 * 24)) + 1;
    const shorterDuration = Math.min(duration1, duration2);

    // Score based on percentage of overlap relative to shorter trip
    const overlapPercentage = (overlapDays / shorterDuration) * 100;

    return Math.min(100, Math.round(overlapPercentage));
  }

  /**
   * Calculate budget compatibility score
   * @param {Object} budget1 - First budget { min, max }
   * @param {Object} budget2 - Second budget { min, max }
   * @returns {number} - Score 0-100
   */
  static calculateBudgetScore(budget1, budget2) {
    return calculateBudgetOverlap(budget1, budget2);
  }

  /**
   * Get match suggestions for a user
   * @param {string} userId - User ID
   * @param {Object} options - Options
   * @returns {Array} - Match suggestions
   */
  static async getSuggestionsForUser(userId, options = {}) {
    const { limit = 10 } = options;

    // Get user's active travel plans
    const userPlans = await TravelPlan.find({
      user: userId,
      status: 'active',
      startDate: { $gte: new Date() }
    });

    if (userPlans.length === 0) {
      return [];
    }

    const user = await User.findById(userId);
    const allMatches = [];

    // Find matches for each travel plan
    for (const plan of userPlans) {
      const matches = await this.findMatches(plan, user, { limit: 5 });
      
      matches.forEach(match => {
        allMatches.push({
          ...match,
          userTravelPlan: plan
        });
      });
    }

    // Remove duplicates (same user might match multiple plans)
    const uniqueMatches = [];
    const seenUsers = new Set();

    for (const match of allMatches) {
      const matchUserId = match.user._id.toString();
      if (!seenUsers.has(matchUserId)) {
        seenUsers.add(matchUserId);
        uniqueMatches.push(match);
      }
    }

    // Sort by compatibility score
    uniqueMatches.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    return uniqueMatches.slice(0, limit);
  }
}

module.exports = MatchingService;
