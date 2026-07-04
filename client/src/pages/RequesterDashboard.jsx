import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getDashboardStats, getAllRequests, cancelRequest } from '../services/api';
import { PageLoader } from '../components/Common/Loader';
import Alert from '../components/Common/Alert';

const STATUS_LABELS = {
  pending:       { label: 'Finding Donors', color: 'amber' },
  donor_found:   { label: 'Donor Found',    color: 'blue' },
  donor_going:   { label: 'En Route',       color: 'blue' },
  donor_arrived: { label: 'Arrived',        color: 'green' },
  completed:     { label: 'Completed',      color: 'green' },
  cancelled:     { label: 'Cancelled',      color: 'gray' },
};

const RequesterDashboard = () => {
  const { user }    = useAuth();
  const { on, off } = useSocket();
  const navigate    = useNavigate();

  const [stats, setStats]       = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState(null);

  useEffect(() => {
    loadData();

    const handleDonorAccepted = (data) => {
      setToast({ type: 'success', msg: `✅ ${data.donor.name} accepted your request!` });
      loadRequests();
    };
    const handleStatusUpdate = () => loadRequests();

    on('donor_accepted', handleDonorAccepted);
    on('request_status_updated', handleStatusUpdate);
    return () => {
      off('donor_accepted', handleDonorAccepted);
      off('request_status_updated', handleStatusUpdate);
    };
  }, []); // eslint-disable-line

  const loadData = async () => {
    await Promise.all([loadStats(), loadRequests()]);
    setLoading(false);
  };

  const loadStats    = async () => { try { const { data } = await getDashboardStats(); setStats(data.stats); } catch (e) { console.error(e); } };
  const loadRequests = async () => { try { const { data } = await getAllRequests();      setRequests(data.requests || []); } catch (e) { console.error(e); } };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this request?')) return;
    try { await cancelRequest(id); loadRequests(); } catch (e) { console.error(e); }
  };

  if (loading) return <PageLoader />;

  const activeRequests  = requests.filter((r) => !['completed', 'cancelled'].includes(r.status));
  const pastRequests    = requests.filter((r) =>  ['completed', 'cancelled'].includes(r.status));
  const initials        = user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="pt-16 flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 flex-col bg-dark-600 border-r border-white/[0.07] p-4 fixed top-16 bottom-0">
        <p className="text-[10px] font-bold text-dark-200 tracking-widest uppercase px-3 mt-2 mb-2 font-display">Requester</p>
        <Link to="/emergency"    className="sidebar-link"><span className="text-sm">🚨</span> New Request</Link>
        <Link to="/find-donors"  className="sidebar-link"><span className="text-sm">🔍</span> Find Donors</Link>
        <p className="text-[10px] font-bold text-dark-200 tracking-widest uppercase px-3 mt-5 mb-2 font-display">Account</p>
        <Link to="/profile"      className="sidebar-link"><span className="text-sm">👤</span> Profile</Link>

        <div className="mt-auto border-t border-white/[0.07] pt-4">
          <div className="flex items-center gap-2.5 bg-dark-500 rounded-xl px-3 py-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white font-display flex-shrink-0">{initials}</div>
            <div>
              <p className="text-xs font-semibold text-dark-50">{user?.name}</p>
              <p className="text-[11px] text-dark-200">Requester</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 md:ml-60 p-6 md:p-8 animate-fadeIn">
        {toast && <Alert type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

        <div className="flex items-start justify-between mb-7 flex-wrap gap-4">
          <div>
            <h1 className="font-display font-black text-2xl text-dark-50">Welcome back, {user?.name?.split(' ')[0]}</h1>
            <p className="text-sm text-dark-100 mt-1">Monitor blood requests and donor status here.</p>
          </div>
          <Link to="/emergency" className="btn-primary px-5 py-2.5">🚨 New Emergency Request</Link>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Active Requests', value: stats?.activeRequests    ?? 0, hl: true },
            { label: 'Total Requests',  value: stats?.totalRequests     ?? 0 },
            { label: 'Fulfilled',       value: stats?.fulfilledRequests ?? 0 },
            { label: 'Avg Wait',        value: '9 min' },
          ].map((m) => (
            <div key={m.label} className={`metric ${m.hl ? 'highlight' : ''}`}>
              <p className="metric-label">{m.label}</p>
              <p className={`font-display font-black text-3xl ${m.hl ? 'text-blood-400' : 'text-dark-50'}`}>{m.value}</p>
            </div>
          ))}
        </div>

        {/* Active Requests */}
        {activeRequests.length > 0 && (
          <div className="card mb-5">
            <div className="card-header">
              <h2 className="card-title">Active Requests</h2>
              <span className="pill-red"><span className="w-1.5 h-1.5 rounded-full bg-blood-400" />{activeRequests.length} active</span>
            </div>
            {activeRequests.map((r) => {
              const s = STATUS_LABELS[r.status] || STATUS_LABELS.pending;
              return (
                <div key={r._id} className="request-row mb-2.5">
                  <div className="blood-badge">{r.bloodGroup}</div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-dark-50">{r.patientName}</p>
                    <p className="text-xs text-dark-100">{r.hospital?.name} · {r.unitsNeeded} units</p>
                    {r.assignedDonor && (
                      <p className="text-xs text-dark-200 mt-0.5">Donor: {r.assignedDonor.name} · {r.assignedDonor.bloodGroup}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className={`pill-${s.color} mb-1.5`}>{s.label}</span>
                    <div className="flex gap-1.5 mt-1.5 justify-end">
                      {r.assignedDonor && (
                        <button onClick={() => navigate(`/tracking/${r._id}`)} className="btn-primary text-xs px-3 py-1.5">Track Live →</button>
                      )}
                      {r.status === 'pending' && (
                        <button onClick={() => handleCancel(r._id)} className="btn-danger text-xs px-3 py-1.5">Cancel</button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* No active requests */}
        {activeRequests.length === 0 && (
          <div className="card mb-5">
            <div className="empty-state">
              <div className="empty-icon">🩸</div>
              <p>No active requests. <Link to="/emergency" className="text-blood-400 hover:underline">Create one now</Link></p>
            </div>
          </div>
        )}

        {/* History */}
        <div className="card">
          <div className="card-header"><h2 className="card-title">Request History</h2></div>
          {pastRequests.length === 0 ? (
            <p className="text-sm text-dark-200 py-4 text-center">No completed requests yet.</p>
          ) : (
            pastRequests.map((r) => {
              const s = STATUS_LABELS[r.status];
              return (
                <div key={r._id} className="history-row">
                  <div className="blood-badge" style={{ width: 36, height: 36, fontSize: 11 }}>{r.bloodGroup}</div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{r.patientName} · {r.hospital?.name}</p>
                    <p className="text-xs text-dark-100">{r.unitsNeeded} units{r.assignedDonor ? ` · ${r.assignedDonor.name}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-dark-200">{new Date(r.createdAt).toLocaleDateString('en-IN')}</p>
                    <span className={`pill-${s.color} mt-1`}>{s.label}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default RequesterDashboard;
