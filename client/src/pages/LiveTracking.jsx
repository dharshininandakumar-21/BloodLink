import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getRequestById, updateStatus, getDonationByRequest, rateDonation } from '../services/api';
import { watchPosition, clearWatch, getDistance, getETA } from '../utils/geolocation';
import { joinRequestRoom, watchRequest, sendLocation, sendStatusUpdate, sendMessage } from '../services/socket';
import { PageLoader } from '../components/Common/Loader';
import Alert from '../components/Common/Alert';
import ChatPanel from '../components/Common/ChatPanel';
import RatingStars from '../components/Common/RatingStars';

const STEPS = [
  { key: 'pending',       label: 'Request Sent',    icon: '📋' },
  { key: 'donor_found',   label: 'Donor Matched',   icon: '✅' },
  { key: 'donor_going',   label: 'En Route',        icon: '🚗' },
  { key: 'donor_arrived', label: 'Arrived',         icon: '🏥' },
  { key: 'completed',     label: 'Completed',       icon: '🎉' },
];
const STATUS_ORDER = ['pending','donor_found','donor_going','donor_arrived','completed'];

const LiveTracking = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { on, off } = useSocket();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast]     = useState(null);
  const [eta, setEta]         = useState(null);
  const [donorPos, setDonorPos] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [donation, setDonation] = useState(null);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const watchRef = useRef(null);
  const requestRef = useRef(null); // always holds latest `request` to avoid stale closures in socket handlers
  const chatOpenRef = useRef(false);

  useEffect(() => {
    requestRef.current = request;
  }, [request]);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);

  useEffect(() => {
    loadRequest();

    // Join the socket room
    if (user?.role === 'donor') joinRequestRoom(id);
    else watchRequest(id);

    // Listen for location updates
    const handleLocation = ({ lat, lng }) => {
      setDonorPos({ lat, lng });
      const hospitalCoords = requestRef.current?.hospital?.location?.coordinates;
      if (hospitalCoords && (hospitalCoords[0] !== 0 || hospitalCoords[1] !== 0)) {
        const [hLng, hLat] = hospitalCoords;
        const dist = getDistance(lat, lng, hLat, hLng);
        setEta(getETA(dist));
      }
    };
    const handleStatus = ({ status }) => {
      setRequest((prev) => prev ? { ...prev, status } : prev);
      if (status === 'completed') setToast({ type: 'success', msg: '🎉 Donation completed! Thank you.' });
    };

    const handleMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (msg.senderId !== user?._id) {
        setUnread((prev) => (chatOpenRef.current ? 0 : prev + 1));
      }
    };

    on('donor_location_changed', handleLocation);
    on('status_changed', handleStatus);
    on('request_status_updated', handleStatus);
    on('receive_message', handleMessage);

    return () => {
      off('donor_location_changed', handleLocation);
      off('status_changed', handleStatus);
      off('request_status_updated', handleStatus);
      off('receive_message', handleMessage);
      if (watchRef.current) clearWatch(watchRef.current);
    };
  }, [id]); // eslint-disable-line

  // Donor: start sending live location
  useEffect(() => {
    if (user?.role === 'donor' && request?.status === 'donor_going') {
      watchRef.current = watchPosition(
        ({ lat, lng }) => sendLocation(id, lat, lng),
        (err) => {
          console.error('Location watch error:', err);
          setToast({
            type: 'warning',
            msg: 'Live location is unavailable (location permission may be blocked). The requester will see your registered address as a rough ETA instead.',
          });
        }
      );
    }
    return () => { if (watchRef.current) clearWatch(watchRef.current); };
  }, [request?.status]); // eslint-disable-line

  const loadRequest = async () => {
    try {
      const { data } = await getRequestById(id);
      setRequest(data.request);

      // If a donor location was already persisted (e.g. page refresh mid-tracking),
      // compute an initial ETA and marker position right away instead of waiting
      // for the next live location update.
      const donorCoords = data.request?.donorLocation?.coordinates;
      const hospitalCoords = data.request?.hospital?.location?.coordinates;
      const donorRegisteredCoords = data.request?.assignedDonor?.location?.coordinates;

      if (donorCoords?.length === 2 && hospitalCoords?.length === 2) {
        const [dLng, dLat] = donorCoords;
        const [hLng, hLat] = hospitalCoords;
        setDonorPos({ lat: dLat, lng: dLng });
        setEta(getETA(getDistance(dLat, dLng, hLat, hLng)));
      } else if (
        donorRegisteredCoords?.length === 2 &&
        hospitalCoords?.length === 2 &&
        (donorRegisteredCoords[0] !== 0 || donorRegisteredCoords[1] !== 0)
      ) {
        // No live GPS ping yet (donor hasn't started sharing location) —
        // fall back to their registered address so the requester still
        // sees a rough ETA instead of "--".
        const [dLng, dLat] = donorRegisteredCoords;
        const [hLng, hLat] = hospitalCoords;
        setEta(getETA(getDistance(dLat, dLng, hLat, hLng)));
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (request?.status === 'completed' && user?.role !== 'donor') {
      getDonationByRequest(id)
        .then(({ data }) => setDonation(data.donation))
        .catch((err) => console.error('Failed to load donation for rating:', err));
    }
  }, [request?.status, id]); // eslint-disable-line

  const handleRatingSubmit = async (rating, feedback) => {
    if (!donation) return;
    setRatingSubmitting(true);
    try {
      const { data } = await rateDonation(donation._id, { rating, feedback });
      setDonation(data.donation);
      setToast({ type: 'success', msg: 'Rating submitted — thank you for the feedback!' });
    } catch (err) {
      setToast({ type: 'error', msg: err.response?.data?.message || 'Failed to submit rating.' });
    } finally {
      setRatingSubmitting(false);
    }
  };

  const openChat = () => {
    setChatOpen(true);
    setUnread(0);
  };

  const handleSendMessage = (text) => {
    // The server broadcasts 'receive_message' to everyone in the request
    // room via io.to(room) — including the sender — so we don't need to
    // (and shouldn't) optimistically append here, or messages would
    // appear twice.
    sendMessage(id, text);
  };

  const handleStatusUpdate = async (newStatus) => {
    try {
      sendStatusUpdate(id, newStatus);
      await updateStatus(id, { status: newStatus });
      setRequest((prev) => ({ ...prev, status: newStatus }));
      if (newStatus === 'completed') setToast({ type: 'success', msg: '🎉 Donation marked complete!' });
    } catch (err) {
      setToast({ type: 'error', msg: err.response?.data?.message || 'Failed to update status.' });
    }
  };

  if (loading) return <PageLoader />;
  if (!request) return <div className="pt-24 text-center text-dark-100">Request not found.</div>;

  const currentStepIdx = STATUS_ORDER.indexOf(request.status);
  const isDonor        = user?.role === 'donor';

  return (
    <div className="pt-16 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {toast && <Alert type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

        {/* Header */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="font-display font-black text-2xl text-dark-50">Live Donor Tracking</h1>
            <p className="text-sm text-dark-100 mt-1">
              {request.assignedDonor ? `${request.assignedDonor.name} is heading to ${request.hospital.name}` : 'Waiting for a donor to accept...'}
            </p>
          </div>
          <span className={`pill-${request.status === 'completed' ? 'green' : request.status === 'pending' ? 'amber' : 'blue'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {STEPS.find((s) => s.key === request.status)?.label || request.status}
          </span>
        </div>

        {/* Progress Steps */}
        <div className="card mb-6">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 right-0 top-5 h-0.5 bg-white/[0.07] -z-0" />
            {STEPS.map((step, i) => {
              const done   = i < currentStepIdx;
              const active = i === currentStepIdx;
              return (
                <div key={step.key} className="flex flex-col items-center gap-2 z-10 flex-1">
                  <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-base transition-all ${
                    done   ? 'bg-emerald-900/40 border-emerald-500 text-emerald-400' :
                    active ? 'bg-blood-900/40 border-blood-500 text-blood-400 animate-pulse' :
                             'bg-dark-500 border-white/10 text-dark-200'}`}>
                    {done ? '✓' : step.icon}
                  </div>
                  <span className={`text-xs font-medium text-center leading-tight ${done || active ? 'text-dark-50' : 'text-dark-200'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Map (SVG Simulation) */}
          <div className="card p-0 overflow-hidden relative" style={{ height: 360 }}>
            <svg viewBox="0 0 500 360" className="w-full h-full">
              <rect width="500" height="360" fill="#14141A" />
              {/* Streets */}
              {[[0,70,500,70,14],[0,160,500,160,20],[0,270,500,270,10],[80,0,80,360,10],[220,0,220,360,16],[370,0,370,360,12]].map(([x1,y1,x2,y2,w],i)=>(
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1C1C28" strokeWidth={w}/>
              ))}
              {/* Blocks */}
              {[[90,80,100,60],[90,180,80,70],[235,80,110,60],[235,180,60,60],[385,80,80,70]].map(([x,y,w,h],i)=>(
                <rect key={i} x={x} y={y} width={w} height={h} rx={3} fill="#1A1A25"/>
              ))}
              {/* Route */}
              <path d="M80,270 L80,160 L220,160 L220,70 L370,70" stroke="#C0253D" strokeWidth={3} strokeDasharray="8,5" fill="none" strokeLinecap="round" opacity={0.8}/>
              {/* Donor marker */}
              <circle cx={donorPos ? 80 + (donorPos.lng || 0) * 50 : 80} cy={donorPos ? 270 - (donorPos.lat || 0) * 30 : 270} r={14} fill="#C0253D" opacity={0.2}/>
              <circle cx={donorPos ? 80 + (donorPos.lng || 0) * 50 : 80} cy={donorPos ? 270 - (donorPos.lat || 0) * 30 : 270} r={8} fill="#C0253D"/>
              <text x={donorPos ? 80 + (donorPos.lng || 0) * 50 : 80} y={donorPos ? 270 - (donorPos.lat || 0) * 30 + 4 : 274}
                textAnchor="middle" fill="white" fontSize={9} fontWeight="bold">D</text>
              {/* Hospital */}
              <rect x={348} y={55} width={44} height={30} rx={6} fill="#3B8FE8" opacity={0.9}/>
              <text x={370} y={66} textAnchor="middle" fill="white" fontSize={11}>🏥</text>
              <text x={370} y={79} textAnchor="middle" fill="white" fontSize={8}>{request.hospital.name.slice(0,8)}</text>
            </svg>
            {/* ETA overlay */}
            <div className="absolute bottom-4 left-4 bg-dark-700/90 backdrop-blur border border-white/10 rounded-xl px-4 py-3">
              <p className="text-xs text-dark-200 mb-1">Estimated Arrival</p>
              <p className="font-display font-black text-2xl text-blood-400">{eta ?? '--'} min</p>
            </div>
          </div>

          {/* Info panels */}
          <div className="flex flex-col gap-4">
            {/* Contact card — donor sees the requester, requester sees the donor */}
            {isDonor ? (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="card-title">Requester</h3>
                </div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-blood-600 flex items-center justify-center font-display font-bold text-white text-lg flex-shrink-0">
                    {request.requester?.name?.[0]}
                  </div>
                  <div>
                    <p className="font-bold text-dark-50 text-base">{request.requester?.name}</p>
                    <p className="text-xs text-dark-100">On behalf of {request.patientName}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a href={`tel:${request.requester?.phone}`} className="btn-success flex-1 text-center text-sm py-2">📞 Call</a>
                  <button onClick={openChat} className="btn-outline flex-1 text-sm py-2 relative">
                    💬 Message
                    {unread > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-blood-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                        {unread}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            ) : request.assignedDonor ? (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="card-title">Donor</h3>
                  <span className="pill-green"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />Verified</span>
                </div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-blood-600 flex items-center justify-center font-display font-bold text-white text-lg flex-shrink-0">
                    {request.assignedDonor.name?.[0]}
                  </div>
                  <div>
                    <p className="font-bold text-dark-50 text-base">{request.assignedDonor.name}</p>
                    <p className="text-xs text-dark-100">{request.assignedDonor.bloodGroup} · ⭐ {request.assignedDonor.rating} · {request.assignedDonor.totalDonations} donations</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a href={`tel:${request.assignedDonor.phone}`} className="btn-success flex-1 text-center text-sm py-2">📞 Call</a>
                  <button onClick={openChat} className="btn-outline flex-1 text-sm py-2 relative">
                    💬 Message
                    {unread > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-blood-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                        {unread}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="empty-state py-6"><div className="empty-icon">⏳</div><p>Waiting for a donor to accept...</p></div>
              </div>
            )}

            {/* Request details */}
            <div className="card">
              <h3 className="card-title mb-4">Request Details</h3>
              <div className="space-y-2.5">
                {[
                  ['Patient',    request.patientName],
                  ['Blood Group',request.bloodGroup],
                  ['Hospital',   request.hospital.name],
                  ['Department', request.hospital.department || '—'],
                  ['Units',      `${request.unitsNeeded} unit${request.unitsNeeded > 1 ? 's' : ''}`],
                  ['Urgency',    request.urgency],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between py-1.5 border-b border-white/[0.06] last:border-0">
                    <span className="text-xs text-dark-100">{k}</span>
                    <span className={`text-sm font-medium ${k === 'Blood Group' ? 'text-blood-400 font-display font-bold' : 'text-dark-50'}`}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Donor status buttons */}
            {isDonor && !['completed','cancelled'].includes(request.status) && (
              <div className="card">
                <h3 className="card-title mb-4">Update Your Status</h3>
                <div className="flex flex-col gap-2">
                  {request.status === 'donor_found' && (
                    <button onClick={() => handleStatusUpdate('donor_going')} className="btn-primary py-2.5">🚗 I'm On My Way</button>
                  )}
                  {request.status === 'donor_going' && (
                    <button onClick={() => handleStatusUpdate('donor_arrived')} className="btn-primary py-2.5">🏥 I've Arrived</button>
                  )}
                  {request.status === 'donor_arrived' && (
                    <button onClick={() => handleStatusUpdate('completed')} className="btn-success py-2.5 justify-center">✅ Mark Donation Complete</button>
                  )}
                </div>
              </div>
            )}

            {/* Completed */}
            {request.status === 'completed' && (
              <div className="card border-emerald-500/30 bg-emerald-900/10 text-center py-6">
                <div className="text-4xl mb-3">🎉</div>
                <h3 className="font-display font-bold text-emerald-400 text-lg mb-1">Donation Complete!</h3>
                <p className="text-sm text-dark-100">Thank you for saving a life today.</p>
                <button onClick={() => navigate(isDonor ? '/dashboard/donor' : '/dashboard/requester')}
                  className="btn-success mt-4 px-6 py-2 mx-auto">Back to Dashboard</button>
              </div>
            )}

            {/* Rating — requester rates the donor once the donation is complete */}
            {request.status === 'completed' && !isDonor && donation && (
              <RatingStars
                existingRating={donation.rating}
                existingFeedback={donation.feedback}
                onSubmit={handleRatingSubmit}
                submitting={ratingSubmitting}
              />
            )}
          </div>
        </div>
      </div>

      <ChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={messages}
        currentUserId={user?._id}
        otherPartyName={isDonor ? request.requester?.name : request.assignedDonor?.name}
        onSend={handleSendMessage}
      />
    </div>
  );
};

export default LiveTracking;
