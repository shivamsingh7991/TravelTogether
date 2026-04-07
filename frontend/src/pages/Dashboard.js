import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import travelPlanService from '../services/travelPlanService';
import matchService from '../services/matchService';
import { format } from 'date-fns';

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [upcomingPlans, setUpcomingPlans] = useState([]);
  const [recentMatches, setRecentMatches] = useState([]);
  const [stats, setStats] = useState({
    totalPlans: 0,
    activeMatches: 0,
    pendingRequests: 0
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [plansRes, matchesRes, pendingRes] = await Promise.all([
          travelPlanService.getUpcoming(),
          matchService.getUserMatches({ status: 'accepted', limit: 5 }),
          matchService.getPendingCount()
        ]);

        setUpcomingPlans(plansRes.travelPlans || []);
        setRecentMatches(matchesRes.matches || []);
        setStats({
          totalPlans: plansRes.travelPlans?.length || 0,
          activeMatches: matchesRes.matches?.length || 0,
          pendingRequests: pendingRes.count || 0
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Here's what's happening with your travel plans
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card bg-gradient-to-r from-primary-500 to-primary-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80">Upcoming Trips</p>
                <p className="text-3xl font-bold">{stats.totalPlans}</p>
              </div>
              <div className="text-4xl">✈️</div>
            </div>
            <Link to="/travel-plans" className="mt-4 inline-block text-white/80 hover:text-white text-sm">
              View all plans →
            </Link>
          </div>

          <div className="card bg-gradient-to-r from-green-500 to-green-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80">Active Matches</p>
                <p className="text-3xl font-bold">{stats.activeMatches}</p>
              </div>
              <div className="text-4xl">🤝</div>
            </div>
            <Link to="/matches?status=accepted" className="mt-4 inline-block text-white/80 hover:text-white text-sm">
              View matches →
            </Link>
          </div>

          <div className="card bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80">Pending Requests</p>
                <p className="text-3xl font-bold">{stats.pendingRequests}</p>
              </div>
              <div className="text-4xl">⏳</div>
            </div>
            <Link to="/matches?type=received" className="mt-4 inline-block text-white/80 hover:text-white text-sm">
              View requests →
            </Link>
          </div>
        </div>

        {/* Profile Completion */}
        {user?.profileCompletionPercentage < 100 && (
          <div className="card mb-8 border-l-4 border-yellow-400">
            <div className="flex items-start space-x-4">
              <div className="text-2xl">📝</div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  Complete Your Profile
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                  Your profile is {user.profileCompletionPercentage}% complete. 
                  Complete your profile to get better matches!
                </p>
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${user.profileCompletionPercentage}%` }}
                    ></div>
                  </div>
                </div>
                <Link to="/profile" className="btn btn-primary mt-4 text-sm">
                  Complete Profile
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upcoming Travel Plans */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Upcoming Travel Plans
              </h2>
              <Link to="/travel-plans/create" className="btn btn-primary text-sm">
                + New Plan
              </Link>
            </div>

            {upcomingPlans.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">🗺️</div>
                <p className="text-gray-600 dark:text-gray-400">
                  No upcoming travel plans
                </p>
                <Link to="/travel-plans/create" className="btn btn-outline mt-4">
                  Create Your First Plan
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingPlans.map((plan) => (
                  <Link
                    key={plan._id}
                    to={`/travel-plans/edit/${plan._id}`}
                    className="block p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {plan.destination?.name}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {format(new Date(plan.startDate), 'MMM d')} - {format(new Date(plan.endDate), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <span className={`badge ${plan.status === 'matched' ? 'badge-success' : 'badge-primary'}`}>
                        {plan.status}
                      </span>
                    </div>
                    <div className="flex items-center mt-2 text-sm text-gray-600 dark:text-gray-400">
                      <span>₹{plan.budget?.min?.toLocaleString()} - ₹{plan.budget?.max?.toLocaleString()}</span>
                      <span className="mx-2">•</span>
                      <span>{plan.travelType}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Matches */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Your Travel Companions
              </h2>
              <Link to="/find-matches" className="btn btn-primary text-sm">
                Find More
              </Link>
            </div>

            {recentMatches.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">🔍</div>
                <p className="text-gray-600 dark:text-gray-400">
                  No matches yet
                </p>
                <Link to="/find-matches" className="btn btn-outline mt-4">
                  Find Companions
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentMatches.map((match) => {
                  const otherUser = match.users?.find(u => u._id !== user?._id);
                  return (
                    <Link
                      key={match._id}
                      to={`/chat/${match._id}`}
                      className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
                    >
                      <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-medium text-lg">
                        {otherUser?.name?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <div className="ml-4 flex-1">
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {otherUser?.name || 'Unknown'}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {match.compatibilityScore}% compatibility
                        </p>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${otherUser?.isOnline ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              to="/travel-plans/create"
              className="card text-center hover:shadow-lg transition-shadow"
            >
              <div className="text-3xl mb-2">📅</div>
              <p className="font-medium text-gray-900 dark:text-white">Create Plan</p>
            </Link>
            <Link
              to="/find-matches"
              className="card text-center hover:shadow-lg transition-shadow"
            >
              <div className="text-3xl mb-2">🔍</div>
              <p className="font-medium text-gray-900 dark:text-white">Find Matches</p>
            </Link>
            <Link
              to="/chat"
              className="card text-center hover:shadow-lg transition-shadow"
            >
              <div className="text-3xl mb-2">💬</div>
              <p className="font-medium text-gray-900 dark:text-white">Messages</p>
            </Link>
            <Link
              to="/profile"
              className="card text-center hover:shadow-lg transition-shadow"
            >
              <div className="text-3xl mb-2">👤</div>
              <p className="font-medium text-gray-900 dark:text-white">Edit Profile</p>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
