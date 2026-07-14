import { Outlet, NavLink } from 'react-router-dom';
import { useAdminStore } from '../store';
import { LogOut, LayoutDashboard, Users, Settings, ShieldAlert, BadgeCheck, MessageSquare, Trash2, Store, Mail } from 'lucide-react';
import { motion } from 'motion/react';
export default function Layout() {
  const { logout, user, error, clearError } = useAdminStore();

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <div className="w-[280px] bg-surface border-r border-white/5 flex flex-col z-10 shrink-0">
        <div className="h-[80px] border-b border-white/5 flex items-center px-6 gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center shadow-lg shadow-primary/20">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-white tracking-wide">Milan Admin</h2>
            <p className="text-[10px] text-primary uppercase font-bold tracking-widest">Production</p>
          </div>
        </div>

        <div className="flex-1 py-8 px-4 flex flex-col gap-3 overflow-y-auto">
          <SidebarItem to="/" icon={<LayoutDashboard size={20} />} label="Overview" />
          <SidebarItem to="/queue" icon={<BadgeCheck size={20} />} label="Verification Queue" />
          <SidebarItem to="/users" icon={<Users size={20} />} label="User Management" />
          <SidebarItem to="/communications" icon={<Mail size={20} />} label="Communications" />
          <SidebarItem to="/feedback" icon={<MessageSquare size={20} />} label="Feedback" />
          <SidebarItem to="/deletions" icon={<Trash2 size={20} />} label="Account Deletions" />
          <SidebarItem to="/monetization" icon={<Store size={20} />} label="Monetization" />
          <SidebarItem to="/settings" icon={<Settings size={20} />} label="System Settings" />
        </div>

        <div className="p-6 border-t border-white/5 bg-black/10">
          <div className="mb-4">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Current Session</p>
            <p className="text-sm font-semibold text-gray-300 truncate">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-danger/10 text-danger font-bold text-sm border border-danger/20 hover:bg-danger/20 hover:border-danger/40 transition-colors"
          >
            <LogOut size={16} /> Terminate Session
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {error && (
          <div className="bg-red-500/10 border-b border-red-500/20 px-6 py-4 flex items-center justify-between text-white shrink-0 relative z-50 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <ShieldAlert className="text-red-400 w-5 h-5 shrink-0 animate-pulse" />
              <p className="text-sm font-semibold tracking-wide">
                <span className="font-bold text-red-400 uppercase text-xs mr-2">Action Failed:</span>
                {error}
              </p>
            </div>
            <button
              onClick={clearError}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold transition-all border border-white/5"
            >
              Dismiss
            </button>
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}

function SidebarItem({ icon, label, to }: { icon: React.ReactNode, label: string, to: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `
        relative w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-300
        ${isActive
          ? 'bg-primary/10 text-primary border border-primary/20 shadow-[inset_0_0_20px_rgba(139,92,246,0.05)]'
          : 'text-gray-400 hover:bg-white/5 hover:text-white'
        }
      `}
    >
      {({ isActive }) => (
        <>
          {icon}
          {label}
          {isActive && (
            <motion.div layoutId="sidebarActive" className="absolute right-3 w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_10px_rgba(139,92,246,0.8)]" />
          )}
        </>
      )}
    </NavLink>
  );
}
