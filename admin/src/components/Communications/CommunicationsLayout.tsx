import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Mail, LayoutTemplate, Users, BarChart3, Settings } from 'lucide-react';
import { motion } from 'motion/react';

export default function CommunicationsLayout() {
  const location = useLocation();
  const isIndex = location.pathname === '/communications';

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Header */}
      <div className="h-[80px] shrink-0 border-b border-white/5 bg-surface/50 backdrop-blur-md flex items-center px-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Communications</h1>
          <p className="text-sm text-gray-400 mt-1">Manage email campaigns, templates, and audiences.</p>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Secondary Sidebar */}
        <div className="w-[240px] bg-surface/30 border-r border-white/5 shrink-0 flex flex-col p-4 gap-2">
          <NavItem to="/communications" icon={<LayoutDashboard size={18} />} label="Dashboard" end />
          <NavItem to="/communications/campaigns" icon={<Mail size={18} />} label="Campaigns" />
          <NavItem to="/communications/templates" icon={<LayoutTemplate size={18} />} label="Templates" />
          <NavItem to="/communications/audience" icon={<Users size={18} />} label="Audience" />
          <NavItem to="/communications/analytics" icon={<BarChart3 size={18} />} label="Analytics" />
          <NavItem to="/communications/settings" icon={<Settings size={18} />} label="Settings" />
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-background p-8 relative">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

function NavItem({ icon, label, to, end = false }: { icon: React.ReactNode, label: string, to: string, end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `
        relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
        ${isActive
          ? 'bg-primary/20 text-primary border border-primary/20'
          : 'text-gray-400 hover:bg-white/5 hover:text-white'
        }
      `}
    >
      {({ isActive }) => (
        <>
          {icon}
          {label}
          {isActive && (
            <motion.div layoutId="commSidebarActive" className="absolute left-0 w-1 h-full bg-primary rounded-r-full" />
          )}
        </>
      )}
    </NavLink>
  );
}
