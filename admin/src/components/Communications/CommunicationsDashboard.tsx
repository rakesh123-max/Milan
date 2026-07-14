import { Mail, CheckCircle2, XCircle, MousePointerClick, Eye, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, useEffect } from 'react';
import { supabase } from '../../supabase';

export default function CommunicationsDashboard() {
  const [stats, setStats] = useState({
    totalSent: 0,
    delivered: 0,
    failed: 0,
    activeTemplates: 0,
  });

  useEffect(() => {
    async function loadStats() {
      // Mocking stats for now. In production, this would be a Supabase RPC or aggregate query.
      const { count: templatesCount } = await supabase.from('comm_templates').select('*', { count: 'exact', head: true });
      const { count: totalSent } = await supabase.from('comm_logs').select('*', { count: 'exact', head: true });
      const { count: delivered } = await supabase.from('comm_logs').select('*', { count: 'exact', head: true }).eq('status', 'delivered');
      const { count: failed } = await supabase.from('comm_logs').select('*', { count: 'exact', head: true }).eq('status', 'failed');

      setStats({
        totalSent: totalSent || 0,
        delivered: delivered || 0,
        failed: failed || 0,
        activeTemplates: templatesCount || 0,
      });
    }
    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-white">Communications Dashboard</h2>
        <p className="text-sm text-gray-400 mt-1">Overview of your email campaigns and performance.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Sent"
          value={stats.totalSent.toString()}
          icon={<Mail className="w-5 h-5 text-blue-400" />}
          trend="+12%"
          delay={0.1}
        />
        <StatCard
          title="Delivered"
          value={stats.delivered.toString()}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          trend="98.5%"
          delay={0.2}
        />
        <StatCard
          title="Failed / Bounced"
          value={stats.failed.toString()}
          icon={<XCircle className="w-5 h-5 text-red-400" />}
          trend="1.5%"
          delay={0.3}
        />
        <StatCard
          title="Active Templates"
          value={stats.activeTemplates.toString()}
          icon={<Clock className="w-5 h-5 text-purple-400" />}
          delay={0.4}
        />
      </div>

      {/* Placeholder for Recent Campaigns */}
      <div className="mt-8 bg-surface rounded-2xl border border-white/5 p-6">
        <h3 className="text-lg font-bold text-white mb-4">Recent Campaigns</h3>
        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
          <Mail className="w-12 h-12 mb-4 opacity-20" />
          <p>No recent campaigns found.</p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend, delay }: { title: string, value: string, icon: React.ReactNode, trend?: string, delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-surface p-6 rounded-2xl border border-white/5 relative overflow-hidden group"
    >
      <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110 group-hover:-rotate-12 duration-500">
        {icon}
      </div>
      <div className="relative z-10 flex flex-col h-full justify-between">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-lg bg-white/5 backdrop-blur-md border border-white/10">
            {icon}
          </div>
          <p className="text-sm font-semibold text-gray-400">{title}</p>
        </div>
        <div className="flex items-end justify-between">
          <h3 className="text-4xl font-black text-white tracking-tight">{value}</h3>
          {trend && (
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${trend.startsWith('+') || parseFloat(trend) > 90 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
              {trend}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
