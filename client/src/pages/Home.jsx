import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: '📍', title: 'Smart Geo-Matching',    desc: 'Finds verified donors within 5 km instantly using real-time GPS.' },
  { icon: '🔴', title: 'Live Donor Tracking',   desc: 'See your donor moving on the map with live ETA via Socket.io.' },
  { icon: '📲', title: 'Instant Notifications', desc: 'Donors receive email and in-app alerts the moment a request is created.' },
  { icon: '📊', title: 'Donation History',      desc: 'Full stats and history for both donors and requesters.' },
  { icon: '🏥', title: 'Hospital Integration',  desc: 'Direct navigation to the correct hospital and department.' },
  { icon: '✅', title: 'Verified Donors',        desc: 'All donors are registered with confirmed blood group and last donation date.' },
];

const STEPS = [
  { n: '1', title: 'User Registers',             desc: 'Sign up as a donor or requester. Donors add blood group, location, availability.' },
  { n: '2', title: 'Create Emergency Request',   desc: 'Fill in patient name, blood group, hospital, units needed — under 60 seconds.' },
  { n: '3', title: 'System Finds Nearby Donors', desc: 'Algorithm scans donors within 5 km matching the required blood group.' },
  { n: '4', title: 'Donors Get Notified',        desc: 'Matched donors receive an email/in-app alert and can accept or decline.' },
  { n: '5', title: 'Live Tracking Begins',       desc: 'Requester sees the donor moving on the map with live ETA.' },
  { n: '6', title: 'Status Updates',             desc: 'Donor updates status: Going → Reached → Donation Completed.' },
  { n: '7', title: 'Saved to History',           desc: 'Donation is recorded, stats update, and both parties see the full record.' },
];

const Home = () => {
  const { isLoggedIn, user } = useAuth();
  const dashPath = user?.role === 'donor' ? '/dashboard/donor' : '/dashboard/requester';

  return (
    <div className="pt-16">
      {/* Hero */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 py-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(192,37,61,0.12),transparent)]" />

        <div className="inline-flex items-center gap-2 bg-dark-500 border border-white/10 rounded-full px-4 py-1.5 text-xs text-dark-100 mb-8">
          <span className="bg-blood-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full font-display">LIVE</span>
          Real-time Blood Donor Matching System
        </div>

        <h1 className="font-display font-black text-5xl md:text-7xl text-dark-50 leading-[1.05] tracking-tight mb-6 max-w-3xl">
          Emergency Blood <br />Requests in <span className="text-blood-500">Seconds</span>
        </h1>

        <p className="text-lg text-dark-100 max-w-xl leading-relaxed mb-10 font-light">
          Connect with verified blood donors instantly. Live tracking, real-time notifications, and life-saving speed — when every minute counts.
        </p>

        <div className="flex gap-4 flex-wrap justify-center mb-16">
          {isLoggedIn ? (
            <Link to={dashPath} className="btn-primary px-8 py-3.5 text-base rounded-xl">
              Go to Dashboard →
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn-primary px-8 py-3.5 text-base rounded-xl">
                🚨 Request Blood Now
              </Link>
              <Link to="/register?role=donor" className="btn-secondary px-8 py-3.5 text-base rounded-xl">
                Become a Donor
              </Link>
            </>
          )}
        </div>

        {/* Stats */}
        <div className="flex gap-12 flex-wrap justify-center">
          {[['2,400+', 'Registered Donors'], ['8 min', 'Avg. Response Time'], ['98%', 'Request Fulfillment'], ['14,000+', 'Lives Impacted']].map(([n, l]) => (
            <div key={l} className="text-center">
              <div className="font-display font-black text-3xl text-dark-50">{n}</div>
              <div className="text-xs text-dark-200 mt-1">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 max-w-6xl mx-auto">
        <p className="text-xs font-bold text-blood-500 tracking-[2px] uppercase font-display mb-3">Core Features</p>
        <h2 className="font-display font-black text-4xl text-dark-50 tracking-tight mb-12">Everything in One Platform</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="card hover:border-white/[0.12] hover:-translate-y-1 transition-all">
              <div className="text-2xl mb-4">{f.icon}</div>
              <h3 className="font-display font-bold text-base text-dark-50 mb-2">{f.title}</h3>
              <p className="text-sm text-dark-100 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6 max-w-3xl mx-auto">
        <p className="text-xs font-bold text-blood-500 tracking-[2px] uppercase font-display mb-3">How It Works</p>
        <h2 className="font-display font-black text-4xl text-dark-50 tracking-tight mb-12">From Request to Donation in 7 Steps</h2>
        <div className="flex flex-col gap-0">
          {STEPS.map((s, i) => (
            <div key={s.n} className="flex gap-5 pb-8 relative">
              {i < STEPS.length - 1 && (
                <div className="absolute left-4 top-10 bottom-0 w-px bg-white/[0.07]" />
              )}
              <div className="w-8 h-8 rounded-full bg-dark-500 border border-white/10 flex items-center justify-center font-display text-xs font-bold text-blood-500 flex-shrink-0 z-10">
                {s.n}
              </div>
              <div className="pt-1">
                <h4 className="font-display font-bold text-sm text-dark-50 mb-1">{s.title}</h4>
                <p className="text-sm text-dark-100 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      {!isLoggedIn && (
        <section className="py-20 px-6 text-center">
          <div className="max-w-lg mx-auto card border-blood-600/30 bg-blood-900/10">
            <h2 className="font-display font-black text-2xl text-dark-50 mb-3">Ready to Save a Life?</h2>
            <p className="text-sm text-dark-100 mb-6">Join 2,400+ donors and help connect patients with life-saving blood in real time.</p>
            <div className="flex gap-3 justify-center flex-wrap">
              <Link to="/register" className="btn-primary px-6 py-2.5">Register Now</Link>
              <Link to="/find-donors" className="btn-outline px-6 py-2.5">Find Donors</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
