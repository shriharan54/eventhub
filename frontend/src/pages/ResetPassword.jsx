import { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState('');

  const checkPasswordStrength = (pw) => {
    if (!pw) {
      setPwStrength('');
      return;
    }
    const hasUpper = /[A-Z]/.test(pw);
    const hasLower = /[a-z]/.test(pw);
    const hasDigit = /[0-9]/.test(pw);
    const hasSpecial = /[^A-Za-z0-9]/.test(pw);
    const len = pw.length;

    if (len >= 8 && hasUpper && hasLower && hasDigit && hasSpecial) {
      setPwStrength('strong');
    } else if (len >= 6 && ((hasUpper && hasLower) || (hasDigit && hasLower) || (hasSpecial && hasLower))) {
      setPwStrength('medium');
    } else {
      setPwStrength('weak');
    }
  };

  useEffect(() => {
    checkPasswordStrength(password);
  }, [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Strong password check
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    
    if (password.length < 8 || !hasUpper || !hasLower || !hasDigit || !hasSpecial) {
      setError('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.');
      return;
    }

    if (!token) {
      setError('Password reset token is missing. Please check your recovery link.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/auth/reset-password', {
        token,
        newPassword: password,
      });
      setMessage(res.data.message || 'Password has been reset successfully!');
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. The link may have expired or is invalid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h2>Create New Password</h2>
      <p className="auth-subtitle">Set your new secure password to access your account.</p>

      {message && (
        <div className="sync-banner" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857' }}>
          <strong>🎉 Success:</strong> {message} Redirecting to login page...
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      {!message && (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="password">New Password</label>
            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min 8 chars, uppercase, digit, special"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: '8px' }} disabled={loading}>
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      )}

      <p className="signup-toggle-text">
        Need to log in instead? <Link to="/login">Go to Login</Link>
      </p>
    </div>
  );
};

export default ResetPassword;
