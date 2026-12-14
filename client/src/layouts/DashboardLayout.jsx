import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const NAV_BY_ROLE = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Students', icon: GraduationCap },
    { to: '/admin/teachers', label: 'Teachers', icon: UserCheck },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/classes', label: 'Classes', icon: BookOpen },
    { to: '/admin/attendance', label: 'Attendance Overview', icon: ClipboardCheck },
    { to: '/admin/reports', label: 'Reports & CSV', icon: FileSpreadsheet },
    { to: '/admin/users', label: 'User Accounts', icon: Users },
  ],
  teacher: [
    { to: '/teacher', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/teacher/classes', label: 'My Classes', icon: BookOpen },
    { to: '/teacher/students', label: 'Student List', icon: GraduationCap },
    { to: '/teacher/mark-attendance', label: 'Mark Attendance', icon: CalendarCheck2 },
    { to: '/teacher/history', label: 'Attendance History', icon: History },
    { to: '/teacher/reports', label: 'Reports & CSV', icon: FileSpreadsheet },
  ],
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/attendance', label: 'My Attendance', icon: CalendarCheck2 },
    { to: '/student/history', label: 'Attendance History', icon: History },
    { to: '/student/monthly-stats', label: 'Monthly Statistics', icon: BarChart3 },
  ],
};

const DashboardLayout = () => {
  const { user, logout, resetDemoData } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully.', 'info');
    navigate('/login');
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      setResetConfirmOpen(false);
      showToast('Demo dataset restored to initial state.', 'success');
      window.location.reload();
    } catch {
      showToast('Failed to reset demo data.', 'error');
    } finally {
      setResetting(false);
    }
  };

  const renderLinks = (onItemClick, isCollapsed = false) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onItemClick}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} rounded-lg py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col bg-slate-900 text-white shrink-0 transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold">
              <ShieldCheck className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <p className="text-sm font-bold tracking-tight text-white">AttendFlow</p>
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">{user?.role} Portal</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderLinks(undefined, collapsed)}

        <div className="border-t border-slate-800 p-3 space-y-1">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            title={collapsed ? 'Reset Demo Data' : undefined}
            className={`flex w-full items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} rounded-lg py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition`}
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Reset Demo Data</span>}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign out' : undefined}
            className={`flex w-full items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} rounded-lg py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex w-72 max-w-full flex-col bg-slate-900 text-white z-10">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <span className="text-sm font-bold">AttendFlow</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setSidebarOpen(false))}
            <div className="border-t border-slate-800 p-4 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setResetConfirmOpen(true);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Demo Data</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-semibold text-slate-900">
                Attendance Management System
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Digital Campus Attendance &amp; Analytics Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm">
              {user?.name?.slice(0, 1)?.toUpperCase() || 'U'}
            </div>
            <span className="hidden md:inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold capitalize text-indigo-700">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDemo}
        loading={resetting}
        title="Reset Demo Data"
        message="This will restore all departments, teachers, classes, students, and attendance records to the initial sample dataset. Any local changes will be replaced."
        confirmLabel="Reset Dataset"
      />
    </div>
  );
};

export default DashboardLayout;
