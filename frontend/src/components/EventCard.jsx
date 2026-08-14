import { Link } from 'react-router-dom';

const daysLeft = (deadline) => {
  if (!deadline) return null;
  const diff = new Date(deadline) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const formatPrize = (prize) => {
  if (!prize?.amount) return prize?.description || 'Prize details unavailable';
  return `${prize.currency || 'INR'} ${Number(prize.amount).toLocaleString()}`;
};

const EventCard = ({ event, isBookmarked, onToggleBookmark }) => {
  const left = daysLeft(event.deadline);
  const imported = event.source && event.source !== 'manual';

  return (
    <div className="event-card">
      <div className="event-card-header">
        <div className="badge-row">
          <span className="badge">{event.category}</span>
          {imported && <span className="source-badge">{event.source}</span>}
        </div>
        {left !== null && (
          <span className={`deadline-tag ${left <= 3 ? 'urgent' : ''}`}>
            {left > 0 ? `${left} day(s) left` : 'Closed'}
          </span>
        )}
      </div>
      <h3>{event.title}</h3>
      <p className="event-org">{event.organizer} • {event.location}</p>
      <p className="event-prize">Prize: {formatPrize(event.prize)}</p>
      {event.prize?.description && event.prize.amount > 0 && (
        <p className="event-prize-description">{event.prize.description}</p>
      )}
      <p className="event-desc">{event.description}</p>
      <div className="event-tags">
        {event.tags?.map((tag) => <span key={tag} className="tag-pill">{tag}</span>)}
      </div>
      <div className="event-card-footer">
        <Link to={`/events/${event._id}`} className="btn-secondary">View details</Link>
        {onToggleBookmark && (
          <button
            className={isBookmarked ? 'btn-bookmarked' : 'btn-primary'}
            onClick={() => onToggleBookmark(event._id)}
          >
            {isBookmarked ? 'Bookmarked ✓' : 'Bookmark'}
          </button>
        )}
      </div>
    </div>
  );
};

export default EventCard;
