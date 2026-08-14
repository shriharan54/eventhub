import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const EventDetails = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const [event, setEvent] = useState(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load this event.'));
    if (user) {
      api.get('/bookmarks').then((res) => {
        setIsBookmarked(res.data.some((b) => b.event?._id === id));
      });
    }
  }, [id, user]);

  const toggleBookmark = async () => {
    if (!user) return alert('Please login to bookmark events');
    if (isBookmarked) {
      await api.delete(`/bookmarks/${id}`);
      setIsBookmarked(false);
    } else {
      await api.post(`/bookmarks/${id}`);
      setIsBookmarked(true);
    }
  };

  if (error) return <p className="center-text error-text">{error}</p>;
  if (!event) return <p className="center-text">Loading...</p>;

  const prizeAmount = event.prize?.amount ? `${event.prize.currency || 'INR'} ${Number(event.prize.amount).toLocaleString()}` : null;
  const sourceLabel = event.source && event.source !== 'manual' ? `Imported from ${event.source}` : 'Added manually';

  return (
    <div className="container">
      <div className="event-details">
        <div className="detail-topline">
          <span className="badge">{event.category}</span>
          <span className={`status-badge status-${event.status || 'upcoming'}`}>{event.status || 'upcoming'}</span>
        </div>
        <h1>{event.title}</h1>
        <p className="event-org">By {event.organizer} • {event.location}</p>
        <p>{event.description}</p>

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
          <div className="detail-item prize-detail"><span>Total prize</span><strong>{prizeAmount || 'Not specified'}</strong></div>
        </div>

        {event.prize?.description && <div className="prize-section"><h3>Prize and rewards</h3><p>{event.prize.description}</p></div>}

        <div className="event-tags">
          {event.tags?.map((tag) => <span key={tag} className="tag-pill">{tag}</span>)}
        </div>
        <p className="source-note">{sourceLabel}. Last updated {event.lastSyncedAt ? new Date(event.lastSyncedAt).toLocaleString() : new Date(event.updatedAt).toLocaleString()}.</p>
        <div className="event-card-footer">
          {event.link && <a href={event.link} target="_blank" rel="noreferrer" className="btn-primary">Apply / register</a>}
          <button className={isBookmarked ? 'btn-bookmarked' : 'btn-secondary'} onClick={toggleBookmark}>
            {isBookmarked ? 'Bookmarked ✓' : 'Bookmark'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
