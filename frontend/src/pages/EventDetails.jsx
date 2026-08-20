import { useContext, useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);

  const [event, setEvent] = useState(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/events/${id}`)
      .then((res) => {
        setEvent(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Could not load this event.');
        setLoading(false);
      });

    if (user) {
      api.get('/bookmarks').then((res) => {
        setIsBookmarked(res.data.some((b) => b.event?._id === id));
      });
    }
  }, [id, user]);

  const toggleBookmark = async () => {
    if (!user) {
      navigate('/login', {
        state: {
          message: 'Please log in first to bookmark this event.',
          from: location.pathname + location.search,
          autoBookmarkEventId: id,
        },
      });
      return;
    }

    try {
      if (isBookmarked) {
        await api.delete(`/bookmarks/${id}`);
        setIsBookmarked(false);
      } else {
        await api.post(`/bookmarks/${id}`);
        setIsBookmarked(true);
      }
    } catch (err) {
      console.error('Bookmark toggle failed', err);
    }
  };

  if (error) return <p className="center-text error-text">{error}</p>;
  if (loading || !event) return <p className="center-text">Loading event details...</p>;

  const prizeAmount = event.prize?.amount ? `${event.prize.currency || 'INR'} ${Number(event.prize.amount).toLocaleString()}` : null;
  const sourceLabel = event.source && event.source !== 'manual' ? `Imported from ${event.source}` : 'Added manually';

  return (
    <div className="container event-details-container">
      <div className="event-details">
        <div className="detail-topline">
          <span className="badge">{event.category}</span>
          <span className={`status-badge status-${event.status || 'upcoming'}`}>{event.status || 'upcoming'}</span>
        </div>

        {event.recommendationReason && (
          <div className="recommendation-reason" style={{ width: 'fit-content', marginTop: '8px' }}>
            <span>✨ {event.recommendationReason}</span>
          </div>
        )}

        <h1>{event.title}</h1>
        <p className="event-org">By {event.organizer} • {event.location}</p>

        <div className="detail-grid">
          {event.deadline && (
            <div className="detail-item">
              <span>Registration deadline</span>
              <strong>{new Date(event.deadline).toLocaleString()}</strong>
            </div>
          )}
          {event.eventDate && (
            <div className="detail-item">
              <span>Event date</span>
              <strong>{new Date(event.eventDate).toLocaleString()}</strong>
            </div>
          )}
          <div className="detail-item prize-detail">
            <span>Total prize pool</span>
            <strong>{prizeAmount || 'Not specified'}</strong>
          </div>
          <div className="detail-item">
            <span>Participation Type</span>
            <strong>{event.isOnline ? 'Online / Remote' : 'Offline / On-site'}</strong>
          </div>
        </div>

        <div style={{ marginTop: '16px' }}>
          <h3 style={{ marginBottom: '8px' }}>About the opportunity</h3>
          <p style={{ lineHeight: '1.7', color: '#334155' }}>{event.description}</p>
        </div>

        {event.prize?.description && (
          <div className="prize-section">
            <h3>Prize and rewards</h3>
            <p>{event.prize.description}</p>
          </div>
        )}

        <div className="event-tags" style={{ margin: '16px 0' }}>
          {event.tags?.map((tag) => <span key={tag} className="tag-pill">{tag}</span>)}
        </div>

        <p className="source-note">
          {sourceLabel}. Last updated {event.lastSyncedAt ? new Date(event.lastSyncedAt).toLocaleString() : new Date(event.updatedAt).toLocaleString()}.
        </p>

        <div className="event-card-footer" style={{ marginTop: '24px' }}>
          {event.link && (
            <a href={event.link} target="_blank" rel="noreferrer" className="btn-primary" style={{ flex: 2 }}>
              Apply / Register
            </a>
          )}
          <button className={isBookmarked ? 'btn-bookmarked' : 'btn-secondary'} onClick={toggleBookmark} style={{ flex: 1 }}>
            {isBookmarked ? 'Bookmarked ✓' : 'Bookmark'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
