import api from './api';

/**
 * User Service
 * Handles all user-related API calls
 */
const userService = {
  /**
   * Get current user's profile
   */
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  /**
   * Update user profile
   * @param {Object} profileData - Profile fields to update
   */
  updateProfile: async (profileData) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },

  /**
   * Get user by ID
   * @param {string} userId
   */
  getUserById: async (userId) => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  /**
   * Block a user
   * @param {string} userId
   */
  blockUser: async (userId) => {
    const response = await api.post(`/users/block/${userId}`);
    return response.data;
  },

  /**
   * Unblock a user
   * @param {string} userId
   */
  unblockUser: async (userId) => {
    const response = await api.delete(`/users/block/${userId}`);
    return response.data;
  },

  /**
   * Get blocked users list
   */
  getBlockedUsers: async () => {
    const response = await api.get('/users/blocked');
    return response.data;
  },

  /**
   * Report a user
   * @param {string} userId
   * @param {string} reason
   */
  reportUser: async (userId, reason) => {
    const response = await api.post(`/users/report/${userId}`, { reason });
    return response.data;
  },

  /**
   * Deactivate account
   */
  deactivateAccount: async () => {
    const response = await api.put('/users/deactivate');
    return response.data;
  }
};

export default userService;
