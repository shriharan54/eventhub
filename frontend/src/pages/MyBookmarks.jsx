import { useEffect, useState } from 'react';
import api from '../api/axios';
import EventCard from '../components/EventCard';

const MyBookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);

  const fetchBookmarks = async () => {
    const res = await api.get('/bookmarks');
    setBookmarks(res.data);
  };

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const removeBookmark = async (eventId) => {
    await api.delete(`/bookmarks/${eventId}`);
    fetchBookmarks();
  };

  return (
    <div className="container">
      <h2>My bookmarked events</h2>
      {bookmarks.length === 0 && <p>You haven't bookmarked any events yet.</p>}
      <div className="event-grid">
        {bookmarks.map((b) => (
          <EventCard
            key={b._id}
            event={b.event}
            isBookmarked={true}
            onToggleBookmark={removeBookmark}
          />
        ))}
      </div>
    </div>
  );
};

export default MyBookmarks;
