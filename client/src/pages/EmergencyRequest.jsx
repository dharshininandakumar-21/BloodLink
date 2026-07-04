import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRequest } from '../services/api';
import { getCurrentPosition } from '../utils/geolocation';
import Alert from '../components/Common/Alert';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const EmergencyRequest = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    patientName: '', patientAge: '', bloodGroup: '', unitsNeeded: '1',
    urgency: 'critical', hospitalName: '', hospitalAddress: '',
    department: '', contactNumber: '', additionalNotes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const [locating, setLocating] = useState(false);
  const [coords, setCoords]   = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const getLocation = async () => {
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      setCoords(pos);
      setSuccess('📍 Location captured successfully.');
    } catch (err) {
      setError('Could not get location: ' + err.message);
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.bloodGroup) { setError('Please select a blood group.'); return; }
    if (!form.patientName || !form.hospitalName) { setError('Patient name and hospital are required.'); return; }

    setLoading(true);
    try {
      const payload = {
        ...form,
        patientAge:   parseInt(form.patientAge),
        unitsNeeded:  parseInt(form.unitsNeeded),
        hospitalLat:  coords?.lat || 0,
        hospitalLng:  coords?.lng || 0,
      };
      const { data } = await createRequest(payload);
      navigate(data.request?.assignedDonor
        ? `/tracking/${data.request._id}`
        : '/dashboard/requester'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-16 min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 bg-blood-900/30 border border-blood-600/30 rounded-full px-4 py-1.5 text-xs text-blood-400 font-semibold mb-4">
            🚨 Emergency Blood Request
          </div>
          <h1 className="font-display font-black text-3xl text-dark-50 tracking-tight">Request Blood Now</h1>
          <p className="text-sm text-dark-100 mt-2">Our system will notify nearby matching donors instantly.</p>
        </div>

        {error   && <Alert type="error"   message={error}   onClose={() => setError('')} />}
        {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Patient Info */}
          <div className="card">
            <p className="form-section-title">Patient Information</p>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Patient Name *</label>
                <input name="patientName" required className="input" placeholder="Full name" value={form.patientName} onChange={handleChange} /></div>
              <div><label className="label">Age *</label>
                <input name="patientAge" type="number" required className="input" placeholder="Age" min={1} max={120} value={form.patientAge} onChange={handleChange} /></div>
            </div>
          </div>

          {/* Blood Requirements */}
          <div className="card">
            <p className="form-section-title">Blood Requirements</p>
            <label className="label mb-3">Select Blood Group *</label>
            <div className="grid grid-cols-4 gap-2 mb-5">
              {BLOOD_GROUPS.map((bg) => (
                <button key={bg} type="button" onClick={() => setForm({ ...form, bloodGroup: bg })}
                  className={`py-3.5 rounded-xl border text-sm font-black font-display transition-all ${
                    form.bloodGroup === bg
                      ? 'border-blood-600 bg-blood-900/30 text-blood-400'
                      : 'border-white/10 bg-dark-500 text-dark-200 hover:border-white/20 hover:text-dark-50'
                  }`}>
                  {bg}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Units Needed *</label>
                <select name="unitsNeeded" className="input" value={form.unitsNeeded} onChange={handleChange}>
                  {[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n} unit{n > 1 ? 's' : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Urgency Level</label>
                <div className="grid grid-cols-3 gap-2 mt-1">
                  {[['critical','🔴','Critical'],['high','🟠','High'],['normal','🟢','Normal']].map(([v,icon,label]) => (
                    <button key={v} type="button" onClick={() => setForm({ ...form, urgency: v })}
                      className={`py-2 rounded-xl border text-xs font-medium transition-all ${
                        form.urgency === v
                          ? v === 'critical' ? 'border-blood-600 bg-blood-900/30 text-blood-400'
                          : v === 'high'     ? 'border-amber-500 bg-amber-900/20 text-amber-400'
                          :                   'border-emerald-500 bg-emerald-900/20 text-emerald-400'
                          : 'border-white/10 bg-dark-500 text-dark-200 hover:border-white/20'
                      }`}>
                      {icon} {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Hospital Details */}
          <div className="card">
            <div className="flex items-center justify-between mb-1">
              <p className="form-section-title mb-0">Hospital Details</p>
              <button type="button" onClick={getLocation} disabled={locating}
                className="btn-outline text-xs px-3 py-1.5 flex items-center gap-1.5">
                {locating ? <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" /> : '📍'}
                {coords ? 'Location set' : 'Use My Location'}
              </button>
            </div>
            <div className="space-y-3 mt-3">
              <div><label className="label">Hospital Name *</label>
                <input name="hospitalName" required className="input" placeholder="e.g. Apollo Hospital" value={form.hospitalName} onChange={handleChange} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Department / Ward</label>
                  <input name="department" className="input" placeholder="e.g. ICU, Ward 4B" value={form.department} onChange={handleChange} /></div>
                <div><label className="label">Contact Number</label>
                  <input name="contactNumber" className="input" placeholder="Doctor / Nurse" value={form.contactNumber} onChange={handleChange} /></div>
              </div>
              <div><label className="label">Additional Notes</label>
                <textarea name="additionalNotes" className="input" rows={3} placeholder="Any special instructions..." value={form.additionalNotes} onChange={handleChange} /></div>
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full bg-blood-600 text-white font-display font-bold text-lg py-4 rounded-2xl transition-all hover:bg-blood-500 disabled:opacity-50 hover:shadow-xl hover:shadow-blood-900/30">
            {loading ? (
              <span className="flex items-center justify-center gap-3">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Submitting Request...
              </span>
            ) : '🚨 Submit Emergency Request — Find Donors Now'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EmergencyRequest;
