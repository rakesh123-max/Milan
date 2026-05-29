import { useState } from 'react';
import { useAdminStore } from '../store';
import { Search, Ban, CheckCircle, XCircle } from 'lucide-react';


export default function UserManagement() {
  const { users, banUser, approveRequest, rejectRequest } = useAdminStore();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = users.filter(u => 
    u.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-8 lg:p-12 pb-6 shrink-0">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">User Directory</h1>
            <p className="text-gray-400 text-sm">Manage all registered accounts on the platform.</p>
          </div>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by ID or Email..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10" 
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 lg:px-12 pb-12">
        <div className="glass-card overflow-hidden min-h-[500px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-black/40 border-b border-white/10 text-[11px] uppercase tracking-widest text-gray-400">
                <th className="p-5 font-bold">User Information</th>
                <th className="p-5 font-bold text-center">Status</th>
                <th className="p-5 font-bold text-center">Verification</th>
                <th className="p-5 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                  <td className="p-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-surface-light border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                        {user.imageUrl ? (
                          <img src={user.imageUrl} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-bold text-gray-500">{user.email ? user.email[0].toUpperCase() : '?'}</span>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-white text-sm">{user.name || 'Incomplete Profile'}</p>
                        <p className="text-xs text-gray-400 font-mono mt-1">{user.id}</p>
                        {user.email && <p className="text-xs text-gray-500 mt-0.5">{user.email}</p>}
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-5 text-center">
                    {user.isBanned ? (
                      <span className="badge bg-danger/20 text-danger border border-danger/30">Banned</span>
                    ) : (
                      <span className="badge bg-success/10 text-success border border-success/20">Active</span>
                    )}
                  </td>

                  <td className="p-5 text-center">
                    <span className={`badge ${
                      user.verificationStatus === 'approved' ? 'bg-success/20 text-success border border-success/30' :
                      user.verificationStatus === 'pending' ? 'bg-yellow-400/20 text-yellow-400 border border-yellow-400/30' :
                      user.verificationStatus === 'rejected' ? 'bg-danger/20 text-danger border border-danger/30' :
                      'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                    }`}>
                      {user.verificationStatus || 'Incomplete'}
                    </span>
                  </td>

                  <td className="p-5">
                    <div className="flex items-center justify-end gap-2 opacity-20 group-hover:opacity-100 transition-opacity">
                      {user.verificationStatus === 'pending' && (
                        <>
                          <button onClick={() => approveRequest(user.id)} className="w-8 h-8 rounded-full bg-success/20 text-success flex items-center justify-center hover:bg-success hover:text-white transition-colors" title="Force Approve">
                            <CheckCircle size={16} />
                          </button>
                          <button onClick={() => rejectRequest(user.id)} className="w-8 h-8 rounded-full bg-danger/20 text-danger flex items-center justify-center hover:bg-danger hover:text-white transition-colors" title="Force Reject">
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                      
                      <button 
                        onClick={() => banUser(user.id, !user.isBanned)} 
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          user.isBanned 
                            ? 'bg-gray-500/20 text-gray-400 hover:bg-gray-500 hover:text-white' 
                            : 'bg-danger/20 text-danger hover:bg-danger hover:text-white'
                        }`}
                        title={user.isBanned ? "Unban User" : "Ban User"}
                      >
                        <Ban size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-gray-500">
                    <p className="text-sm font-bold uppercase tracking-widest">No users found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
