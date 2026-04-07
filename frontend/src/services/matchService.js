import api from './api';

/**
 * Match Service
 * Handles all match-related API calls
 */
const matchService = {
  /**
   * Find matching travel plans
   * @param {Object} params - { travelPlanId, limit }
   */
  findMatches: async (params = {}) => {
    const response = await api.get('/matches/find', { params });
    return response.data;
  },

  /**
   * Send match request
   * @param {string} travelPlanId - User's travel plan ID
   * @param {string} targetTravelPlanId - Target travel plan ID
   */
  sendRequest: async (travelPlanId, targetTravelPlanId) => {
    const response = await api.post('/matches/request', {
      travelPlanId,
      targetTravelPlanId
    });
    return response.data;
  },

  /**
   * Get user's matches
   * @param {Object} params - { status, type, page, limit }
   */
  getUserMatches: async (params = {}) => {
    const response = await api.get('/matches', { params });
    return response.data;
  },

  /**
   * Get match by ID
   * @param {string} matchId
   */
  getById: async (matchId) => {
    const response = await api.get(`/matches/${matchId}`);
    return response.data;
  },

  /**
   * Accept match request
   * @param {string} matchId
   */
  accept: async (matchId) => {
    const response = await api.put(`/matches/${matchId}/accept`);
    return response.data;
  },

  /**
   * Reject match request
   * @param {string} matchId
   */
  reject: async (matchId) => {
    const response = await api.put(`/matches/${matchId}/reject`);
    return response.data;
  },

  /**
   * Unmatch
   * @param {string} matchId
   */
  unmatch: async (matchId) => {
    const response = await api.delete(`/matches/${matchId}`);
    return response.data;
  },

  /**
   * Get pending match count
   */
  getPendingCount: async () => {
    const response = await api.get('/matches/pending-count');
    return response.data;
  }
};

export default matchService;
