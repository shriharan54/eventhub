import { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import CollegeSearchSelect from '../components/CollegeSearchSelect';

const INTEREST_OPTIONS = ['web dev', 'AI/ML', 'design', 'finance', 'data science', 'product', 'business'];

const Signup = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    collegeId: null,
    college: '',
    city: '',
    state: '',
    country: 'India',
    whatsappNumber: '',
    whatsappConsent: false,
  });
  const [interests, setInterests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState('');

  const checkPasswordStrength = (password) => {
    if (!password) {
      setPwStrength('');
      return;
    }
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    const len = password.length;

    if (len >= 8 && hasUpper && hasLower && hasDigit && hasSpecial) {
      setPwStrength('strong');
    } else if (len >= 6 && ((hasUpper && hasLower) || (hasDigit && hasLower) || (hasSpecial && hasLower))) {
      setPwStrength('medium');
    } else {
      setPwStrength('weak');
    }
  };

  useEffect(() => {
    checkPasswordStrength(form.password);
  }, [form.password]);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.college) {
      setError('Please select or enter your college name.');
      return;
    }

    // Strong password check before submitting
    const hasUpper = /[A-Z]/.test(form.password);
    const hasLower = /[a-z]/.test(form.password);
    const hasDigit = /[0-9]/.test(form.password);
    const hasSpecial = /[^A-Za-z0-9]/.test(form.password);
    
    if (form.password.length < 8 || !hasUpper || !hasLower || !hasDigit || !hasSpecial) {
      setError('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/auth/signup', {
        ...form,
        interests,
      });
      login(res.data);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ maxWidth: '600px' }}>
      <h2>Create account</h2>
      <p className="auth-subtitle">Join the EventHub community</p>

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="profile-section-title">Security Credentials</div>
        
        <div className="form-group">
          <label htmlFor="name">Full Name *</label>
          <input
            id="name"
            type="text"
            placeholder="John Doe"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email Address *</label>
          <input
            id="email"
            type="email"
            placeholder="john@college.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password *</label>
          <div className="password-input-wrapper">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Min 8 chars, uppercase, digit, special"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? '👁️' : '🙈'}
            </button>
          </div>
          {pwStrength && (
            <div className={`password-strength-indicator ${pwStrength}`}>
              Password Strength: <strong>{pwStrength}</strong>
            </div>
          )}
        </div>

        <div className="profile-section-title">College & Location Info</div>

        <CollegeSearchSelect
          value={form.college}
          onChange={({ collegeId, collegeName }) => setForm((prev) => ({ ...prev, collegeId, college: collegeName }))}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group">
            <label htmlFor="city">City *</label>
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
            <label htmlFor="state">State *</label>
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
          <label htmlFor="country">Country *</label>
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

        <div className="profile-section-title">Notification Preferences</div>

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

        <div className="profile-section-title">Pick Your Interests</div>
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

        <button type="submit" className="btn-primary" style={{ marginTop: '16px' }} disabled={loading}>
          {loading ? 'Registering...' : 'Sign up'}
        </button>
      </form>

      <p className="signup-toggle-text">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
};

export default Signup;
