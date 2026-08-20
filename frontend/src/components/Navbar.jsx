import { Link, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo">EventHub</Link>
      <div className="nav-links">
        <Link to="/">Home</Link>
        {user ? (
          <>
            <Link to="/bookmarks">My Bookmarks</Link>
            <Link to="/profile">Profile</Link>
            {(user.role === 'admin' || user.role === 'organizer') && (
              <Link to="/admin" style={{ color: '#4f46e5', fontWeight: '700' }}>
                Admin Panel
              </Link>
            )}
            <span className="nav-user">Hi, {user.name || user.email}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/signup">Signup</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
