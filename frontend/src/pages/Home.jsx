import { useContext, useEffect, useState } from 'react';
import api from '../api/axios';
import EventCard from '../components/EventCard';
import { AuthContext } from '../context/AuthContext';

const CATEGORIES = ['All', 'Hackathon', 'Competition', 'Webinar', 'Workshop', 'Conference', 'Contest', 'Course', 'Internship', 'Other'];
const SOURCES = ['All', 'devfolio', 'unstop', 'manual'];

const Home = () => {
  const { user } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [category, setCategory] = useState('All');
  const [source, setSource] = useState('All');
  const [sort, setSort] = useState('deadline');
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
      const res = await api.get('/events', { params });
      setEvents(res.data);
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setLoadError('Cannot reach the backend server. Start it with cd backend && npm run dev.');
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
      console.error(err);
    }
  };

  const fetchBookmarks = async () => {
    if (!user) return;
    try {
      const res = await api.get('/bookmarks');
      setBookmarkedIds(res.data.filter((b) => b.event).map((b) => b.event._id));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, source, sort, minPrize, search]);

  useEffect(() => {
    fetchRecommended();
    fetchBookmarks();
    fetchSyncStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toggleBookmark = async (eventId) => {
    if (!user) return alert('Please login to bookmark events');
    if (bookmarkedIds.includes(eventId)) {
      await api.delete(`/bookmarks/${eventId}`);
      setBookmarkedIds(bookmarkedIds.filter((id) => id !== eventId));
    } else {
      await api.post(`/bookmarks/${eventId}`);
      setBookmarkedIds([...bookmarkedIds, eventId]);
    }
  };

  const lastSync = syncStatus?.lastSync?.finishedAt
    ? new Date(syncStatus.lastSync.finishedAt).toLocaleString()
    : 'Not run yet';

  return (
    <div className="container">
      {syncStatus && (
        <div className="sync-banner">
          <strong>Automatic event updates:</strong> {syncStatus.enabled ? 'Active' : 'Disabled'}.
          <span> Daily check: {syncStatus.schedule}. Last completed: {lastSync}.</span>
        </div>
      )}

      {loadError && <div className="error-banner"><strong>Could not load events.</strong> {loadError}</div>}

      {user && recommended.length > 0 && (
        <section>
          <h2>Recommended for you</h2>
          <div className="event-grid">
            {recommended.map((event) => (
              <EventCard key={event._id} event={event} isBookmarked={bookmarkedIds.includes(event._id)} onToggleBookmark={toggleBookmark} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Live opportunity index</p>
            <h2>All events</h2>
          </div>
          <span className="event-count">{events.length} shown</span>
        </div>
        <div className="filters">
          <input type="text" placeholder="Search title, tags, organizer..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {SOURCES.map((item) => <option key={item} value={item}>{item === 'All' ? 'All sources' : item}</option>)}
          </select>
          <input className="prize-filter" type="number" min="0" placeholder="Min prize" value={minPrize} onChange={(e) => setMinPrize(e.target.value)} />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="deadline">Soonest deadline</option>
            <option value="prize_desc">Highest prize</option>
          </select>
        </div>

        {loading && <p className="center-text">Loading events...</p>}
        {!loading && !loadError && events.length === 0 && <p className="center-text">No events match these filters. The daily importer may not have completed yet.</p>}
        <div className="event-grid">
          {events.map((event) => <EventCard key={event._id} event={event} isBookmarked={bookmarkedIds.includes(event._id)} onToggleBookmark={toggleBookmark} />)}
        </div>
      </section>
    </div>
  );
};

export default Home;
