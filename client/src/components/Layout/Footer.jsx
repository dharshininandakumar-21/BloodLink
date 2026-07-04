import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="border-t border-white/[0.07] bg-dark-600 mt-auto">
    <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-2 font-display font-black text-base text-dark-50">
        <div className="w-6 h-6 bg-blood-600 rounded-full flex items-center justify-center">
          <svg viewBox="0 0 20 20" fill="white" className="w-3 h-3">
            <path d="M10 2C8 2 5 5 5 9c0 4 5 9 5 9s5-5 5-9c0-4-3-7-5-7zm0 5a2 2 0 110 4 2 2 0 010-4z" />
          </svg>
        </div>
        BloodLink
      </div>

      <div className="flex items-center gap-6 text-sm text-dark-200">
        <Link to="/" className="hover:text-dark-50 transition-colors">Home</Link>
        <Link to="/find-donors" className="hover:text-dark-50 transition-colors">Find Donors</Link>
        <Link to="/register" className="hover:text-dark-50 transition-colors">Register</Link>
      </div>

      <p className="text-xs text-dark-200">
        © {new Date().getFullYear()} BloodLink. Saving lives, one donation at a time.
      </p>
    </div>
  </footer>
);

export default Footer;
