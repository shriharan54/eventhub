import { useState, useContext, useEffect } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import CollegeSearchSelect from '../components/CollegeSearchSelect';

const INTEREST_OPTIONS = ['web dev', 'AI/ML', 'design', 'finance', 'data science', 'product', 'business'];

const Profile = () => {
  const { user, setUser } = useContext(AuthContext);

  const [form, setForm] = useState({
    name: '',
    collegeId: null,
    college: '',
    city: '',
    state: '',
    country: '',
    whatsappNumber: '',
    whatsappConsent: false,
  });
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        collegeId: user.collegeId?._id || user.collegeId || null,
        college: user.collegeId?.name || user.college || '',
        city: user.city || '',
        state: user.state || '',
        country: user.country || '',
        whatsappNumber: user.whatsappNumber || '',
        whatsappConsent: user.whatsappConsent || false,
      });
      setInterests(user.interests || []);
    }
  }, [user]);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setError('');

    try {
      const res = await api.put('/auth/profile', {
        ...form,
        interests,
      });
      setUser(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ maxWidth: '600px', margin: '40px auto' }}>
      <h2>Your Profile Settings</h2>
      <p className="auth-subtitle">Keep your information updated to receive targeted recommendations and notifications.</p>

      {saved && (
        <div className="sync-banner" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857' }}>
          <strong>✓ Saved:</strong> Profile updated successfully. Recommendations have been refreshed!
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSave}>
        <div className="profile-section-title">Personal Information</div>

        <div className="form-group">
          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            disabled={loading}
          />
        </div>

        <div className="profile-section-title">College & Location Details</div>

        <CollegeSearchSelect
          value={form.college}
          onChange={({ collegeId, collegeName }) => setForm((prev) => ({ ...prev, collegeId, college: collegeName }))}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group">
            <label htmlFor="city">City</label>
            <input
              id="city"
              type="text"
              placeholder="e.g. Perundurai"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <label htmlFor="state">State</label>
            <input
              id="state"
              type="text"
              placeholder="e.g. Tamil Nadu"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
              disabled={loading}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="country">Country</label>
          <input
            id="country"
            type="text"
            placeholder="e.g. India"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
            required
            disabled={loading}
          />
        </div>

        <div className="profile-section-title">WhatsApp Alerts Preferences</div>

        <div className="form-group">
          <label htmlFor="whatsapp">Your WhatsApp number (optional)</label>
          <input
            id="whatsapp"
            type="text"
            placeholder="e.g. +919876543210"
            value={form.whatsappNumber}
            onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            disabled={loading}
          />
          <small style={{ display: 'block', color: '#64748b', marginTop: '4px', fontSize: '12px' }}>
            Enter your own WhatsApp number if you wish to receive deadline reminders. The system sender number remains private on the server.
          </small>
        </div>

        <div className="checkbox-group">
          <input
            id="consent"
            type="checkbox"
            checked={form.whatsappConsent}
            onChange={(e) => setForm({ ...form, whatsappConsent: e.target.checked })}
            disabled={loading}
          />
          <label htmlFor="consent">
            I explicitly opt in and consent to receive deadline reminders for my bookmarked events on WhatsApp.
          </label>
        </div>

        <div className="profile-section-title">Interests (used for custom recommendations)</div>
        <div className="interest-options">
          {INTEREST_OPTIONS.map((tag) => (
            <button
              type="button"
              key={tag}
              className={interests.includes(tag) ? 'tag-pill selected' : 'tag-pill'}
              onClick={() => toggleInterest(tag)}
              disabled={loading}
            >
              {tag}
            </button>
          ))}
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: '24px', width: '100%' }} disabled={loading}>
          {loading ? 'Saving Changes...' : 'Save Profile Details'}
        </button>
      </form>
    </div>
  );
};

export default Profile;
