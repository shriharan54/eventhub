import { useState, useContext, useEffect } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const INTEREST_OPTIONS = ['web dev', 'AI/ML', 'design', 'finance', 'data science', 'product', 'business'];

const Interests = () => {
  const { user, setUser } = useContext(AuthContext);
  const [interests, setInterests] = useState([]);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappReminders, setWhatsappReminders] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setInterests(user.interests || []);
      setWhatsappNumber(user.whatsappNumber || '');
      setWhatsappReminders(user.whatsappReminders || false);
    }
  }, [user]);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async () => {
    try {
      const res = await api.put('/auth/profile', {
        interests,
        whatsappNumber,
        whatsappReminders,
      });
      setUser(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  };

  return (
    <div className="auth-container" style={{ maxWidth: '500px' }}>
      <h2>Your interests</h2>
      <p style={{ color: '#666', marginBottom: '14px' }}>Used to recommend events you'll care about.</p>
      
      <div className="interest-options">
        {INTEREST_OPTIONS.map((tag) => (
          <button
            key={tag}
            className={interests.includes(tag) ? 'tag-pill selected' : 'tag-pill'}
            onClick={() => toggleInterest(tag)}
          >
            {tag}
          </button>
        ))}
      </div>

      <hr style={{ margin: '24px 0', border: 'none', borderTop: '1px solid #e5e5e5' }} />

      <h2>Notification Settings</h2>
      <p style={{ color: '#666', marginBottom: '14px' }}>Get event deadline alerts sent directly to you.</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', cursor: 'pointer', fontWeight: '500' }}>
          <input
            type="checkbox"
            checked={whatsappReminders}
            onChange={(e) => setWhatsappReminders(e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          Enable WhatsApp Reminders
        </label>

        {whatsappReminders && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '13px', color: '#555', fontWeight: '500' }}>WhatsApp Number (with country code, e.g. +919876543210)</span>
            <input
              type="text"
              placeholder="+919876543210"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                fontSize: '14px',
                width: '100%',
              }}
            />
          </div>
        )}
      </div>

      <button className="btn-primary" style={{ width: '100%', padding: '12px' }} onClick={handleSave}>Save Settings</button>
      {saved && <p className="success-text" style={{ textAlign: 'center', marginTop: '12px' }}>Saved successfully!</p>}
    </div>
  );
};

export default Interests;
