import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-lg text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <NavLink to="/" className="text-lg font-bold text-slate-900">
          🎟️ Ticket<span className="text-indigo-600">Hub</span>
        </NavLink>

        {user && (
          <nav className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/my-bookings" className={linkClass}>My Bookings</NavLink>
            {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            <span className="ml-2 hidden text-sm text-slate-500 sm:inline">Hi, {user.name.split(' ')[0]}</span>
            <button
              onClick={handleLogout}
              className="ml-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Log out
            </button>
          </nav>
        )}
      </div>
    </header>
  )
}