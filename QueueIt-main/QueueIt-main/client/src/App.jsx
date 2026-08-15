import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';

import HomePage from './pages/HomePage.jsx';
import VenueDetailsPage from './pages/VenueDetailsPage.jsx';
import LiveTicketPage from './pages/LiveTicketPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import SuperAdminPage from './pages/SuperAdminPage.jsx';
import UserHistoryPage from './pages/UserHistoryPage.jsx';
import QRJoinPage from './pages/QRJoinPage.jsx';

// Role Protected Route wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export const App = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <div className="min-h-screen flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
            <Navbar />
            
            <main className="flex-grow">
              <Routes>
                {/* Public & Customer Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/venue/:id" element={<VenueDetailsPage />} />
                <Route path="/qr/join/:queueId" element={<QRJoinPage />} />
                <Route path="/ticket/:id" element={<LiveTicketPage />} />
                <Route path="/history" element={<UserHistoryPage />} />

                {/* Admin & Operations Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
                      <AnalyticsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Venues Management & Super Admin */}
                <Route
                  path="/venues/manage"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
                      <SuperAdminPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/superadmin"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
                      <SuperAdminPage />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback Catch-All */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            <Footer />
          </div>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
};

export default App;
