const express = require('express');
const router = express.Router();
const {
  createTravelPlan,
  getUserTravelPlans,
  getTravelPlanById,
  updateTravelPlan,
  deleteTravelPlan,
  cancelTravelPlan,
  searchTravelPlans,
  getUpcomingPlans
} = require('../controllers/travelPlan.controller');
const { protect } = require('../middleware/auth');
const { 
  validateTravelPlan, 
  validateTravelPlanUpdate, 
  validateObjectId 
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Search public travel plans
router.get('/search', searchTravelPlans);

// Get upcoming plans
router.get('/upcoming', getUpcomingPlans);

// CRUD operations
router.post('/', validateTravelPlan, createTravelPlan);
router.get('/', getUserTravelPlans);
router.get('/:id', validateObjectId('id'), getTravelPlanById);
router.put('/:id', validateObjectId('id'), validateTravelPlanUpdate, updateTravelPlan);
router.delete('/:id', validateObjectId('id'), deleteTravelPlan);

// Cancel travel plan
router.put('/:id/cancel', validateObjectId('id'), cancelTravelPlan);

module.exports = router;
