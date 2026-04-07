import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import userService from '../services/userService';
import toast from 'react-hot-toast';

const INTEREST_OPTIONS = [
  { value: 'adventure', label: 'Adventure', icon: '🏔️' },
  { value: 'religious', label: 'Religious', icon: '🛕' },
  { value: 'nature', label: 'Nature', icon: '🌿' },
  { value: 'beach', label: 'Beach', icon: '🏖️' },
  { value: 'mountains', label: 'Mountains', icon: '⛰️' },
  { value: 'cultural', label: 'Cultural', icon: '🎭' },
  { value: 'historical', label: 'Historical', icon: '🏛️' },
  { value: 'food', label: 'Food', icon: '🍜' },
  { value: 'photography', label: 'Photography', icon: '📸' },
  { value: 'wildlife', label: 'Wildlife', icon: '🦁' },
  { value: 'city', label: 'City', icon: '🏙️' },
  { value: 'nightlife', label: 'Nightlife', icon: '🎉' },
  { value: 'relaxation', label: 'Relaxation', icon: '🧘' },
  { value: 'trekking', label: 'Trekking', icon: '🥾' },
  { value: 'water_sports', label: 'Water Sports', icon: '🏄' },
  { value: 'winter_sports', label: 'Winter Sports', icon: '⛷️' }
];

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    bio: '',
    location: {
      city: '',
      state: '',
      country: ''
    },
    interests: [],
    travelStyle: 'mid_range',
    preferredDestinations: [],
    travelBudgetRange: {
      min: 10000,
      max: 100000
    }
  });
  const [newDestination, setNewDestination] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        age: user.age || '',
        gender: user.gender || '',
        bio: user.bio || '',
        location: {
          city: user.location?.city || '',
          state: user.location?.state || '',
          country: user.location?.country || ''
        },
        interests: user.interests || [],
        travelStyle: user.travelStyle || 'mid_range',
        preferredDestinations: user.preferredDestinations || [],
        travelBudgetRange: {
          min: user.travelBudgetRange?.min || 10000,
          max: user.travelBudgetRange?.max || 100000
        }
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleAddDestination = () => {
    if (newDestination.trim() && !formData.preferredDestinations.includes(newDestination.trim())) {
      setFormData(prev => ({
        ...prev,
        preferredDestinations: [...prev.preferredDestinations, newDestination.trim()]
      }));
      setNewDestination('');
    }
  };

  const handleRemoveDestination = (destination) => {
    setFormData(prev => ({
      ...prev,
      preferredDestinations: prev.preferredDestinations.filter(d => d !== destination)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await userService.updateProfile(formData);
      updateUser(response.user);
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Edit Profile
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Complete your profile to get better matches
          </p>
        </div>

        {/* Profile Completion */}
        <div className="card mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Profile Completion</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {user?.profileCompletionPercentage || 0}%
              </p>
            </div>
            <div className="w-24 h-24 relative">
              <svg className="w-24 h-24 transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className="text-gray-200 dark:text-gray-700"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${(user?.profileCompletionPercentage || 0) * 2.51} 251`}
                  className="text-primary-500"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl">
                  {(user?.profileCompletionPercentage || 0) >= 100 ? '✅' : '📝'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Basic Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="input"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Age
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  min="18"
                  max="100"
                  className="input"
                  placeholder="25"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Gender
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="input"
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Travel Style
                </label>
                <select
                  name="travelStyle"
                  value={formData.travelStyle}
                  onChange={handleChange}
                  className="input"
                >
                  <option value="budget">Budget</option>
                  <option value="mid_range">Mid-range</option>
                  <option value="luxury">Luxury</option>
                </select>
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Bio
              </label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows="3"
                className="input"
                placeholder="Tell us about yourself and your travel experiences..."
                maxLength={500}
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.bio.length}/500 characters
              </p>
            </div>
          </div>

          {/* Location */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Location
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  City
                </label>
                <input
                  type="text"
                  name="location.city"
                  value={formData.location.city}
                  onChange={handleChange}
                  className="input"
                  placeholder="Mumbai"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  State
                </label>
                <input
                  type="text"
                  name="location.state"
                  value={formData.location.state}
                  onChange={handleChange}
                  className="input"
                  placeholder="Maharashtra"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  name="location.country"
                  value={formData.location.country}
                  onChange={handleChange}
                  className="input"
                  placeholder="India"
                />
              </div>
            </div>
          </div>

          {/* Interests */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Travel Interests
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Select your travel interests to find like-minded companions
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {INTEREST_OPTIONS.map((interest) => (
                <button
                  key={interest.value}
                  type="button"
                  onClick={() => handleInterestToggle(interest.value)}
                  className={`p-3 rounded-lg border-2 transition-all text-left ${
                    formData.interests.includes(interest.value)
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                  }`}
                >
                  <span className="text-xl">{interest.icon}</span>
                  <p className="text-sm font-medium text-gray-900 dark:text-white mt-1">
                    {interest.label}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Preferred Destinations */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Preferred Destinations
            </h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newDestination}
                onChange={(e) => setNewDestination(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddDestination())}
                className="input flex-1"
                placeholder="Add a destination..."
              />
              <button
                type="button"
                onClick={handleAddDestination}
                className="btn btn-primary"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.preferredDestinations.map((destination, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200"
                >
                  {destination}
                  <button
                    type="button"
                    onClick={() => handleRemoveDestination(destination)}
                    className="ml-2 text-primary-600 hover:text-primary-800"
                  >
                    ×
                  </button>
                </span>
              ))}
              {formData.preferredDestinations.length === 0 && (
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  No destinations added yet
                </p>
              )}
            </div>
          </div>

          {/* Budget Range */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Budget Range (INR)
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Minimum Budget
                </label>
                <input
                  type="number"
                  name="travelBudgetRange.min"
                  value={formData.travelBudgetRange.min}
                  onChange={handleChange}
                  min="0"
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Maximum Budget
                </label>
                <input
                  type="number"
                  name="travelBudgetRange.max"
                  value={formData.travelBudgetRange.max}
                  onChange={handleChange}
                  min="0"
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary px-8 py-3"
            >
              {loading ? <LoadingSpinner size="sm" /> : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default Profile;
