import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({ dark, setDark }) {
  const { user, logout } = useAuth();
  const linkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-white/20 text-white' : 'text-blue-100 hover:bg-white/10'
    }`;

  return (
    <nav className="sticky top-0 z-50 bg-gradient-to-r from-blue-700 to-indigo-700 shadow-lg">
      <div className="max-w-6xl mx-auto px-4 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2">
        <Link to="/" className="text-white font-bold text-lg">🅿️ SmartPark</Link>
        <div className="flex items-center gap-1 md:gap-2 overflow-x-auto">
          <NavLink to="/" end className={linkClass}>Find Slot</NavLink>
          <NavLink to="/my-bookings" className={linkClass}>My Bookings</NavLink>
          <NavLink to="/profile" className={linkClass}>Vehicles</NavLink>
          {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          <button onClick={() => setDark(!dark)} title="Toggle theme"
            className="px-2 py-2 rounded-lg bg-white/10 text-white">
            {dark ? '☀️' : '🌙'}
          </button>
          <button
            onClick={logout}
            className="ml-2 px-3 py-2 text-sm rounded-lg bg-white text-blue-700 font-semibold hover:bg-blue-50"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
