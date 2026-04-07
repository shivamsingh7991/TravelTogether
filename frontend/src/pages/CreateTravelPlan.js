import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import travelPlanService from '../services/travelPlanService';
import toast from 'react-hot-toast';

const PREFERENCE_OPTIONS = [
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

const CreateTravelPlan = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    destination: {
      name: '',
      city: '',
      state: '',
      country: ''
    },
    startDate: '',
    endDate: '',
    budget: {
      min: 10000,
      max: 50000,
      currency: 'INR'
    },
    travelType: 'group',
    groupSize: {
      min: 2,
      max: 5
    },
    preferences: [],
    accommodationType: 'any',
    description: '',
    activities: [],
    companionPreferences: {
      ageRange: {
        min: 18,
        max: 60
      },
      gender: 'any'
    },
    isPublic: true
  });
  const [newActivity, setNewActivity] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.includes('.')) {
      const parts = name.split('.');
      if (parts.length === 2) {
        setFormData(prev => ({
          ...prev,
          [parts[0]]: {
            ...prev[parts[0]],
            [parts[1]]: type === 'number' ? Number(value) : value
          }
        }));
      } else if (parts.length === 3) {
        setFormData(prev => ({
          ...prev,
          [parts[0]]: {
            ...prev[parts[0]],
            [parts[1]]: {
              ...prev[parts[0]][parts[1]],
              [parts[2]]: type === 'number' ? Number(value) : value
            }
          }
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : (type === 'number' ? Number(value) : value)
      }));
    }
  };

  const handlePreferenceToggle = (preference) => {
    setFormData(prev => ({
      ...prev,
      preferences: prev.preferences.includes(preference)
        ? prev.preferences.filter(p => p !== preference)
        : [...prev.preferences, preference]
    }));
  };

  const handleAddActivity = () => {
    if (newActivity.trim() && !formData.activities.includes(newActivity.trim())) {
      setFormData(prev => ({
        ...prev,
        activities: [...prev.activities, newActivity.trim()]
      }));
      setNewActivity('');
    }
  };

  const handleRemoveActivity = (activity) => {
    setFormData(prev => ({
      ...prev,
      activities: prev.activities.filter(a => a !== activity)
    }));
  };

  const validateForm = () => {
    if (!formData.destination.name.trim()) {
      toast.error('Destination name is required');
      return false;
    }
    if (!formData.destination.country.trim()) {
      toast.error('Country is required');
      return false;
    }
    if (!formData.startDate) {
      toast.error('Start date is required');
      return false;
    }
    if (!formData.endDate) {
      toast.error('End date is required');
      return false;
    }
    if (new Date(formData.startDate) >= new Date(formData.endDate)) {
      toast.error('End date must be after start date');
      return false;
    }
    if (new Date(formData.startDate) < new Date()) {
      toast.error('Start date cannot be in the past');
      return false;
    }
    if (formData.budget.min > formData.budget.max) {
      toast.error('Minimum budget cannot exceed maximum budget');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      await travelPlanService.create(formData);
      toast.success('Travel plan created successfully!');
      navigate('/travel-plans');
    } catch (error) {
      toast.error(error.message || 'Failed to create travel plan');
    } finally {
      setLoading(false);
    }
  };

  // Get tomorrow's date for min date input
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Create Travel Plan
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Plan your trip and find companions who match your preferences
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Destination */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              📍 Destination
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Destination Name *
                </label>
                <input
                  type="text"
                  name="destination.name"
                  value={formData.destination.name}
                  onChange={handleChange}
                  required
                  className="input"
                  placeholder="e.g., Ladakh, Goa, Thailand"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  City
                </label>
                <input
                  type="text"
                  name="destination.city"
                  value={formData.destination.city}
                  onChange={handleChange}
                  className="input"
                  placeholder="e.g., Leh, Panaji"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  State/Province
                </label>
                <input
                  type="text"
                  name="destination.state"
                  value={formData.destination.state}
                  onChange={handleChange}
                  className="input"
                  placeholder="e.g., Ladakh, Goa"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Country *
                </label>
                <input
                  type="text"
                  name="destination.country"
                  value={formData.destination.country}
                  onChange={handleChange}
                  required
                  className="input"
                  placeholder="e.g., India, Thailand"
                />
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              📅 Travel Dates
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  min={minDate}
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  min={formData.startDate || minDate}
                  required
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Budget */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              💰 Budget (INR)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Minimum Budget *
                </label>
                <input
                  type="number"
                  name="budget.min"
                  value={formData.budget.min}
                  onChange={handleChange}
                  min="0"
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Maximum Budget *
                </label>
                <input
                  type="number"
                  name="budget.max"
                  value={formData.budget.max}
                  onChange={handleChange}
                  min="0"
                  required
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Travel Type */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              🚶 Travel Type
            </h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, travelType: 'group' }))}
                className={`p-4 rounded-lg border-2 transition-all ${
                  formData.travelType === 'group'
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                    : 'border-gray-200 dark:border-gray-700'
                }`}
              >
                <div className="text-2xl mb-2">👥</div>
                <p className="font-medium text-gray-900 dark:text-white">Group Travel</p>
                <p className="text-sm text-gray-500">Looking for companions</p>
              </button>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, travelType: 'solo' }))}
                className={`p-4 rounded-lg border-2 transition-all ${
                  formData.travelType === 'solo'
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                    : 'border-gray-200 dark:border-gray-700'
                }`}
              >
                <div className="text-2xl mb-2">🧍</div>
                <p className="font-medium text-gray-900 dark:text-white">Solo Travel</p>
                <p className="text-sm text-gray-500">Traveling alone</p>
              </button>
            </div>

            {formData.travelType === 'group' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Min Group Size
                  </label>
                  <input
                    type="number"
                    name="groupSize.min"
                    value={formData.groupSize.min}
                    onChange={handleChange}
                    min="2"
                    max="20"
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Max Group Size
                  </label>
                  <input
                    type="number"
                    name="groupSize.max"
                    value={formData.groupSize.max}
                    onChange={handleChange}
                    min="2"
                    max="20"
                    className="input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Preferences */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              ❤️ Travel Preferences
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Select what kind of travel experience you're looking for
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {PREFERENCE_OPTIONS.map((pref) => (
                <button
                  key={pref.value}
                  type="button"
                  onClick={() => handlePreferenceToggle(pref.value)}
                  className={`p-3 rounded-lg border-2 transition-all text-left ${
                    formData.preferences.includes(pref.value)
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                  }`}
                >
                  <span className="text-xl">{pref.icon}</span>
                  <p className="text-sm font-medium text-gray-900 dark:text-white mt-1">
                    {pref.label}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Activities */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              🎯 Planned Activities
            </h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newActivity}
                onChange={(e) => setNewActivity(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddActivity())}
                className="input flex-1"
                placeholder="Add an activity..."
              />
              <button
                type="button"
                onClick={handleAddActivity}
                className="btn btn-primary"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.activities.map((activity, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200"
                >
                  {activity}
                  <button
                    type="button"
                    onClick={() => handleRemoveActivity(activity)}
                    className="ml-2 text-primary-600 hover:text-primary-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              📝 Description
            </h2>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              className="input"
              placeholder="Tell potential companions more about your trip plans..."
              maxLength={1000}
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.description.length}/1000 characters
            </p>
          </div>

          {/* Companion Preferences */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              👥 Companion Preferences
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Preferred Gender
                </label>
                <select
                  name="companionPreferences.gender"
                  value={formData.companionPreferences.gender}
                  onChange={handleChange}
                  className="input"
                >
                  <option value="any">Any</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Min Age
                </label>
                <input
                  type="number"
                  name="companionPreferences.ageRange.min"
                  value={formData.companionPreferences.ageRange.min}
                  onChange={handleChange}
                  min="18"
                  max="100"
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Max Age
                </label>
                <input
                  type="number"
                  name="companionPreferences.ageRange.max"
                  value={formData.companionPreferences.ageRange.max}
                  onChange={handleChange}
                  min="18"
                  max="100"
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Visibility */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  🌍 Public Visibility
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Make this plan visible to other travelers
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="isPublic"
                  checked={formData.isPublic}
                  onChange={handleChange}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/travel-plans')}
              className="btn btn-secondary px-8 py-3"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary px-8 py-3"
            >
              {loading ? <LoadingSpinner size="sm" /> : 'Create Travel Plan'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default CreateTravelPlan;
