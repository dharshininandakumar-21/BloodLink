import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import Navbar  from './components/Layout/Navbar';
import Footer  from './components/Layout/Footer';
import Login    from './components/Auth/Login';
import Register from './components/Auth/Register';

import Home                from './pages/Home';
import DonorDashboard      from './pages/DonorDashboard';
import RequesterDashboard  from './pages/RequesterDashboard';
import EmergencyRequest    from './pages/EmergencyRequest';
import LiveTracking        from './pages/LiveTracking';
import FindDonors          from './pages/FindDonors';
import Profile             from './pages/Profile';
import { PageLoader }      from './components/Common/Loader';

// ── Route Guards ──────────────────────────────
const PrivateRoute = ({ children }) => {
  const { isLoggedIn, loading } = useAuth();
  if (loading) return <PageLoader />;
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

const RoleRoute = ({ role, children }) => {
  const { isLoggedIn, user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (user?.role !== role) {
    return <Navigate to={user?.role === 'donor' ? '/dashboard/donor' : '/dashboard/requester'} replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => {
  const { isLoggedIn, user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (isLoggedIn) return <Navigate to={user?.role === 'donor' ? '/dashboard/donor' : '/dashboard/requester'} replace />;
  return children;
};

// ── App Layout ────────────────────────────────
const AppLayout = ({ children }) => (
  <div className="flex flex-col min-h-screen bg-dark-700">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

// ── Root ──────────────────────────────────────
function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        {/* Public */}
        <Route path="/"            element={<Home />} />
        <Route path="/find-donors" element={<FindDonors />} />
        <Route path="/login"       element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register"    element={<PublicRoute><Register /></PublicRoute>} />

        {/* Private — donor */}
        <Route path="/dashboard/donor" element={<RoleRoute role="donor"><DonorDashboard /></RoleRoute>} />

        {/* Private — requester */}
        <Route path="/dashboard/requester" element={<RoleRoute role="requester"><RequesterDashboard /></RoleRoute>} />
        <Route path="/emergency"           element={<RoleRoute role="requester"><EmergencyRequest /></RoleRoute>} />

        {/* Private — both */}
        <Route path="/tracking/:id" element={<PrivateRoute><LiveTracking /></PrivateRoute>} />
        <Route path="/profile"      element={<PrivateRoute><Profile /></PrivateRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <AppRoutes />
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
