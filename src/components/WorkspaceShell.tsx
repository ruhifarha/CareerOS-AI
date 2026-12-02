import React, { useState } from 'react';
import {
  LayoutDashboard,
  UserCircle,
  Compass,
  Map,
  BarChart3,
  BookOpen,
  FolderGit2,
  Calendar,
  Bot,
  Menu,
  X,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import type { AppPage, StudentWorkspace } from '../types/career.ts';

interface WorkspaceShellProps {
  activePage: AppPage;
  workspace: StudentWorkspace;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
  onResetDemo: () => Promise<void>;
  onSwitchAccount: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'Student Profile', icon: UserCircle },
  { id: 'discovery', label: 'Career Discovery', icon: Compass },
  { id: 'roadmap', label: 'Career Roadmap', icon: Map },
  { id: 'skill-gap', label: 'Skill Gap Analysis', icon: BarChart3 },
  { id: 'learning', label: 'Learning & Upskilling', icon: BookOpen },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'opportunities', label: 'Opportunities', icon: Calendar },
  { id: 'agent', label: 'AI Career Agent', icon: Bot },
];

export function WorkspaceShell({
  activePage,
  workspace,
  onNavigate,
  onLogout,
  onResetDemo,
  onSwitchAccount,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  async function handleReset() {
    setResetting(true);
    try {
      await onResetDemo();
    } finally {
      setResetting(false);
    }
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1426] text-white w-[264px]">
      <div className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          CareerOS
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Student summary block */}
      <div className="px-5 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          {workspace.profile.isDemo && !avatarError ? (
            <img
              src="/src/assets/images/avatar_demo_student_1796227099656.jpg"
              alt={workspace.profile.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center font-display font-bold text-sm text-white shrink-0">
              {workspace.profile.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{workspace.profile.name}</p>
            <p className="text-xs text-slate-400 truncate">
              {workspace.profile.year} · {workspace.profile.branch}
            </p>
          </div>
        </div>
        {workspace.profile.isDemo && (
          <p className="mt-2.5 text-[11px] font-medium text-blue-300">
            Demo Preview Workspace · Sample Data
          </p>
        )}
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom account actions */}
      <div className="p-4 border-t border-slate-800/80 space-y-2">
        {workspace.profile.isDemo && (
          <>
            <button
              type="button"
              onClick={onSwitchAccount}
              className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Create Personal Account
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="w-full py-2 px-3 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-300 flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resetting ? 'Resetting...' : 'Reset Demo Data'}</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2 px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{workspace.profile.isDemo ? 'Exit Demo' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>CareerOS</span>
                <span aria-hidden="true">/</span>
                <span className="truncate">{activeNav.label}</span>
              </div>
              <h1 className="font-display text-lg font-bold text-[#0B1426] truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block text-right">
              <p className="text-[11px] text-slate-500">Target Career</p>
              <p className="text-xs font-semibold text-[#0B1426] max-w-[220px] truncate">
                {workspace.selectedCareer || 'Not selected yet'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agent')}
              className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#0B1426] to-indigo-700 text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask AI Agent</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
