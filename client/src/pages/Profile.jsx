import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateProfile, getDonations } from '../services/api';
import Alert from '../components/Common/Alert';
import { PageLoader } from '../components/Common/Loader';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const ACHIEVEMENTS = [
  { icon: '🩸', title: 'First Drop',     desc: 'First donation',   min: 1  },
  { icon: '⭐', title: '5-Star Donor',   desc: 'Top rating',       min: 1  },
  { icon: '🏆', title: 'Dedicated',      desc: '10+ donations',    min: 10 },
  { icon: '⚡', title: 'Quick Response', desc: '<5 min accept',    min: 5  },
  { icon: '💎', title: 'Elite Donor',   desc: '25 donations',     min: 25 },
  { icon: '🌟', title: 'Legend',         desc: '50 donations',     min: 50 },
];

const Profile = () => {
  const { user, updateUser } = useAuth();

  const [form, setForm]         = useState({ name: '', phone: '', bloodGroup: '', city: '' });
  const [donations, setDonations] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [alert, setAlert]       = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        name:       user.name       || '',
        phone:      user.phone      || '',
        bloodGroup: user.bloodGroup || '',
        city:       user.location?.city || '',
      });
    }
    loadDonations();
  }, [user]); // eslint-disable-line

  const loadDonations = async () => {
    try {
      const { data } = await getDonations();
      setDonations(data.donations || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await updateProfile(form);
      updateUser(data.user);
      setAlert({ type: 'success', msg: 'Profile updated successfully!' });
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  const initials   = user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  const totalDons  = user?.totalDonations || 0;
  const nextElig   = user?.lastDonationDate
    ? new Date(new Date(user.lastDonationDate).setDate(new Date(user.lastDonationDate).getDate() + 56))
    : null;

  return (
    <div className="pt-16 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-10">

        {/* Profile Hero */}
        <div className="card flex items-center gap-6 mb-6 flex-wrap">
          <div className="w-20 h-20 rounded-full bg-blood-600 flex items-center justify-center font-display font-black text-3xl text-white flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-black text-2xl text-dark-50">{user?.name}</h1>
            <p className="text-sm text-dark-100 mt-1">
              {user?.role === 'donor' ? `Blood Group: ${user.bloodGroup} · ` : ''}{user?.location?.city || 'Location not set'}
            </p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <span className={user?.isAvailable ? 'pill-green' : 'pill-gray'}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {user?.isAvailable ? 'Available' : 'Unavailable'}
              </span>
              <span className="pill-blue">⭐ {user?.rating || 5.0} Rating</span>
              {totalDons > 0 && <span className="pill-amber">🔥 {totalDons} Donation{totalDons !== 1 ? 's' : ''}</span>}
            </div>
          </div>
        </div>

        {/* Stats row */}
        {user?.role === 'donor' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Total Donations', value: totalDons,                    hl: true },
              { label: 'Lives Saved',     value: totalDons },
              { label: 'Last Donation',   value: user.lastDonationDate ? new Date(user.lastDonationDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year:'2-digit' }) : 'Never' },
              { label: 'Next Eligible',   value: nextElig ? new Date(nextElig).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Now', green: true },
            ].map((m) => (
              <div key={m.label} className={`metric ${m.hl ? 'highlight' : ''}`}>
                <p className="metric-label">{m.label}</p>
                <p className={`font-display font-black text-2xl mt-2 ${m.hl ? 'text-blood-400' : m.green ? 'text-emerald-400' : 'text-dark-50'}`}>{m.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Achievements */}
        {user?.role === 'donor' && (
          <div className="card mb-6">
            <div className="card-header"><h2 className="card-title">Achievements</h2></div>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {ACHIEVEMENTS.map((a) => {
                const earned = totalDons >= a.min;
                return (
                  <div key={a.title} className={`text-center p-3 rounded-xl border transition-all ${earned ? 'border-white/10 bg-dark-500' : 'border-white/[0.04] opacity-35'}`}>
                    <div className="text-2xl mb-2">{a.icon}</div>
                    <p className="text-xs font-semibold text-dark-50">{a.title}</p>
                    <p className="text-[10px] text-dark-200 mt-0.5">{a.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Edit Profile Form */}
        <div className="card mb-6">
          <div className="card-header"><h2 className="card-title">Edit Profile</h2></div>
          {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Full Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="label">Phone</label>
                <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">City</label>
                <input className="input" placeholder="e.g. Chennai" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              {user?.role === 'donor' && (
                <div>
                  <label className="label">Blood Group</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BLOOD_GROUPS.map((bg) => (
                      <button key={bg} type="button" onClick={() => setForm({ ...form, bloodGroup: bg })}
                        className={`py-2.5 rounded-xl border text-xs font-black font-display transition-all ${form.bloodGroup === bg ? 'border-blood-600 bg-blood-900/30 text-blood-400' : 'border-white/10 bg-dark-500 text-dark-200 hover:border-white/20'}`}>
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Donation History */}
        <div className="card">
          <div className="card-header"><h2 className="card-title">Donation History</h2></div>
          {donations.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><p>No donation records yet.</p></div>
          ) : (
            donations.map((d) => (
              <div key={d._id} className="history-row">
                <div className="blood-badge" style={{ width: 36, height: 36, fontSize: 11 }}>{d.bloodGroup}</div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{d.hospital}</p>
                  <p className="text-xs text-dark-100">{d.unitsDonated} unit{d.unitsDonated > 1 ? 's' : ''}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-dark-200">{new Date(d.donatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  <span className="pill-green mt-1">Completed</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
