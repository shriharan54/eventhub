import { useState, useContext, useEffect } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const INTEREST_OPTIONS = ['web dev', 'AI/ML', 'design', 'finance', 'data science', 'product', 'business'];

const Interests = () => {
  const { user, setUser } = useContext(AuthContext);
  const [interests, setInterests] = useState([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) setInterests(user.interests || []);
  }, [user]);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async () => {
    const res = await api.put('/auth/interests', { interests });
    setUser(res.data);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="auth-container">
      <h2>Your interests</h2>
      <p>Used to recommend events you'll care about.</p>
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
      <button className="btn-primary" onClick={handleSave}>Save</button>
      {saved && <p className="success-text">Saved!</p>}
    </div>
  );
};

export default Interests;
