import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';
import PrivateRoute from './components/PrivateRoute';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import TravelPlans from './pages/TravelPlans';
import CreateTravelPlan from './pages/CreateTravelPlan';
import EditTravelPlan from './pages/EditTravelPlan';
import Matches from './pages/Matches';
import FindMatches from './pages/FindMatches';
import Chat from './pages/Chat';
import ChatRoom from './pages/ChatRoom';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <Router>
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: '#363636',
                    color: '#fff',
                  },
                  success: {
                    style: {
                      background: '#10b981',
                    },
                  },
                  error: {
                    style: {
                      background: '#ef4444',
                    },
                  },
                }}
              />
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email/:token" element={<VerifyEmail />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password/:token" element={<ResetPassword />} />

                {/* Protected routes */}
                <Route path="/dashboard" element={
                  <PrivateRoute>
                    <Dashboard />
                  </PrivateRoute>
                } />
                <Route path="/profile" element={
                  <PrivateRoute>
                    <Profile />
                  </PrivateRoute>
                } />
                <Route path="/travel-plans" element={
                  <PrivateRoute>
                    <TravelPlans />
                  </PrivateRoute>
                } />
                <Route path="/travel-plans/create" element={
                  <PrivateRoute>
                    <CreateTravelPlan />
                  </PrivateRoute>
                } />
                <Route path="/travel-plans/edit/:id" element={
                  <PrivateRoute>
                    <EditTravelPlan />
                  </PrivateRoute>
                } />
                <Route path="/matches" element={
                  <PrivateRoute>
                    <Matches />
                  </PrivateRoute>
                } />
                <Route path="/find-matches" element={
                  <PrivateRoute>
                    <FindMatches />
                  </PrivateRoute>
                } />
                <Route path="/chat" element={
                  <PrivateRoute>
                    <Chat />
                  </PrivateRoute>
                } />
                <Route path="/chat/:matchId" element={
                  <PrivateRoute>
                    <ChatRoom />
                  </PrivateRoute>
                } />

                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </Router>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
