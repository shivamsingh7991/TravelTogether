import api from './api';

/**
 * Travel Plan Service
 * Handles all travel plan-related API calls
 */
const travelPlanService = {
  /**
   * Create a new travel plan
   * @param {Object} planData
   */
  create: async (planData) => {
    const response = await api.post('/travel-plans', planData);
    return response.data;
  },

  /**
   * Get user's travel plans
   * @param {Object} params - { page, limit, status }
   */
  getUserPlans: async (params = {}) => {
    const response = await api.get('/travel-plans', { params });
    return response.data;
  },

  /**
   * Get travel plan by ID
   * @param {string} planId
   */
  getById: async (planId) => {
    const response = await api.get(`/travel-plans/${planId}`);
    return response.data;
  },

  /**
   * Update travel plan
   * @param {string} planId
   * @param {Object} planData
   */
  update: async (planId, planData) => {
    const response = await api.put(`/travel-plans/${planId}`, planData);
    return response.data;
  },

  /**
   * Delete travel plan
   * @param {string} planId
   */
  delete: async (planId) => {
    const response = await api.delete(`/travel-plans/${planId}`);
    return response.data;
  },

  /**
   * Cancel travel plan
   * @param {string} planId
   */
  cancel: async (planId) => {
    const response = await api.put(`/travel-plans/${planId}/cancel`);
    return response.data;
  },

  /**
   * Search public travel plans
   * @param {Object} params - Search filters
   */
  search: async (params = {}) => {
    const response = await api.get('/travel-plans/search', { params });
    return response.data;
  },

  /**
   * Get upcoming travel plans
   */
  getUpcoming: async () => {
    const response = await api.get('/travel-plans/upcoming');
    return response.data;
  }
};

export default travelPlanService;
