import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getDashboardStats, getAllRequests, acceptRequest, toggleAvailability } from '../services/api';
import { PageLoader } from '../components/Common/Loader';
import Alert from '../components/Common/Alert';

const DonorDashboard = () => {
  const { user, updateUser } = useAuth();
  const { on, off }          = useSocket();
  const navigate             = useNavigate();

  const [stats, setStats]       = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState(null);
  const [section, setSection]   = useState('overview');

  useEffect(() => {
    loadData();

    // Listen for incoming blood requests
    const handleNewRequest = (data) => {
      setToast({ type: 'warning', msg: `🩸 Urgent: ${data.bloodGroup} needed at ${data.hospital}` });
      loadRequests();
    };
    on('new_blood_request', handleNewRequest);
    return () => off('new_blood_request', handleNewRequest);
  }, []); // eslint-disable-line

  const loadData = async () => {
    await Promise.all([loadStats(), loadRequests()]);
    setLoading(false);
  };

  const loadStats = async () => {
    try {
      const { data } = await getDashboardStats();
      setStats(data.stats);
    } catch (err) { console.error(err); }
  };

  const loadRequests = async () => {
    try {
      const { data } = await getAllRequests();
      setRequests(data.requests || []);
    } catch (err) { console.error(err); }
  };

  const handleAccept = async (id) => {
    try {
      await acceptRequest(id);
      navigate(`/tracking/${id}`);
    } catch (err) {
      setToast({ type: 'error', msg: err.response?.data?.message || 'Could not accept request.' });
    }
  };

  const handleToggleAvail = async (checked) => {
    try {
      await toggleAvailability({ isAvailable: checked });
      updateUser({ isAvailable: checked });
    } catch (err) { console.error(err); }
  };

  const timeAgo = (date) => {
    const mins = Math.floor((Date.now() - new Date(date)) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  };

  if (loading) return <PageLoader />;

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="pt-16 flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 flex-col bg-dark-600 border-r border-white/[0.07] p-4 fixed top-16 bottom-0">
        <p className="text-[10px] font-bold text-dark-200 tracking-widest uppercase px-3 mt-2 mb-2 font-display">Donor</p>
        {[
          { id: 'overview',  icon: '📊', label: 'Overview' },
          { id: 'requests',  icon: '🔔', label: 'Requests', badge: requests.length || null },
          { id: 'history',   icon: '📋', label: 'History' },
        ].map((item) => (
          <button key={item.id} onClick={() => setSection(item.id)}
            className={`sidebar-link ${section === item.id ? 'active' : ''}`}>
            <span className="text-sm">{item.icon}</span>
            <span>{item.label}</span>
            {item.badge && <span className="ml-auto bg-blood-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{item.badge}</span>}
          </button>
        ))}

        <p className="text-[10px] font-bold text-dark-200 tracking-widest uppercase px-3 mt-5 mb-2 font-display">Account</p>
        <Link to="/profile"      className="sidebar-link"><span className="text-sm">👤</span> Profile</Link>
        <Link to="/find-donors"  className="sidebar-link"><span className="text-sm">🗺️</span> Find Donors</Link>

        <div className="mt-auto border-t border-white/[0.07] pt-4">
          <div className="flex items-center gap-2.5 bg-dark-500 rounded-xl px-3 py-2.5">
            <div className="w-8 h-8 rounded-full bg-blood-600 flex items-center justify-center text-xs font-bold text-white font-display flex-shrink-0">{initials}</div>
            <div>
              <p className="text-xs font-semibold text-dark-50">{user?.name}</p>
              <p className="text-[11px] text-dark-200">Donor · {user?.bloodGroup}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 md:ml-60 p-6 md:p-8 animate-fadeIn">
        {toast && <Alert type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

        {/* Overview */}
        {section === 'overview' && (
          <>
            <div className="flex items-start justify-between mb-7 flex-wrap gap-4">
              <div>
                <h1 className="font-display font-black text-2xl text-dark-50">Good morning, {user?.name?.split(' ')[0]} 👋</h1>
                <p className="text-sm text-dark-100 mt-1">You've saved {stats?.totalDonations || 0} lives. Here's your dashboard.</p>
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <span className="text-sm text-dark-100">{user?.isAvailable ? 'Available' : 'Unavailable'}</span>
                <div className="relative w-12 h-6">
                  <input type="checkbox" className="sr-only" checked={user?.isAvailable ?? true}
                    onChange={(e) => handleToggleAvail(e.target.checked)} />
                  <div className={`w-12 h-6 rounded-full transition-all ${user?.isAvailable ? 'bg-emerald-500' : 'bg-dark-400'}`} />
                  <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${user?.isAvailable ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </div>
              </label>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
              {[
                { label: 'Total Donations', value: stats?.totalDonations ?? 0, hl: true },
                { label: 'This Month',      value: 1 },
                { label: 'Rating',          value: `⭐ ${stats?.rating ?? 5.0}` },
                { label: 'Response Rate',   value: '94%' },
              ].map((m) => (
                <div key={m.label} className={`metric ${m.hl ? 'highlight' : ''}`}>
                  <p className="metric-label">{m.label}</p>
                  <p className={`font-display font-black text-3xl ${m.hl ? 'text-blood-400' : 'text-dark-50'}`}>{m.value}</p>
                </div>
              ))}
            </div>

            {/* Nearby Requests */}
            <div className="card mb-5">
              <div className="card-header">
                <h2 className="card-title">Nearby Requests</h2>
                {requests.length > 0 && <span className="pill-red"><span className="w-1.5 h-1.5 rounded-full bg-blood-400" />{requests.length} pending</span>}
              </div>
              {requests.length === 0 ? (
                <div className="empty-state"><div className="empty-icon">🩸</div><p>No pending requests for blood group {user?.bloodGroup} right now.</p></div>
              ) : (
                requests.slice(0, 4).map((r) => (
                  <div key={r._id} className="request-row mb-2.5">
                    <div className="blood-badge">{r.bloodGroup}</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-dark-50">{r.patientName}</p>
                      <p className="text-xs text-dark-100">{r.hospital?.name} · {r.unitsNeeded} unit{r.unitsNeeded > 1 ? 's' : ''}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-dark-200 mb-1.5">{timeAgo(r.createdAt)}</p>
                      <div className="flex gap-1.5">
                        <button onClick={() => handleAccept(r._id)} className="btn-primary text-xs px-3 py-1.5">Accept</button>
                        <button className="btn-outline text-xs px-3 py-1.5">Decline</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Recent history */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Recent Donations</h2>
                <button onClick={() => setSection('history')} className="btn-outline text-xs px-3 py-1.5">View All</button>
              </div>
              {(stats?.recentDonations || []).length === 0 ? (
                <p className="text-sm text-dark-200 py-4 text-center">No donations yet.</p>
              ) : (
                stats.recentDonations.map((d) => (
                  <div key={d._id} className="history-row">
                    <div className="blood-badge" style={{ width: 36, height: 36, fontSize: 11 }}>{d.bloodGroup}</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{d.hospital}</p>
                      <p className="text-xs text-dark-100">{d.unitsDonated} unit{d.unitsDonated > 1 ? 's' : ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-dark-200">{new Date(d.donatedAt).toLocaleDateString('en-IN')}</p>
                      <span className="pill-green mt-1">Completed</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* Requests section */}
        {section === 'requests' && (
          <>
            <h1 className="font-display font-black text-2xl text-dark-50 mb-6">Pending Requests</h1>
            {requests.length === 0 ? (
              <div className="card"><div className="empty-state"><div className="empty-icon">📭</div><p>No pending requests match your blood group.</p></div></div>
            ) : (
              requests.map((r) => (
                <div key={r._id} className="card mb-4">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="blood-badge w-14 h-14 text-lg">{r.bloodGroup}</div>
                    <div className="flex-1">
                      <p className="font-bold text-dark-50">{r.patientName} <span className="text-xs text-dark-200 font-normal ml-2">Age {r.patientAge}</span></p>
                      <p className="text-sm text-dark-100 mt-0.5">{r.hospital?.name} · {r.hospital?.department}</p>
                      <p className="text-xs text-dark-200 mt-1">{r.unitsNeeded} units · {r.urgency} urgency</p>
                      {r.additionalNotes && <p className="text-xs text-dark-200 mt-1 italic">"{r.additionalNotes}"</p>}
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className={`pill-${r.urgency === 'critical' ? 'red' : r.urgency === 'high' ? 'amber' : 'green'}`}>{r.urgency}</span>
                      <button onClick={() => handleAccept(r._id)} className="btn-primary text-sm px-4 py-2">✅ Accept</button>
                      <button className="btn-outline text-sm px-4 py-2">Decline</button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {/* History section */}
        {section === 'history' && (
          <>
            <h1 className="font-display font-black text-2xl text-dark-50 mb-6">Donation History</h1>
            <div className="card">
              {(stats?.recentDonations || []).length === 0 ? (
                <div className="empty-state"><div className="empty-icon">📋</div><p>No donation records yet.</p></div>
              ) : (
                stats.recentDonations.map((d) => (
                  <div key={d._id} className="history-row">
                    <div className="blood-badge" style={{ width: 36, height: 36, fontSize: 11 }}>{d.bloodGroup}</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{d.hospital}</p>
                      <p className="text-xs text-dark-100">{d.unitsDonated} unit{d.unitsDonated > 1 ? 's' : ''} donated</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-dark-200">{new Date(d.donatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      <span className="pill-green mt-1">Completed</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default DonorDashboard;
