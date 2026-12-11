import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookHeart,
  Bot,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/badges', label: 'Achievement Badges', icon: Award },
  { to: '/diary', label: 'Personal Diary', icon: BookHeart },
  { to: '/notes', label: 'My Notes', icon: NotebookPen },
  { to: '/companion', label: 'AI Companion', icon: Bot },
];

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Employee Dashboard',
  '/badges': 'Achievement Badges',
  '/diary': 'Digital Personal Diary',
  '/notes': 'Technical Work Notebook',
  '/companion': 'AI Personal Companion',
  '/settings': 'Profile Settings',
};

export function AppLayout() {
  const { employee, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const pageTitle = PAGE_TITLES[location.pathname] || 'UPLIFT';
  const isStaticViewportPage =
    location.pathname === '/companion' || location.pathname === '/notes';

  const initials =
    employee?.name
      ?.split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U';

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      className={`flex bg-uplift-bg text-uplift-text ${
        isStaticViewportPage ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Desktop Fixed Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed left-0 top-0 z-40 h-[100dvh] bg-uplift-navy text-white transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <BrandLogo collapsed={sidebarCollapsed} dark />
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-5 space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={sidebarCollapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-uplift-teal text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                } ${sidebarCollapsed ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto shrink-0 p-3 border-t border-white/10 space-y-1">
          <NavLink
            to="/settings"
            title={sidebarCollapsed ? 'Profile Settings' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              } ${sidebarCollapsed ? 'justify-center px-2' : ''}`
            }
          >
            <Settings className="h-5 w-5 shrink-0" />
            {!sidebarCollapsed && <span>Profile Settings</span>}
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition-colors ${
              sidebarCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-uplift-navy/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] h-[100dvh] bg-uplift-navy text-white flex flex-col z-10 shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
              <BrandLogo dark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-5 space-y-1.5">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-uplift-teal text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto shrink-0 p-3 border-t border-white/10 space-y-1">
              <NavLink
                to="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Settings className="h-5 w-5" />
                <span>Profile Settings</span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          isStaticViewportPage ? 'min-h-0 h-full overflow-hidden' : ''
        } ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}
      >
        {/* Top Navigation */}
        <header className="h-16 shrink-0 bg-white border-b border-uplift-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-uplift-navy hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo collapsed />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-uplift-navy truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* Employee Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              className="flex items-center gap-2.5 py-1.5 px-2.5 rounded-xl hover:bg-slate-100 transition"
            >
              {employee?.avatarUrl ? (
                <img
                  src={employee.avatarUrl}
                  alt={employee.name}
                  className="h-9 w-9 rounded-full object-cover border border-uplift-border shrink-0"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-uplift-navy text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-sm font-semibold text-uplift-navy leading-tight">
                  {employee?.name}
                </p>
                <p className="text-xs text-uplift-muted leading-tight">
                  {employee?.email}
                </p>
              </div>
            </button>

            {profileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setProfileMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-uplift-border shadow-lg py-2 z-20">
                  <div className="px-4 py-2 border-b border-uplift-border">
                    <p className="text-sm font-semibold text-uplift-navy truncate">
                      {employee?.name}
                    </p>
                    <p className="text-xs text-uplift-muted truncate">{employee?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-uplift-text hover:bg-slate-50 transition"
                  >
                    <User className="h-4 w-4 text-uplift-muted" />
                    <span>Profile Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto ${
            isStaticViewportPage ? 'min-h-0 overflow-hidden flex flex-col' : ''
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
