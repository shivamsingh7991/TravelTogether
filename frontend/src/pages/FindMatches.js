import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import matchService from '../services/matchService';
import travelPlanService from '../services/travelPlanService';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const FindMatches = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const planId = searchParams.get('planId');

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(null);
  const [matches, setMatches] = useState([]);
  const [userPlans, setUserPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(planId || '');

  useEffect(() => {
    const fetchUserPlans = async () => {
      try {
        const response = await travelPlanService.getUserPlans({ status: 'active' });
        setUserPlans(response.travelPlans || []);
        
        if (response.travelPlans?.length > 0 && !selectedPlan) {
          setSelectedPlan(response.travelPlans[0]._id);
        }
      } catch (error) {
        toast.error('Failed to fetch your travel plans');
      }
    };
    fetchUserPlans();
  }, []);

  useEffect(() => {
    if (selectedPlan) {
      fetchMatches();
    }
  }, [selectedPlan]);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const response = await matchService.findMatches({ travelPlanId: selectedPlan });
      setMatches(response.matches || []);
    } catch (error) {
      toast.error('Failed to find matches');
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (match) => {
    setSending(match.travelPlan._id);
    try {
      await matchService.sendRequest(selectedPlan, match.travelPlan._id);
      toast.success('Match request sent!');
      // Remove from matches list
      setMatches(matches.filter(m => m.travelPlan._id !== match.travelPlan._id));
    } catch (error) {
      toast.error(error.message || 'Failed to send request');
    } finally {
      setSending(null);
    }
  };

  const getCompatibilityColor = (score) => {
    if (score >= 75) return 'text-green-500';
    if (score >= 50) return 'text-yellow-500';
    return 'text-orange-500';
  };

  if (userPlans.length === 0 && !loading) {
    return (
      <>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">📅</div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              Create a Travel Plan First
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              You need to create a travel plan before finding matching companions.
            </p>
            <Link to="/travel-plans/create" className="btn btn-primary">
              Create Travel Plan
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Find Travel Companions
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Discover travelers who match your plans and preferences
          </p>
        </div>

        {/* Plan Selector */}
        <div className="card mb-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Select Your Travel Plan
          </h2>
          <select
            value={selectedPlan}
            onChange={(e) => setSelectedPlan(e.target.value)}
            className="input max-w-md"
          >
            {userPlans.map((plan) => (
              <option key={plan._id} value={plan._id}>
                {plan.destination?.name} - {format(new Date(plan.startDate), 'MMM d, yyyy')}
              </option>
            ))}
          </select>
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : matches.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Matches Found
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              We couldn't find any matching travelers for this plan. Try adjusting your travel dates or preferences.
            </p>
            <Link to="/travel-plans/create" className="btn btn-primary">
              Create Another Plan
            </Link>
          </div>
        ) : (
          <>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Found {matches.length} potential travel companion{matches.length > 1 ? 's' : ''}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matches.map((match) => (
                <div key={match.travelPlan._id} className="card hover:shadow-lg transition-shadow">
                  {/* User Info */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-14 h-14 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-xl font-medium">
                        {match.user?.name?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <div className="ml-3">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {match.user?.name}
                        </h3>
                        <div className="flex items-center text-sm text-gray-500">
                          {match.user?.age && <span>{match.user.age} years</span>}
                          {match.user?.gender && (
                            <>
                              <span className="mx-1">•</span>
                              <span className="capitalize">{match.user.gender}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={`w-3 h-3 rounded-full ${match.user?.isOnline ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  </div>

                  {/* Compatibility Score */}
                  <div className="flex items-center justify-between mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Compatibility</span>
                    <span className={`text-2xl font-bold ${getCompatibilityColor(match.compatibilityScore)}`}>
                      {match.compatibilityScore}%
                    </span>
                  </div>

                  {/* Score Breakdown */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">📍 Destination</span>
                      <span className="font-medium">{match.scoreBreakdown?.destinationScore || 0}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">📅 Date Overlap</span>
                      <span className="font-medium">{match.scoreBreakdown?.dateOverlapScore || 0}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">💰 Budget Match</span>
                      <span className="font-medium">{match.scoreBreakdown?.budgetScore || 0}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">❤️ Shared Interests</span>
                      <span className="font-medium">{match.scoreBreakdown?.interestScore || 0}%</span>
                    </div>
                  </div>

                  {/* Travel Plan Details */}
                  <div className="border-t dark:border-gray-700 pt-4 mb-4">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                      {match.travelPlan?.destination?.name}
                    </h4>
                    <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                      <p>
                        📅 {format(new Date(match.travelPlan?.startDate), 'MMM d')} - {format(new Date(match.travelPlan?.endDate), 'MMM d, yyyy')}
                      </p>
                      <p>
                        💰 ₹{match.travelPlan?.budget?.min?.toLocaleString()} - ₹{match.travelPlan?.budget?.max?.toLocaleString()}
                      </p>
                    </div>
                    {match.travelPlan?.preferences?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {match.travelPlan.preferences.slice(0, 4).map((pref, index) => (
                          <span key={index} className="badge badge-primary text-xs">
                            {pref}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* User Interests */}
                  {match.user?.interests?.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Interests:</p>
                      <div className="flex flex-wrap gap-1">
                        {match.user.interests.slice(0, 5).map((interest, index) => (
                          <span key={index} className="badge badge-success text-xs">
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSendRequest(match)}
                      disabled={sending === match.travelPlan._id}
                      className="flex-1 btn btn-primary"
                    >
                      {sending === match.travelPlan._id ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        '✨ Send Request'
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default FindMatches;
