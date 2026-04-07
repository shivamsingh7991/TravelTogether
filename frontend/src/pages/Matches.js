import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import matchService from '../services/matchService';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Matches = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [matches, setMatches] = useState([]);
  const [filter, setFilter] = useState({
    status: searchParams.get('status') || 'all',
    type: searchParams.get('type') || 'all'
  });

  useEffect(() => {
    fetchMatches();
  }, [filter]);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.status !== 'all') params.status = filter.status;
      if (filter.type !== 'all') params.type = filter.type;
      
      const response = await matchService.getUserMatches(params);
      setMatches(response.matches || []);
    } catch (error) {
      toast.error('Failed to fetch matches');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (matchId) => {
    setActionLoading(matchId);
    try {
      await matchService.accept(matchId);
      toast.success('Match accepted! You can now chat with your travel companion.');
      fetchMatches();
    } catch (error) {
      toast.error(error.message || 'Failed to accept match');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (matchId) => {
    setActionLoading(matchId);
    try {
      await matchService.reject(matchId);
      toast.success('Match request rejected');
      fetchMatches();
    } catch (error) {
      toast.error(error.message || 'Failed to reject match');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnmatch = async (matchId) => {
    if (!window.confirm('Are you sure you want to unmatch? This cannot be undone.')) {
      return;
    }
    
    setActionLoading(matchId);
    try {
      await matchService.unmatch(matchId);
      toast.success('Successfully unmatched');
      fetchMatches();
    } catch (error) {
      toast.error(error.message || 'Failed to unmatch');
    } finally {
      setActionLoading(null);
    }
  };

  const getOtherUser = (match) => {
    return match.users?.find(u => u._id !== user?._id);
  };

  const isReceiver = (match) => {
    return match.initiatedBy !== user?._id;
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { class: 'badge-warning', text: 'Pending' },
      accepted: { class: 'badge-success', text: 'Accepted' },
      rejected: { class: 'badge-danger', text: 'Rejected' },
      unmatched: { class: 'badge-danger', text: 'Unmatched' }
    };
    return badges[status] || { class: 'badge-primary', text: status };
  };

  const handleFilterChange = (key, value) => {
    setFilter(prev => ({ ...prev, [key]: value }));
    if (value !== 'all') {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
  };

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Your Matches
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              View and manage your travel companion requests
            </p>
          </div>
          <Link to="/find-matches" className="btn btn-primary mt-4 sm:mt-0">
            Find More Matches
          </Link>
        </div>

        {/* Filters */}
        <div className="card mb-8">
          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <select
                value={filter.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="input w-40"
              >
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Type
              </label>
              <select
                value={filter.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="input w-40"
              >
                <option value="all">All</option>
                <option value="sent">Sent by me</option>
                <option value="received">Received</option>
              </select>
            </div>
          </div>
        </div>

        {/* Matches List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : matches.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">🤝</div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Matches Found
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {filter.status !== 'all' || filter.type !== 'all'
                ? 'Try adjusting your filters to see more results.'
                : "You haven't connected with any travel companions yet."}
            </p>
            <Link to="/find-matches" className="btn btn-primary">
              Find Companions
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {matches.map((match) => {
              const otherUser = getOtherUser(match);
              const statusBadge = getStatusBadge(match.status);
              const isReceivedRequest = isReceiver(match);
              
              return (
                <div key={match._id} className="card">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    {/* User Info */}
                    <div className="flex items-center mb-4 md:mb-0">
                      <div className="w-16 h-16 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-2xl font-medium">
                        {otherUser?.name?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {otherUser?.name}
                          </h3>
                          <span className={`badge ${statusBadge.class}`}>
                            {statusBadge.text}
                          </span>
                          {isReceivedRequest && match.status === 'pending' && (
                            <span className="badge bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                              New Request
                            </span>
                          )}
                        </div>
                        <div className="flex items-center mt-1 text-sm text-gray-600 dark:text-gray-400">
                          <span className={`w-2 h-2 rounded-full mr-2 ${otherUser?.isOnline ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                          {otherUser?.isOnline ? 'Online' : 
                            otherUser?.lastSeen ? `Last seen ${format(new Date(otherUser.lastSeen), 'MMM d, h:mm a')}` : 'Offline'
                          }
                        </div>
                        <div className="flex items-center mt-1 text-sm">
                          <span className="text-primary-600 dark:text-primary-400 font-medium">
                            {match.compatibilityScore}% compatible
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Travel Plan Info */}
                    <div className="flex-1 md:mx-8 mb-4 md:mb-0">
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {match.travelPlans?.receiver?.destination?.name || 'Unknown destination'}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {match.travelPlans?.receiver?.startDate && (
                            <>
                              {format(new Date(match.travelPlans.receiver.startDate), 'MMM d')} - 
                              {format(new Date(match.travelPlans.receiver.endDate), 'MMM d, yyyy')}
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2">
                      {match.status === 'pending' && isReceivedRequest && (
                        <>
                          <button
                            onClick={() => handleAccept(match._id)}
                            disabled={actionLoading === match._id}
                            className="btn btn-primary"
                          >
                            {actionLoading === match._id ? (
                              <LoadingSpinner size="sm" />
                            ) : (
                              '✓ Accept'
                            )}
                          </button>
                          <button
                            onClick={() => handleReject(match._id)}
                            disabled={actionLoading === match._id}
                            className="btn btn-danger"
                          >
                            ✗ Reject
                          </button>
                        </>
                      )}
                      
                      {match.status === 'pending' && !isReceivedRequest && (
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          Waiting for response...
                        </span>
                      )}
                      
                      {match.status === 'accepted' && (
                        <>
                          <Link
                            to={`/chat/${match._id}`}
                            className="btn btn-primary"
                          >
                            💬 Chat
                          </Link>
                          <button
                            onClick={() => handleUnmatch(match._id)}
                            disabled={actionLoading === match._id}
                            className="btn btn-secondary text-red-600 hover:bg-red-50"
                          >
                            Unmatch
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default Matches;
