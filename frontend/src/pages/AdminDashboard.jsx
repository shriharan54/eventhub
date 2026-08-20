import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import CollegeSearchSelect from '../components/CollegeSearchSelect';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState('suggestions');
  const [pendingColleges, setPendingColleges] = useState([]);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // State for merging a college
  const [mergeTargetMap, setMergeTargetMap] = useState({});

  // State for resolving an event match
  const [eventCollegeMap, setEventCollegeMap] = useState({});

  const fetchPendingData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/colleges/admin/pending');
      setPendingColleges(res.data.pendingColleges || []);
      setPendingEvents(res.data.pendingEvents || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load admin pending queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'organizer')) {
      fetchPendingData();
    }
  }, [user]);

  if (!user || (user.role !== 'admin' && user.role !== 'organizer')) {
    return (
      <div className="container center-text error-text">
        <h2>Access Denied</h2>
        <p>You must be an administrator or organizer to access the directory maintenance portal.</p>
      </div>
    );
  }

  const handleApproveCollege = async (collegeId) => {
    try {
      const res = await api.post('/colleges/admin/approve', { collegeId, action: 'approve' });
      setStatusMsg(res.data.message);
      fetchPendingData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Approval failed.');
    }
  };

  const handleRejectCollege = async (collegeId) => {
    try {
      const res = await api.post('/colleges/admin/reject', { collegeId });
      setStatusMsg(res.data.message);
      fetchPendingData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Rejection failed.');
    }
  };

  const handleMergeCollege = async (collegeId) => {
    const targetCollegeId = mergeTargetMap[collegeId];
    if (!targetCollegeId) {
      alert('Please search and select a verified target college to merge into.');
      return;
    }

    try {
      const res = await api.post('/colleges/admin/approve', {
        collegeId,
        action: 'merge',
        targetCollegeId,
      });
      setStatusMsg(res.data.message);
      fetchPendingData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Merge failed.');
    }
  };

  const handleResolveEvent = async (eventId, audienceType) => {
    const selectedCollegeId = eventCollegeMap[eventId];
    const collegeIds = selectedCollegeId ? [selectedCollegeId] : [];

    try {
      const res = await api.post('/colleges/admin/resolve-event', {
        eventId,
        collegeIds,
        audienceType: collegeIds.length > 0 ? 'college_specific' : audienceType,
      });
      setStatusMsg(res.data.message);
      fetchPendingData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update event match.');
    }
  };

  const handleTriggerSync = async () => {
    setStatusMsg('Running event synchronization...');
    try {
      const res = await api.post('/events/sync');
      setStatusMsg(`Sync completed! Created: ${res.data.created}, Updated: ${res.data.updated}`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Sync failed.');
    }
  };

  const handleTriggerReminders = async () => {
    setStatusMsg('Running deadline reminder check worker...');
    try {
      const res = await api.get('/events/reminders/run');
      setStatusMsg(res.data.message || 'Reminder worker executed.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Reminder trigger failed.');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '1000px' }}>
      <div className="section-heading" style={{ marginBottom: '16px' }}>
        <div>
          <p className="eyebrow">Maintenance & Governance Portal</p>
          <h2>Admin Dashboard</h2>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={handleTriggerSync} className="btn-secondary" style={{ fontSize: '13px' }}>🔄 Trigger Sync</button>
          <button onClick={handleTriggerReminders} className="btn-secondary" style={{ fontSize: '13px' }}>📩 Run Reminders Worker</button>
        </div>
      </div>

      {statusMsg && (
        <div className="sync-banner" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', marginBottom: '20px' }}>
          <strong>Action Result:</strong> {statusMsg}
        </div>
      )}

      {errorMsg && <div className="error-banner" style={{ marginBottom: '20px' }}>{errorMsg}</div>}

      {/* Tabs Header */}
      <div style={{ display: 'flex', gap: '12px', borderBottom: '2px solid #e2e8f0', marginBottom: '24px' }}>
        <button
          onClick={() => setActiveTab('suggestions')}
          style={{
            padding: '12px 20px',
            border: 'none',
            background: 'none',
            fontWeight: '700',
            fontSize: '15px',
            cursor: 'pointer',
            color: activeTab === 'suggestions' ? '#4f46e5' : '#64748b',
            borderBottom: activeTab === 'suggestions' ? '3px solid #4f46e5' : 'none',
          }}
        >
          Pending College Suggestions ({pendingColleges.length})
        </button>

        <button
          onClick={() => setActiveTab('events')}
          style={{
            padding: '12px 20px',
            border: 'none',
            background: 'none',
            fontWeight: '700',
            fontSize: '15px',
            cursor: 'pointer',
            color: activeTab === 'events' ? '#4f46e5' : '#64748b',
            borderBottom: activeTab === 'events' ? '3px solid #4f46e5' : 'none',
          }}
        >
          Uncertain Event Importer Matches ({pendingEvents.length})
        </button>
      </div>

      {loading && <p className="center-text">Loading maintenance queue...</p>}

      {/* TAB 1: PENDING COLLEGE SUGGESTIONS */}
      {!loading && activeTab === 'suggestions' && (
        <div>
          {pendingColleges.length === 0 ? (
            <div className="empty-state">
              <h3>No pending college suggestions</h3>
              <p>All student-submitted institution records have been reviewed and verified.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {pendingColleges.map((col) => (
                <div
                  key={col._id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ fontSize: '18px', color: '#0f172a' }}>{col.name}</h3>
                      <p style={{ fontSize: '13px', color: '#64748b' }}>
                        Type: <strong>{col.institutionType}</strong> • Location: <strong>{col.city}, {col.state}</strong> ({col.country})
                      </p>
                      {col.suggestedBy && (
                        <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                          Suggested by: {col.suggestedBy.name} ({col.suggestedBy.email})
                        </p>
                      )}
                    </div>
                    <span className="source-badge" style={{ background: '#fef3c7', color: '#b45309', borderColor: '#fde68a' }}>
                      Pending Approval
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginTop: '8px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                    <button onClick={() => handleApproveCollege(col._id)} className="btn-primary" style={{ padding: '6px 14px', fontSize: '13px' }}>
                      ✓ Approve & Verify
                    </button>

                    <button onClick={() => handleRejectCollege(col._id)} className="btn-danger" style={{ padding: '6px 14px', fontSize: '13px' }}>
                      ✕ Reject
                    </button>

                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', flex: 1, maxWidth: '400px' }}>
                      <CollegeSearchSelect
                        value=""
                        onChange={({ collegeId }) => setMergeTargetMap((prev) => ({ ...prev, [col._id]: collegeId }))}
                      />
                      <button onClick={() => handleMergeCollege(col._id)} className="btn-secondary" style={{ padding: '8px 12px', fontSize: '12px', whiteSpace: 'nowrap' }}>
                        🔗 Merge into selected
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UNCERTAIN EVENT MATCHES */}
      {!loading && activeTab === 'events' && (
        <div>
          {pendingEvents.length === 0 ? (
            <div className="empty-state">
              <h3>No uncertain event matches</h3>
              <p>All automated Devfolio & Unstop event import matches are verified.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {pendingEvents.map((evt) => (
                <div
                  key={evt._id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ fontSize: '18px', color: '#0f172a' }}>{evt.title}</h3>
                      <p style={{ fontSize: '13px', color: '#64748b' }}>
                        Source: <strong>{evt.source}</strong> • Organizer: <strong>{evt.organizer}</strong>
                      </p>
                    </div>
                    <span className="source-badge" style={{ background: '#fef3c7', color: '#b45309' }}>
                      Review Needed
                    </span>
                  </div>

                  {evt.uncertainColleges && evt.uncertainColleges.length > 0 && (
                    <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', fontSize: '13px' }}>
                      <strong>Extracted unverified college text:</strong> {evt.uncertainColleges.join(', ')}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '12px', alignItems: 'center' }}>
                    <CollegeSearchSelect
                      value=""
                      onChange={({ collegeId }) => setEventCollegeMap((prev) => ({ ...prev, [evt._id]: collegeId }))}
                    />

                    <button onClick={() => handleResolveEvent(evt._id, 'college_specific')} className="btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }}>
                      Link College
                    </button>

                    <button onClick={() => handleResolveEvent(evt._id, 'public')} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>
                      Set Public / Open to All
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
