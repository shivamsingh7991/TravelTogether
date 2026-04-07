/**
 * Models Index
 * Export all models from a single file for easier imports
 */

const User = require('./User');
const TravelPlan = require('./TravelPlan');
const Match = require('./Match');
const Chat = require('./Chat');

module.exports = {
  User,
  TravelPlan,
  Match,
  Chat
};
