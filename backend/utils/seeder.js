/**
 * Database Seeder
 * Creates sample data for testing
 * Run with: npm run seed
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const TravelPlan = require('../models/TravelPlan');
const Match = require('../models/Match');
const Chat = require('../models/Chat');

dotenv.config();

// Sample users data
const users = [
  {
    email: 'john@example.com',
    password: 'Password123',
    name: 'John Smith',
    age: 28,
    gender: 'male',
    location: { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
    bio: 'Adventure enthusiast and mountain lover. Always looking for new hiking trails!',
    interests: ['adventure', 'trekking', 'photography', 'mountains'],
    travelStyle: 'mid_range',
    preferredDestinations: ['Himalayas', 'Ladakh', 'Manali'],
    isEmailVerified: true
  },
  {
    email: 'priya@example.com',
    password: 'Password123',
    name: 'Priya Sharma',
    age: 25,
    gender: 'female',
    location: { city: 'Delhi', state: 'Delhi', country: 'India' },
    bio: 'Solo traveler exploring spiritual India. Love meeting new people!',
    interests: ['religious', 'cultural', 'food', 'historical'],
    travelStyle: 'budget',
    preferredDestinations: ['Varanasi', 'Rishikesh', 'Haridwar'],
    isEmailVerified: true
  },
  {
    email: 'rahul@example.com',
    password: 'Password123',
    name: 'Rahul Verma',
    age: 30,
    gender: 'male',
    location: { city: 'Bangalore', state: 'Karnataka', country: 'India' },
    bio: 'Tech professional who loves beach vacations and water sports.',
    interests: ['beach', 'water_sports', 'nightlife', 'city'],
    travelStyle: 'luxury',
    preferredDestinations: ['Goa', 'Thailand', 'Bali'],
    isEmailVerified: true
  },
  {
    email: 'neha@example.com',
    password: 'Password123',
    name: 'Neha Patel',
    age: 27,
    gender: 'female',
    location: { city: 'Ahmedabad', state: 'Gujarat', country: 'India' },
    bio: 'Nature photographer seeking travel companions for wildlife safaris.',
    interests: ['wildlife', 'photography', 'nature', 'adventure'],
    travelStyle: 'mid_range',
    preferredDestinations: ['Ranthambore', 'Jim Corbett', 'Kerala'],
    isEmailVerified: true
  },
  {
    email: 'amit@example.com',
    password: 'Password123',
    name: 'Amit Kumar',
    age: 32,
    gender: 'male',
    location: { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
    bio: 'Foodie and culture enthusiast. Love exploring local cuisines!',
    interests: ['food', 'cultural', 'historical', 'city'],
    travelStyle: 'mid_range',
    preferredDestinations: ['Rajasthan', 'Kerala', 'Kolkata'],
    isEmailVerified: true
  }
];

// Function to create travel plans for users
const createTravelPlans = async (userIds) => {
  const now = new Date();
  const plans = [
    {
      user: userIds[0],
      destination: { name: 'Ladakh', city: 'Leh', state: 'Ladakh', country: 'India' },
      startDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      endDate: new Date(now.getTime() + 40 * 24 * 60 * 60 * 1000),
      budget: { min: 30000, max: 50000, currency: 'INR' },
      travelType: 'group',
      preferences: ['adventure', 'photography', 'mountains', 'trekking'],
      description: 'Looking for travel companions for an epic Ladakh road trip!',
      activities: ['Pangong Lake', 'Nubra Valley', 'Khardung La Pass']
    },
    {
      user: userIds[1],
      destination: { name: 'Rishikesh', city: 'Rishikesh', state: 'Uttarakhand', country: 'India' },
      startDate: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
      budget: { min: 10000, max: 20000, currency: 'INR' },
      travelType: 'group',
      preferences: ['religious', 'adventure', 'nature'],
      description: 'Spiritual journey with some adventure activities.',
      activities: ['Rafting', 'Yoga', 'Temple visits', 'Cafe hopping']
    },
    {
      user: userIds[2],
      destination: { name: 'Goa', city: 'North Goa', state: 'Goa', country: 'India' },
      startDate: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000),
      budget: { min: 40000, max: 70000, currency: 'INR' },
      travelType: 'group',
      preferences: ['beach', 'water_sports', 'nightlife'],
      description: 'Beach vacation with water sports and great nightlife!',
      activities: ['Parasailing', 'Scuba diving', 'Beach parties']
    },
    {
      user: userIds[3],
      destination: { name: 'Ranthambore', city: 'Sawai Madhopur', state: 'Rajasthan', country: 'India' },
      startDate: new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      budget: { min: 25000, max: 40000, currency: 'INR' },
      travelType: 'group',
      preferences: ['wildlife', 'photography', 'nature'],
      description: 'Wildlife safari trip - hoping to spot tigers!',
      activities: ['Safari', 'Bird watching', 'Photography sessions']
    },
    {
      user: userIds[4],
      destination: { name: 'Jaipur', city: 'Jaipur', state: 'Rajasthan', country: 'India' },
      startDate: new Date(now.getTime() + 35 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 42 * 24 * 60 * 60 * 1000),
      budget: { min: 20000, max: 35000, currency: 'INR' },
      travelType: 'group',
      preferences: ['cultural', 'historical', 'food'],
      description: 'Exploring the Pink City and its culinary delights!',
      activities: ['Palace tours', 'Street food tour', 'Traditional dinner']
    },
    // Additional plans for more matching opportunities
    {
      user: userIds[0],
      destination: { name: 'Rishikesh', city: 'Rishikesh', state: 'Uttarakhand', country: 'India' },
      startDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 19 * 24 * 60 * 60 * 1000),
      budget: { min: 15000, max: 25000, currency: 'INR' },
      travelType: 'group',
      preferences: ['adventure', 'trekking', 'nature'],
      description: 'Adventure trip to Rishikesh with rafting and trekking.',
      activities: ['Rafting', 'Bungee jumping', 'Camping']
    },
    {
      user: userIds[2],
      destination: { name: 'Thailand', city: 'Bangkok', state: '', country: 'Thailand' },
      startDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 52 * 24 * 60 * 60 * 1000),
      budget: { min: 60000, max: 100000, currency: 'INR' },
      travelType: 'group',
      preferences: ['beach', 'nightlife', 'food', 'city'],
      description: 'International trip to Thailand - beaches and city life!',
      activities: ['Island hopping', 'Thai massage', 'Nightlife', 'Street food']
    }
  ];

  return await TravelPlan.insertMany(plans);
};

// Main seeder function
const seedDatabase = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await TravelPlan.deleteMany({});
    await Match.deleteMany({});
    await Chat.deleteMany({});

    // Create users
    console.log('Creating users...');
    const createdUsers = await User.create(users);
    console.log(`Created ${createdUsers.length} users`);

    // Create travel plans
    console.log('Creating travel plans...');
    const userIds = createdUsers.map(user => user._id);
    const createdPlans = await createTravelPlans(userIds);
    console.log(`Created ${createdPlans.length} travel plans`);

    console.log('\n========================================');
    console.log('Database seeded successfully!');
    console.log('========================================\n');
    console.log('Test Accounts:');
    console.log('----------------------------------------');
    users.forEach(user => {
      console.log(`Email: ${user.email}`);
      console.log(`Password: ${user.password}`);
      console.log('----------------------------------------');
    });

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run seeder
seedDatabase();
