import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';

const INSTITUTION_TYPES = ['Engineering', 'University', 'Arts & Science', 'Medical', 'Management', 'Other'];

const CollegeSearchSelect = ({ value, onChange, onAutoFillLocation }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [options, setOptions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState(null);

  // Modal state for suggesting a missing college
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [suggestForm, setSuggestForm] = useState({
    name: '',
    shortName: '',
    city: '',
    state: '',
    country: 'India',
    institutionType: 'Engineering',
  });
  const [suggestError, setSuggestError] = useState('');
  const [suggestSuccess, setSuggestSuccess] = useState('');
  const [suggesting, setSuggesting] = useState(false);

  const wrapperRef = useRef(null);

  useEffect(() => {
    // If value (collegeName or collegeId object) is provided externally
    if (value) {
      if (typeof value === 'object' && value.name) {
        setSelectedCollege(value);
        setSearchTerm(value.name);
      } else if (typeof value === 'string') {
        setSearchTerm(value);
      }
    }
  }, [value]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch search results from backend
  const fetchColleges = async (query) => {
    setLoading(true);
    try {
      const res = await api.get('/colleges/search', { params: { q: query } });
      setOptions(res.data);
    } catch (err) {
      console.error('Failed to search colleges', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isOpen) {
        fetchColleges(searchTerm);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  const handleSelect = (college) => {
    setSelectedCollege(college);
    setSearchTerm(college.name);
    setIsOpen(false);
    onChange({ collegeId: college._id, collegeName: college.name });

    // Auto-fill city and state if location callback provided
    if (onAutoFillLocation) {
      onAutoFillLocation({
        city: college.city || '',
        state: college.state || '',
        country: college.country || 'India',
      });
    }
  };

  const handleInputChange = (e) => {
    const text = e.target.value;
    setSearchTerm(text);
    setSelectedCollege(null);
    setIsOpen(true);
    onChange({ collegeId: null, collegeName: text });
  };

  const handleSuggestSubmit = async (e) => {
    e.preventDefault();
    setSuggestError('');
    setSuggestSuccess('');

    if (!suggestForm.name.trim()) {
      setSuggestError('College name is required.');
      return;
    }

    setSuggesting(true);
    try {
      const res = await api.post('/colleges/suggest', suggestForm);
      const newCollege = res.data.college;
      setSuggestSuccess(res.data.message || 'College suggested successfully!');
      
      // Auto-select the newly suggested college
      if (newCollege) {
        handleSelect(newCollege);
      }
      setTimeout(() => {
        setShowSuggestModal(false);
        setSuggestSuccess('');
      }, 1500);
    } catch (err) {
      setSuggestError(err.response?.data?.message || 'Failed to submit suggestion.');
    } finally {
      setSuggesting(false);
    }
  };

  return (
    <div className="form-group" ref={wrapperRef} style={{ position: 'relative' }}>
      <label htmlFor="college-search">College / University Name *</label>
      <input
        id="college-search"
        type="text"
        placeholder="Start typing your college (e.g. Kongu, Anna, PSG, IIT...)"
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={() => {
          setIsOpen(true);
          fetchColleges(searchTerm);
        }}
        autoComplete="off"
        required
      />

      {/* Autocomplete Dropdown List */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 50,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
            maxHeight: '260px',
            overflowY: 'auto',
            marginTop: '4px',
          }}
        >
          {loading && <p style={{ padding: '12px', fontSize: '13px', color: '#64748b' }}>Searching colleges...</p>}

          {!loading && options.length === 0 && (
            <div style={{ padding: '14px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
              No matching colleges found for "{searchTerm}".
            </div>
          )}

          {!loading &&
            options.map((col) => (
              <div
                key={col._id}
                onClick={() => handleSelect(col)}
                style={{
                  padding: '10px 14px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f1f5f9',
                  transition: 'background 0.15s ease',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <div>
                  <div style={{ fontWeight: '600', fontSize: '14px', color: '#0f172a' }}>{col.name}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    {col.city ? `${col.city}, ` : ''}{col.state}
                  </div>
                </div>
                {col.shortName && (
                  <span
                    style={{
                      background: '#e0e7ff',
                      color: '#4338ca',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: '700',
                    }}
                  >
                    {col.shortName}
                  </span>
                )}
              </div>
            ))}

          {/* Suggest College Banner Action */}
          <div
            onClick={() => {
              setIsOpen(false);
              setSuggestForm((prev) => ({ ...prev, name: searchTerm }));
              setShowSuggestModal(true);
            }}
            style={{
              padding: '12px 14px',
              background: '#f0fdf4',
              color: '#15803d',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
              borderTop: '1px solid #dcfce7',
              textAlign: 'center',
            }}
          >
            ➕ Could not find your college? Click here to suggest it
          </div>
        </div>
      )}

      {/* Modal for Suggesting a New College */}
      {showSuggestModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '480px',
              width: '100%',
              padding: '32px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '700' }}>Suggest Your College</h3>
              <button
                type="button"
                onClick={() => setShowSuggestModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
              If your institution is not in our database, submit its details below. Our admin team will verify it.
            </p>

            {suggestError && <div className="error-banner">{suggestError}</div>}
            {suggestSuccess && (
              <div className="sync-banner" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857' }}>
                {suggestSuccess}
              </div>
            )}

            <form onSubmit={handleSuggestSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label>College Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. St. Xavier's Engineering College"
                  value={suggestForm.name}
                  onChange={(e) => setSuggestForm({ ...suggestForm, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Abbreviation / Short Name</label>
                  <input
                    type="text"
                    placeholder="e.g. SXEC"
                    value={suggestForm.shortName}
                    onChange={(e) => setSuggestForm({ ...suggestForm, shortName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Institution Type</label>
                  <select
                    value={suggestForm.institutionType}
                    onChange={(e) => setSuggestForm({ ...suggestForm, institutionType: e.target.value })}
                  >
                    {INSTITUTION_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    placeholder="e.g. Tirunelveli"
                    value={suggestForm.city}
                    onChange={(e) => setSuggestForm({ ...suggestForm, city: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <input
                    type="text"
                    placeholder="e.g. Tamil Nadu"
                    value={suggestForm.state}
                    onChange={(e) => setSuggestForm({ ...suggestForm, state: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowSuggestModal(false)} style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={suggesting} style={{ flex: 1 }}>
                  {suggesting ? 'Submitting...' : 'Submit Suggestion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollegeSearchSelect;
