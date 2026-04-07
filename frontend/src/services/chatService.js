import api from './api';

/**
 * Chat Service
 * Handles all chat-related API calls
 */
const chatService = {
  /**
   * Get all user chats
   */
  getUserChats: async () => {
    const response = await api.get('/chat');
    return response.data;
  },

  /**
   * Get chat messages for a match
   * @param {string} matchId
   * @param {Object} params - { page, limit }
   */
  getMessages: async (matchId, params = {}) => {
    const response = await api.get(`/chat/${matchId}`, { params });
    return response.data;
  },

  /**
   * Send a message
   * @param {string} matchId
   * @param {string} content
   * @param {string} messageType
   */
  sendMessage: async (matchId, content, messageType = 'text') => {
    const response = await api.post(`/chat/${matchId}`, {
      content,
      messageType
    });
    return response.data;
  },

  /**
   * Mark messages as read
   * @param {string} matchId
   */
  markAsRead: async (matchId) => {
    const response = await api.put(`/chat/${matchId}/read`);
    return response.data;
  },

  /**
   * Delete a message
   * @param {string} matchId
   * @param {string} messageId
   */
  deleteMessage: async (matchId, messageId) => {
    const response = await api.delete(`/chat/${matchId}/message/${messageId}`);
    return response.data;
  },

  /**
   * Get total unread count
   */
  getUnreadCount: async () => {
    const response = await api.get('/chat/unread-count');
    return response.data;
  }
};

export default chatService;
