import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashPath = user?.role === 'donor' ? '/dashboard/donor' : '/dashboard/requester';
  const isActive = (path) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 bg-dark-700/90 backdrop-blur-xl border-b border-white/[0.07] flex items-center px-6 gap-3">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 font-display font-black text-lg text-dark-50 flex-shrink-0">
        <div className="w-7 h-7 bg-blood-600 rounded-full flex items-center justify-center flex-shrink-0">
          <svg viewBox="0 0 20 20" fill="white" className="w-3.5 h-3.5">
            <path d="M10 2C8 2 5 5 5 9c0 4 5 9 5 9s5-5 5-9c0-4-3-7-5-7zm0 5a2 2 0 110 4 2 2 0 010-4z" />
          </svg>
        </div>
        BloodLink
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex items-center gap-1 ml-auto">
        {isLoggedIn ? (
          <>
            <div className="flex items-center gap-1.5 text-xs text-dark-100 mr-3">
              <div className="w-1.5 h-1.5 rounded-full bg-blood-600 animate-pulse" />
              Live
            </div>
            <Link to={dashPath} className={`text-sm px-3 py-2 rounded-lg transition-all ${isActive(dashPath) ? 'bg-dark-500 text-dark-50' : 'text-dark-100 hover:text-dark-50 hover:bg-dark-500'}`}>
              Dashboard
            </Link>
            <Link to="/find-donors" className={`text-sm px-3 py-2 rounded-lg transition-all ${isActive('/find-donors') ? 'bg-dark-500 text-dark-50' : 'text-dark-100 hover:text-dark-50 hover:bg-dark-500'}`}>
              Find Donors
            </Link>
            {user?.role === 'requester' && (
              <Link to="/emergency" className="text-sm px-3 py-2 rounded-lg text-blood-400 hover:bg-dark-500 transition-all">
                🚨 Request Blood
              </Link>
            )}
            <Link to="/profile" className={`text-sm px-3 py-2 rounded-lg transition-all ${isActive('/profile') ? 'bg-dark-500 text-dark-50' : 'text-dark-100 hover:text-dark-50 hover:bg-dark-500'}`}>
              Profile
            </Link>

            {/* User chip */}
            <div className="flex items-center gap-2 ml-2 bg-dark-500 rounded-lg px-3 py-1.5">
              <div className="w-6 h-6 rounded-full bg-blood-600 flex items-center justify-center text-xs font-bold text-white font-display">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <span className="text-xs text-dark-50 font-medium">{user?.name?.split(' ')[0]}</span>
            </div>

            <button onClick={handleLogout} className="text-sm px-3 py-2 rounded-lg text-dark-200 hover:text-dark-50 hover:bg-dark-500 transition-all ml-1">
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/find-donors" className="text-sm px-3 py-2 rounded-lg text-dark-100 hover:text-dark-50 hover:bg-dark-500 transition-all">
              Find Donors
            </Link>
            <Link to="/login" className="text-sm px-3 py-2 rounded-lg text-dark-100 hover:text-dark-50 hover:bg-dark-500 transition-all">
              Login
            </Link>
            <Link to="/register" className="btn-primary text-sm px-4 py-2 rounded-lg ml-1">
              Register
            </Link>
          </>
        )}
      </div>

      {/* Mobile hamburger */}
      <button onClick={() => setOpen(!open)} className="md:hidden ml-auto text-dark-100 hover:text-dark-50">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {open
            ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>

      {/* Mobile menu */}
      {open && (
        <div className="absolute top-16 left-0 right-0 bg-dark-600 border-b border-white/[0.07] p-4 flex flex-col gap-2 md:hidden">
          {isLoggedIn ? (
            <>
              <Link to={dashPath} className="sidebar-link" onClick={() => setOpen(false)}>Dashboard</Link>
              <Link to="/find-donors" className="sidebar-link" onClick={() => setOpen(false)}>Find Donors</Link>
              {user?.role === 'requester' && <Link to="/emergency" className="sidebar-link text-blood-400" onClick={() => setOpen(false)}>🚨 Request Blood</Link>}
              <Link to="/profile" className="sidebar-link" onClick={() => setOpen(false)}>Profile</Link>
              <button onClick={handleLogout} className="sidebar-link text-left">Logout</button>
            </>
          ) : (
            <>
              <Link to="/find-donors" className="sidebar-link" onClick={() => setOpen(false)}>Find Donors</Link>
              <Link to="/login" className="sidebar-link" onClick={() => setOpen(false)}>Login</Link>
              <Link to="/register" className="sidebar-link text-blood-400" onClick={() => setOpen(false)}>Register</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
