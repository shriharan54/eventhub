import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message || 'If your email is registered in our database, you will receive a password reset link shortly.');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h2>Recover Password</h2>
      <p className="auth-subtitle">Enter your registered email address to receive a secure recovery link.</p>

      {message && (
        <div className="sync-banner" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857' }}>
          <strong>📩 Email Sent:</strong> {message}
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      {!message && (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              placeholder="name@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: '8px' }} disabled={loading}>
            {loading ? 'Sending Request...' : 'Send Recovery Link'}
          </button>
        </form>
      )}

      <p className="signup-toggle-text">
        Remember your password? <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
};

export default ForgotPassword;
