import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import travelPlanService from '../services/travelPlanService';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const TravelPlans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchPlans();
  }, [filter]);

  const fetchPlans = async () => {
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await travelPlanService.getUserPlans(params);
      setPlans(response.travelPlans || []);
    } catch (error) {
      toast.error('Failed to fetch travel plans');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (planId) => {
    try {
      await travelPlanService.delete(planId);
      setPlans(plans.filter(p => p._id !== planId));
      toast.success('Travel plan deleted');
      setDeleteConfirm(null);
    } catch (error) {
      toast.error(error.message || 'Failed to delete travel plan');
    }
  };

  const handleCancel = async (planId) => {
    try {
      await travelPlanService.cancel(planId);
      setPlans(plans.map(p => p._id === planId ? { ...p, status: 'cancelled' } : p));
      toast.success('Travel plan cancelled');
    } catch (error) {
      toast.error(error.message || 'Failed to cancel travel plan');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      active: 'badge-success',
      matched: 'badge-primary',
      completed: 'badge-warning',
      cancelled: 'badge-danger'
    };
    return colors[status] || 'badge-primary';
  };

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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              My Travel Plans
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your travel plans and find companions
            </p>
          </div>
          <Link to="/travel-plans/create" className="btn btn-primary mt-4 sm:mt-0">
            + Create New Plan
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {['all', 'active', 'matched', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === status
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Plans List */}
        {plans.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">🗺️</div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Travel Plans Found
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {filter === 'all'
                ? "You haven't created any travel plans yet."
                : `You don't have any ${filter} travel plans.`}
            </p>
            <Link to="/travel-plans/create" className="btn btn-primary">
              Create Your First Plan
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div key={plan._id} className="card hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {plan.destination?.name}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {plan.destination?.country}
                    </p>
                  </div>
                  <span className={`badge ${getStatusColor(plan.status)}`}>
                    {plan.status}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {format(new Date(plan.startDate), 'MMM d')} - {format(new Date(plan.endDate), 'MMM d, yyyy')}
                  </div>
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    ₹{plan.budget?.min?.toLocaleString()} - ₹{plan.budget?.max?.toLocaleString()}
                  </div>
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {plan.travelType === 'group' ? 'Group Travel' : 'Solo Travel'}
                  </div>
                </div>

                {plan.preferences && plan.preferences.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-4">
                    {plan.preferences.slice(0, 3).map((pref, index) => (
                      <span key={index} className="badge badge-primary text-xs">
                        {pref}
                      </span>
                    ))}
                    {plan.preferences.length > 3 && (
                      <span className="badge badge-primary text-xs">
                        +{plan.preferences.length - 3}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t dark:border-gray-700">
                  <div className="flex space-x-2">
                    {plan.status === 'active' && (
                      <>
                        <Link
                          to={`/travel-plans/edit/${plan._id}`}
                          className="btn btn-secondary text-sm py-1 px-3"
                        >
                          Edit
                        </Link>
                        <Link
                          to={`/find-matches?planId=${plan._id}`}
                          className="btn btn-primary text-sm py-1 px-3"
                        >
                          Find Matches
                        </Link>
                      </>
                    )}
                    {plan.status === 'matched' && (
                      <Link
                        to="/matches?status=accepted"
                        className="btn btn-primary text-sm py-1 px-3"
                      >
                        View Match
                      </Link>
                    )}
                  </div>

                  {plan.status === 'active' && (
                    <div className="relative">
                      <button
                        onClick={() => setDeleteConfirm(plan._id)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>

                      {/* Delete Confirmation */}
                      {deleteConfirm === plan._id && (
                        <div className="absolute right-0 bottom-full mb-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 z-10 w-48">
                          <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                            Delete this plan?
                          </p>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleDelete(plan._id)}
                              className="btn btn-danger text-xs py-1 px-2"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="btn btn-secondary text-xs py-1 px-2"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default TravelPlans;
