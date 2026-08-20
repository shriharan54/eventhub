import { useState, useContext, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [redirectMessage, setRedirectMessage] = useState('');

  useEffect(() => {
    if (location.state?.message) {
      setRedirectMessage(location.state.message);
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', form);
      const userData = res.data;

      // Handle auto-bookmarking if the user was redirected due to bookmark action
      if (location.state?.autoBookmarkEventId) {
        try {
          // Temporarily attach header token manually since axios interceptor runs on next requests
          await api.post(`/bookmarks/${location.state.autoBookmarkEventId}`, {}, {
            headers: { Authorization: `Bearer ${userData.token}` }
          });
        } catch (bmErr) {
          console.error('Failed to auto-bookmark event after login', bmErr);
        }
      }

      login(userData);
      
      // Return to original page if specified, otherwise home
      const destination = location.state?.from || '/';
      navigate(destination);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h2>Welcome Back</h2>
      <p className="auth-subtitle">Log in to your EventHub account</p>

      {redirectMessage && (
        <div className="error-banner" style={{ background: '#fef3c7', border: '1px solid #f59e0b', color: '#b45309' }}>
          <strong>ℹ️ Action Required:</strong> {redirectMessage}
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="name@college.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <div className="password-input-wrapper">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? '👁️' : '🙈'}
            </button>
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: '8px' }} disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <div className="auth-links">
        <Link to="/forgot-password">Forgot password?</Link>
      </div>

      <p className="signup-toggle-text">
        New to EventHub? <Link to="/signup">Create an account</Link>
      </p>
    </div>
  );
};

export default Login;
