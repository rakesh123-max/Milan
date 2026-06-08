import { useState } from 'react';
import { useAdminStore } from '../store';
import { Trash2, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

export default function DeletionRequests() {
  const { deletionRequests, approveDeletion, rejectDeletion } = useAdminStore();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  const filteredRequests = deletionRequests.filter(req => filter === 'all' || req.status === filter);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'approved': return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'rejected': return 'text-red-500 bg-red-500/10 border-red-500/20';
      default: return 'text-gray-500 bg-gray-500/10 border-gray-500/20';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="shrink-0 px-8 py-6 border-b border-white/5 flex items-center justify-between bg-surface/50">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            <Trash2 className="text-danger" />
            Account Deletions
          </h1>
          <p className="text-sm text-gray-400 mt-1">Manage user data purge requests (GDPR)</p>
        </div>
      </div>

      <div className="px-8 py-4 border-b border-white/5 bg-surface/30 flex gap-4 overflow-x-auto shrink-0">
        <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>All Requests</FilterButton>
        <FilterButton active={filter === 'pending'} onClick={() => setFilter('pending')}>Pending</FilterButton>
        <FilterButton active={filter === 'approved'} onClick={() => setFilter('approved')}>Approved</FilterButton>
        <FilterButton active={filter === 'rejected'} onClick={() => setFilter('rejected')}>Rejected</FilterButton>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        {filteredRequests.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-500">
            <Trash2 className="w-16 h-16 mb-4 opacity-50" />
            <h2 className="text-xl font-bold text-gray-300">No requests found</h2>
            <p className="mt-2">No deletion requests match the current filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 max-w-4xl mx-auto">
            {filteredRequests.map(req => (
              <div key={req.id} className="bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-6 border-b border-white/5 flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-danger/10 text-danger border border-danger/20 uppercase tracking-wider">
                        {req.reason}
                      </span>
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold border uppercase tracking-wider ${getStatusColor(req.status)}`}>
                        {req.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">Delete Account Data</h3>
                    <p className="text-sm text-gray-400">User: <span className="text-white font-medium">{req.userName}</span></p>
                    <p className="text-xs text-gray-500 mt-1">{new Date(req.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                <div className="p-6 flex-1 text-sm text-gray-300">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">User Comment</h4>
                  {req.comment ? (
                    <p className="italic bg-black/20 p-4 rounded-xl border border-white/5">"{req.comment}"</p>
                  ) : (
                    <p className="text-gray-600 italic">No additional comment provided.</p>
                  )}

                  {req.rejectionReason && (
                    <div className="mt-4 p-4 bg-danger/10 border border-danger/20 rounded-xl">
                      <h4 className="text-xs font-bold text-danger uppercase tracking-wider mb-1">Rejection Reason</h4>
                      <p className="text-danger">{req.rejectionReason}</p>
                    </div>
                  )}
                </div>

                {req.status === 'pending' && (
                  <div className="p-4 bg-black/20 border-t border-white/5 flex gap-3">
                    <button
                      onClick={() => {
                        if (window.confirm('Are you sure? This will permanently wipe all user data.')) {
                          approveDeletion(req.id, req.userId);
                        }
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-danger/10 text-danger font-bold hover:bg-danger hover:text-white transition-colors border border-danger/20 hover:border-danger"
                    >
                      <CheckCircle size={18} />
                      Approve & Delete Data
                    </button>
                    <button
                      onClick={() => {
                        const reason = window.prompt('Enter reason for rejection:');
                        if (reason) {
                          rejectDeletion(req.id, req.userId, reason);
                        }
                      }}
                      className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-white/5 text-gray-300 font-bold hover:bg-white/10 transition-colors border border-white/5"
                    >
                      <XCircle size={18} />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterButton({ active, children, onClick }: { active: boolean, children: React.ReactNode, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all border ${
        active 
          ? 'bg-primary/20 text-primary border-primary/30 shadow-[0_0_15px_rgba(139,92,246,0.15)]' 
          : 'bg-transparent text-gray-400 border-transparent hover:bg-white/5 hover:text-gray-300'
      }`}
    >
      {children}
    </button>
  );
}