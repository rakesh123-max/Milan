import { useAdminStore } from '../store';
import { Users, UserCheck, UserX, Activity } from 'lucide-react';

export default function Overview() {
  const { users, requests } = useAdminStore();

  const stats = {
    totalUsers: users.length,
    verifiedUsers: users.filter(u => u.isVerified).length,
    pendingQueue: requests.filter(r => r.status === 'pending').length,
    bannedUsers: users.filter(u => u.isBanned).length,
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 lg:p-12">
      <div className="mb-10">
        <h1 className="text-3xl font-black text-white mb-2">Platform Overview</h1>
        <p className="text-gray-400 text-sm">Real-time statistics for the Soulbound Marwadi platform.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-12">
        <StatCard 
          icon={<Users className="w-8 h-8 text-blue-400" />} 
          label="Total Registered Users" 
          value={stats.totalUsers} 
          bg="bg-blue-500/10" border="border-blue-500/20"
        />
        <StatCard 
          icon={<UserCheck className="w-8 h-8 text-success" />} 
          label="Verified Profiles" 
          value={stats.verifiedUsers} 
          bg="bg-success/10" border="border-success/20"
        />
        <StatCard 
          icon={<Activity className="w-8 h-8 text-yellow-400" />} 
          label="Pending Verifications" 
          value={stats.pendingQueue} 
          bg="bg-yellow-400/10" border="border-yellow-400/20"
        />
        <StatCard 
          icon={<UserX className="w-8 h-8 text-danger" />} 
          label="Banned Accounts" 
          value={stats.bannedUsers} 
          bg="bg-danger/10" border="border-danger/20"
        />
      </div>

      {/* Recent Activity Table (Mocked layout for visual structure) */}
      <div className="glass-card overflow-hidden">
        <div className="p-6 border-b border-white/5 bg-black/20">
          <h3 className="text-lg font-bold text-white">Recent Registrations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-xs uppercase tracking-wider text-gray-400">
                <th className="p-4 font-semibold">User ID</th>
                <th className="p-4 font-semibold">Email</th>
                <th className="p-4 font-semibold">Joined At</th>
                <th className="p-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.slice(0, 5).map(user => (
                <tr key={user.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="p-4 text-sm font-mono text-gray-300">{user.id}</td>
                  <td className="p-4 text-sm text-gray-300">{user.email || 'N/A'}</td>
                  <td className="p-4 text-sm text-gray-400">
                    {user.createdAt instanceof Date ? user.createdAt.toLocaleDateString() : 'Unknown'}
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                      user.isBanned ? 'bg-danger/20 text-danger border border-danger/30' :
                      user.isVerified ? 'bg-success/20 text-success border border-success/30' :
                      'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                    }`}>
                      {user.isBanned ? 'Banned' : user.isVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={4} className="p-8 text-center text-gray-500">No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, bg, border }: { icon: React.ReactNode, label: string, value: number, bg: string, border: string }) {
  return (
    <div className={`glass-card p-6 flex items-center gap-6 ${border} hover:scale-[1.02] transition-transform`}>
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${bg} shadow-lg`}>
        {icon}
      </div>
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-4xl font-black text-white tracking-tight">{value}</p>
      </div>
    </div>
  );
}
