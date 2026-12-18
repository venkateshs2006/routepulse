import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, Crown, LogOut, Menu, ShieldCheck, Star, MapPin, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) =>
    location.pathname === path
      ? 'bg-brand-50 text-brand-700 font-semibold'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <span>RoutePulse</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 md:flex">
          {user && (
            <>
              <Link to="/" className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/')}`}>
                Plan & Trips
              </Link>
              <Link to="/tracking" className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/tracking')}`}>
                <MapPin className="h-4 w-4 text-brand-600" />
                GPS & Alerts
              </Link>
              <Link to="/places" className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/places')}`}>
                <Star className="h-4 w-4" />
                Places & Reviews
              </Link>
              <Link to="/subscription" className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/subscription')}`}>
                <Crown className="h-4 w-4 text-amber-500" />
                Pro Pass
              </Link>
              {user.role === 'ROLE_ADMIN' && (
                <Link
                  to="/admin"
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/admin')}`}
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Admin Portal
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-800">{user.name}</p>
                <p className="text-xs text-slate-500">
                  {user.subscriptionStatus === 'ACTIVE_PRO' ? 'Pro Traveler' : 'Pay-Per-Tour'}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Sign In
              </Link>
              <Link to="/register" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {user ? (
            <div className="flex flex-col gap-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Plan & Trips
              </Link>
              <Link to="/tracking" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                GPS & Alerts
              </Link>
              <Link to="/places" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Places & Reviews
              </Link>
              <Link to="/subscription" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Pro Pass & Payments
              </Link>
              {user.role === 'ROLE_ADMIN' && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50">
                  Admin Portal
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Logout ({user.name})
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700">
                Sign In
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="rounded-lg bg-brand-600 px-3 py-2 text-center text-sm font-medium text-white">
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
