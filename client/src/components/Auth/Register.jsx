import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Alert from '../Common/Alert';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const Register = () => {
  const { register } = useAuth();
  const navigate     = useNavigate();

  const [role, setRole]       = useState('donor');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm]       = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
    bloodGroup: '', city: '',
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (role === 'donor' && !form.bloodGroup) {
      setError('Please select your blood group.');
      return;
    }

    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, phone: form.phone, password: form.password, role, city: form.city };
      if (role === 'donor') payload.bloodGroup = form.bloodGroup;
      const user = await register(payload);
      navigate(user.role === 'donor' ? '/dashboard/donor' : '/dashboard/requester');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-blood-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 20 20" fill="white" className="w-6 h-6">
              <path d="M10 2C8 2 5 5 5 9c0 4 5 9 5 9s5-5 5-9c0-4-3-7-5-7zm0 5a2 2 0 110 4 2 2 0 010-4z" />
            </svg>
          </div>
          <h1 className="text-2xl font-display font-black text-dark-50">Create your account</h1>
          <p className="text-sm text-dark-100 mt-1">Join BloodLink and save lives today</p>
        </div>

        <div className="card">
          {error && <Alert type="error" message={error} onClose={() => setError('')} />}

          {/* Role selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[{ value: 'donor', icon: '💉', label: 'I want to Donate', sub: "I'm a blood donor" },
              { value: 'requester', icon: '🏥', label: 'I need Blood', sub: 'For a patient' }].map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  role === r.value
                    ? 'border-blood-600 bg-blood-900/20'
                    : 'border-white/10 bg-dark-500 hover:border-white/20'
                }`}
              >
                <div className="text-2xl mb-2">{r.icon}</div>
                <div className="text-sm font-semibold text-dark-50">{r.label}</div>
                <div className="text-xs text-dark-200 mt-0.5">{r.sub}</div>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input name="name" required className="input" placeholder="Full name" value={form.name} onChange={handleChange} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Email</label>
                <input name="email" type="email" required className="input" placeholder="Email address" value={form.email} onChange={handleChange} />
              </div>
              <div>
                <label className="label">Phone</label>
                <input name="phone" required className="input" placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
              </div>
            </div>

            <div>
              <label className="label">City</label>
              <input name="city" className="input" placeholder="e.g. Chennai" value={form.city} onChange={handleChange} />
            </div>

            {/* Blood group — only for donors */}
            {role === 'donor' && (
              <div>
                <label className="label">Blood Group</label>
                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setForm({ ...form, bloodGroup: bg })}
                      className={`py-3 rounded-xl border text-sm font-black font-display transition-all ${
                        form.bloodGroup === bg
                          ? 'border-blood-600 bg-blood-900/30 text-blood-400'
                          : 'border-white/10 bg-dark-500 text-dark-200 hover:border-white/20'
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Password</label>
                <input name="password" type="password" required className="input" placeholder="Min 6 characters" value={form.password} onChange={handleChange} />
              </div>
              <div>
                <label className="label">Confirm Password</label>
                <input name="confirmPassword" type="password" required className="input" placeholder="Repeat password" value={form.confirmPassword} onChange={handleChange} />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-dark-100 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-blood-400 hover:text-blood-300 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
