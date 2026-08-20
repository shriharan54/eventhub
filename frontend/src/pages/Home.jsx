import { useContext, useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import EventCard from '../components/EventCard';
import { AuthContext } from '../context/AuthContext';

const CATEGORIES = ['All', 'Hackathon', 'Competition', 'Webinar', 'Workshop', 'Conference', 'Contest', 'Course', 'Internship', 'Other'];
const SOURCES = ['All', 'devfolio', 'unstop', 'manual'];

const Home = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [category, setCategory] = useState('All');
  const [source, setSource] = useState('All');
  const [sort, setSort] = useState('deadline');
  const [scope, setScope] = useState('all');
  const [minPrize, setMinPrize] = useState('');
  const [search, setSearch] = useState('');
  const [syncStatus, setSyncStatus] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = { sort };
      if (category !== 'All') params.category = category;
      if (source !== 'All') params.source = source;
      if (search) params.search = search;
      if (minPrize) params.minPrize = minPrize;
      if (scope !== 'all') {
        params.scope = scope;
        params.userCollege = user?.college || '';
        params.userCity = user?.city || '';
        params.userState = user?.state || '';
      }
      const res = await api.get('/events', { params });
      setEvents(res.data);
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setLoadError('Cannot reach the backend server. Start the backend with npm run dev.');
      } else {
        setLoadError(err.response?.data?.message || 'Failed to load events.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSyncStatus = async () => {
    try {
      const res = await api.get('/events/sync/status');
      setSyncStatus(res.data);
    } catch (err) {
      console.error('Failed to load sync status', err);
    }
  };

  const fetchRecommended = async () => {
    if (!user) return;
    try {
      const res = await api.get('/events/recommended');
      setRecommended(res.data);
    } catch (err) {
      console.error('Failed to fetch recommended events', err);
    }
  };

  const fetchBookmarks = async () => {
    if (!user) return;
    try {
      const res = await api.get('/bookmarks');
      setBookmarkedIds(res.data.filter((b) => b.event).map((b) => b.event._id));
    } catch (err) {
      console.error('Failed to fetch bookmarks', err);
    }
  };

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, source, sort, scope, minPrize, search]);

  useEffect(() => {
    fetchRecommended();
    fetchBookmarks();
    fetchSyncStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toggleBookmark = async (eventId) => {
    if (!user) {
      navigate('/login', {
        state: {
          message: 'Please log in first to bookmark this event.',
          from: location.pathname + location.search,
          autoBookmarkEventId: eventId,
        },
      });
      return;
    }

    try {
      if (bookmarkedIds.includes(eventId)) {
        await api.delete(`/bookmarks/${eventId}`);
        setBookmarkedIds(bookmarkedIds.filter((id) => id !== eventId));
      } else {
        await api.post(`/bookmarks/${eventId}`);
        setBookmarkedIds([...bookmarkedIds, eventId]);
      }
    } catch (err) {
      console.error('Bookmark toggle failed', err);
    }
  };

  const handleResetFilters = () => {
    setCategory('All');
    setSource('All');
    setMinPrize('');
    setSearch('');
    setScope('all');
    setSort('deadline');
  };

  const lastSync = syncStatus?.lastSync?.finishedAt
    ? new Date(syncStatus.lastSync.finishedAt).toLocaleString()
    : 'Not run yet';

  return (
    <div className="container">
      {/* Synchronization Banner */}
      {syncStatus && (
        <div className="sync-banner">
          <div>
            <strong>🔄 Automatic Sync Status:</strong> {syncStatus.enabled ? 'Active' : 'Disabled'}.
            <span> Check interval: {syncStatus.schedule}. Last run: {lastSync}.</span>
          </div>
        </div>
      )}

      {/* Error banner */}
      {loadError && (
        <div className="error-banner">
          <strong>⚠️ Could not load events:</strong> {loadError}
          <button onClick={fetchEvents} className="btn-secondary" style={{ marginLeft: 'auto', padding: '4px 12px' }}>Retry</button>
        </div>
      )}

      {/* Personalized results / Recommendations */}
      {user ? (
        recommended.length > 0 && (
          <section>
            <h2>Tailored for you</h2>
            <p className="eyebrow" style={{ marginTop: '-12px', marginBottom: '16px' }}>Based on your institution ({user.college || 'Not set'}), city ({user.city || 'Not set'}), and interests</p>
            <div className="event-grid">
              {recommended.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  isBookmarked={bookmarkedIds.includes(event._id)}
                  onToggleBookmark={toggleBookmark}
                />
              ))}
            </div>
          </section>
        )
      ) : (
        <div className="recommended-prompt">
          <h3>Unlock Universal College Recommendations</h3>
          <p>Sign up or log in to select your college from our searchable directory and get tailored opportunities.</p>
          <Link to="/login" className="btn-primary" style={{ display: 'inline-flex' }}>Log In / Sign Up</Link>
        </div>
      )}

      {/* All events Section */}
      <section style={{ marginTop: '40px' }}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Explore Live Opportunities</p>
            <h2>All events</h2>
          </div>
          {!loading && <span className="event-count">{events.length} events listed</span>}
        </div>

        {/* Audience Scope Pills */}
        <div className="scope-filters" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          <button className={scope === 'all' ? 'tag-pill selected' : 'tag-pill'} onClick={() => setScope('all')}>
            🌐 All Events
          </button>
          {user && user.college && (
            <button className={scope === 'my_college' ? 'tag-pill selected' : 'tag-pill'} onClick={() => setScope('my_college')}>
              🏫 My College ({user.college.length > 20 ? user.college.slice(0, 20) + '...' : user.college})
            </button>
          )}
          {user && user.city && (
            <button className={scope === 'my_city' ? 'tag-pill selected' : 'tag-pill'} onClick={() => setScope('my_city')}>
              📍 My City ({user.city})
            </button>
          )}
          {user && user.state && (
            <button className={scope === 'my_state' ? 'tag-pill selected' : 'tag-pill'} onClick={() => setScope('my_state')}>
              🗺️ My State ({user.state})
            </button>
          )}
          <button className={scope === 'online' ? 'tag-pill selected' : 'tag-pill'} onClick={() => setScope('online')}>
            💻 Online Events
          </button>
          <button className={scope === 'everyone' ? 'tag-pill selected' : 'tag-pill'} onClick={() => setScope('everyone')}>
            👥 Open to Everyone
          </button>
        </div>

        {/* Filters */}
        <div className="filters">
          <input
            type="text"
            placeholder="Search titles, organizers, tags, colleges..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>)}
          </select>
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {SOURCES.map((item) => <option key={item} value={item}>{item === 'All' ? 'All sources' : item}</option>)}
          </select>
          <input
            className="prize-filter"
            type="number"
            min="0"
            placeholder="Min prize"
            value={minPrize}
            onChange={(e) => setMinPrize(e.target.value)}
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="deadline">Soonest deadline</option>
            <option value="prize_desc">Highest prize</option>
          </select>
        </div>

        {/* Loading shimmer state */}
        {loading && (
          <div className="event-grid">
            <div className="shimmer-card"></div>
            <div className="shimmer-card"></div>
            <div className="shimmer-card"></div>
          </div>
        )}

        {/* Empty state */}
        {!loading && !loadError && events.length === 0 && (
          <div className="empty-state">
            <h3>No matching events found</h3>
            <p>We couldn't find any opportunities matching your filters. Try clearing your search query or selecting a different filter.</p>
            <button onClick={handleResetFilters} className="btn-primary">Clear all filters</button>
          </div>
        )}

        {/* Event grid */}
        {!loading && (
          <div className="event-grid">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                isBookmarked={bookmarkedIds.includes(event._id)}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
