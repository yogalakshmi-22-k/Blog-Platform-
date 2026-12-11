import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function MainLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate('/');
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors underline-offset-8 ${
      isActive
        ? 'text-[#0F172A] underline decoration-[#4F46E5] decoration-2'
        : 'text-slate-600 hover:text-[#0F172A] hover:underline hover:decoration-slate-300'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="font-serif text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            YK Blogs
          </Link>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/explore" className={navLinkClass}>
              Explore
            </NavLink>
            <NavLink to="/categories" className={navLinkClass}>
              Categories
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
          </nav>

          {/* Zone 3: Account / Primary Action */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            {isAuthenticated && user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="text-sm font-medium text-[#4F46E5] transition-colors hover:text-[#4338CA] whitespace-nowrap shrink-0"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="text-sm font-medium text-slate-700 transition-colors hover:text-[#0F172A] whitespace-nowrap shrink-0"
                >
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm font-medium text-slate-500 transition-colors hover:text-rose-600 whitespace-nowrap shrink-0"
                >
                  Logout
                </button>
                <Link
                  to="/editor"
                  className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                >
                  Write Post
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-700 transition-colors hover:text-[#0F172A] whitespace-nowrap shrink-0"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="rounded-lg p-2 text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3" aria-label="Mobile Navigation">
              <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
                Home
              </Link>
              <Link to="/explore" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
                Explore
              </Link>
              <Link to="/categories" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
                Categories
              </Link>
              <Link to="/about" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
                About
              </Link>
              <div className="my-2 border-t border-slate-100" />
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-slate-700">
                    Profile & Dashboard
                  </Link>
                  <Link to="/editor" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-[#4F46E5]">
                    Write Post
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-[#4F46E5]">
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="py-1.5 text-left text-sm font-medium text-rose-600"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-3 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-slate-700"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg bg-[#0F172A] py-2 text-center text-sm font-medium text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-sm">
              <Link to="/" className="font-serif text-xl font-bold text-[#0F172A]">
                YK Blogs
              </Link>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                An independent editorial platform for thoughtful writing on technology, programming, education, and modern craft.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-600">
              <Link to="/" className="hover:text-[#0F172A]">Home</Link>
              <Link to="/explore" className="hover:text-[#0F172A]">Explore</Link>
              <Link to="/categories" className="hover:text-[#0F172A]">Categories</Link>
              <Link to="/about" className="hover:text-[#0F172A]">About</Link>
              {isAuthenticated ? (
                <Link to="/dashboard" className="hover:text-[#0F172A]">Dashboard</Link>
              ) : (
                <Link to="/login" className="hover:text-[#0F172A]">Sign In</Link>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <span>&copy; {new Date().getFullYear()} YK Blogs. All rights reserved.</span>
            <span>Built for clear, long-form reading and community dialogue.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
