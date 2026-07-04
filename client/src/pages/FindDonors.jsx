import React, { useEffect, useState } from 'react';
import { getDonors } from '../services/api';
import { PageLoader } from '../components/Common/Loader';

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COLORS = ['#C0253D','#3B8FE8','#1DB97A','#F59E2B','#9F7AEA','#F56565','#38B2AC','#ED8936'];

const FindDonors = () => {
  const [donors, setDonors]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [bloodFilter, setBlood]   = useState('');
  const [availFilter, setAvail]   = useState('');

  useEffect(() => { loadDonors(); }, [bloodFilter, availFilter]); // eslint-disable-line

  const loadDonors = async () => {
    setLoading(true);
    try {
      const params = {};
      if (bloodFilter) params.bloodGroup = bloodFilter;
      if (availFilter) params.available  = availFilter === 'available' ? 'true' : 'false';
      const { data } = await getDonors(params);
      setDonors(data.donors || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const filtered = donors.filter((d) =>
    !search || d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.location?.city?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="pt-16 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display font-black text-3xl text-dark-50 tracking-tight">Find Blood Donors</h1>
          <p className="text-sm text-dark-100 mt-1">Browse verified donors near you by blood group and availability.</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <input
            type="text"
            placeholder="Search by name or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input flex-1 min-w-48"
          />
          <select value={bloodFilter} onChange={(e) => setBlood(e.target.value)} className="input w-40">
            {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b || 'All Groups'}</option>)}
          </select>
          <select value={availFilter} onChange={(e) => setAvail(e.target.value)} className="input w-44">
            <option value="">All Status</option>
            <option value="available">Available Now</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>

        {/* Results count */}
        {!loading && (
          <p className="text-sm text-dark-200 mb-4">{filtered.length} donor{filtered.length !== 1 ? 's' : ''} found</p>
        )}

        {/* Grid */}
        {loading ? (
          <PageLoader />
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-4xl mb-4 opacity-40">🩸</div>
            <p className="text-dark-100">No donors found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((donor, i) => {
              const color    = COLORS[i % COLORS.length];
              const initials = donor.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
              return (
                <div key={donor._id} className="card hover:border-white/[0.13] hover:-translate-y-1 transition-all">
                  {/* Head */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-base flex-shrink-0"
                      style={{ background: color + '25', color }}>
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-dark-50 truncate">{donor.name}</p>
                      <p className="text-xs text-dark-100">📍 {donor.location?.city || 'Unknown'}</p>
                    </div>
                    <span className={donor.isAvailable ? 'pill-green' : 'pill-gray'}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {donor.isAvailable ? 'Available' : 'Busy'}
                    </span>
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {[
                      ['Blood Group', <span className="font-display font-black text-blood-400 text-sm">{donor.bloodGroup}</span>],
                      ['Donations',   donor.totalDonations],
                      ['Rating',      `⭐ ${donor.rating}`],
                      ['Last Donated', donor.lastDonationDate ? new Date(donor.lastDonationDate).toLocaleDateString('en-IN', { day:'numeric', month:'short' }) : 'N/A'],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-dark-500 rounded-xl px-3 py-2.5">
                        <p className="text-[10px] text-dark-200 mb-1">{label}</p>
                        <p className="text-sm font-semibold text-dark-50">{value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => alert(`Request sent to ${donor.name}. They will be notified.`)}
                      className="btn-primary flex-1 text-sm py-2"
                      disabled={!donor.isAvailable}>
                      📩 Request
                    </button>
                    <a href={`tel:${donor.phone}`} className="btn-outline flex-1 text-sm py-2 text-center">📞 Call</a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FindDonors;
