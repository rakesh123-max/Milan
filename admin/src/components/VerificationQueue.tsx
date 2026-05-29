import { useState } from 'react';
import { useAdminStore } from '../store';
import { CheckCircle, XCircle, Image as ImageIcon, ZoomIn, Ban, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const REJECTION_REASONS = [
  "Selfie does not match uploaded document",
  "Uploaded document image unclear",
  "Name mismatch detected",
  "Under age requirement (<18)",
  "Fake or suspicious profile",
  "Incomplete or incorrect profile details"
];

export default function VerificationQueue() {
  const { requests, users, approveRequest, rejectRequest, banUser } = useAdminStore();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [lightbox, setLightbox] = useState<string | null>(null);
  
  const [rejectModalUserId, setRejectModalUserId] = useState<string | null>(null);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');

  const pending = requests.filter(r => r.status === 'pending');
  const history = requests.filter(r => r.status !== 'pending');
  const displayList = activeTab === 'pending' ? pending : history;

  const handleOpenRejectModal = (userId: string) => {
    setRejectModalUserId(userId);
    setSelectedReasons([]);
    setCustomNote('');
  };

  const handleConfirmReject = () => {
    if (!rejectModalUserId) return;
    if (selectedReasons.length === 0 && !customNote.trim()) {
      alert("Please select at least one reason or provide a custom note.");
      return;
    }
    rejectRequest(rejectModalUserId, selectedReasons, customNote);
    setRejectModalUserId(null);
  };

  const toggleReason = (reason: string) => {
    setSelectedReasons(prev => 
      prev.includes(reason) ? prev.filter(r => r !== reason) : [...prev, reason]
    );
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      <div className="p-8 lg:p-12 pb-6 shrink-0 border-b border-white/5 bg-black/10">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Verification Queue</h1>
            <p className="text-gray-400 text-sm">Review profile details and identity documents side-by-side.</p>
          </div>
          <div className="flex gap-2 p-1 bg-surface-light rounded-xl border border-white/5">
            <TabButton 
              active={activeTab === 'pending'} 
              onClick={() => setActiveTab('pending')}
              label="Pending"
              badge={pending.length}
            />
            <TabButton 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')}
              label="History"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 lg:p-12 relative z-10">
        <div className="space-y-8 max-w-7xl mx-auto">
          {displayList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-gray-500 border-2 border-dashed border-white/5 rounded-2xl">
              <CheckCircle className="w-16 h-16 mb-6 opacity-30" />
              <h3 className="text-xl font-black uppercase tracking-widest text-white/50 mb-2">Queue Empty</h3>
              <p className="text-sm">No verification requests found in this view.</p>
            </div>
          ) : (
            displayList.map((req) => {
              const userProfile = users.find(u => u.id === req.id) || {} as any;
              const isUnderage = userProfile.age ? userProfile.age < 18 : false;
              
              return (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={req.id} 
                  className="glass-card overflow-hidden flex flex-col shadow-2xl shadow-black/50 border border-white/10 relative"
                >
                  {isUnderage && (
                    <div className="absolute top-0 right-0 bg-danger text-white px-4 py-1 rounded-bl-xl font-black text-xs flex items-center gap-1.5 z-20 shadow-lg">
                      <AlertTriangle size={14} /> UNDERAGE WARNING ({userProfile.age} YRS)
                    </div>
                  )}

                  <div className="flex flex-col xl:flex-row">
                    {/* Detailed Profile Info Panel */}
                    <div className="p-8 border-b xl:border-b-0 xl:border-r border-white/5 xl:w-[320px] shrink-0 bg-gradient-to-b from-surface to-surface-light relative z-10">
                      
                      <div className="flex items-center gap-4 mb-6">
                        <img 
                          src={userProfile.imageUrl || req.selfieUrl || 'https://via.placeholder.com/150'} 
                          alt="Profile" 
                          className="w-16 h-16 rounded-full object-cover border-2 border-white/10"
                        />
                        <div>
                          <h3 className="text-lg font-bold text-white">{userProfile.name || 'Unknown User'}</h3>
                          <p className="text-xs text-primary font-bold">{userProfile.age || '?'} yrs • {userProfile.city || 'Unknown'}</p>
                        </div>
                      </div>

                      <div className="space-y-4 text-xs">
                        <ProfileRow label="Gender" value={userProfile.gender} />
                        <ProfileRow label="Native Place" value={userProfile.nativePlace} />
                        <ProfileRow label="Community" value={userProfile.subCommunity} />
                        <ProfileRow label="Gothra" value={userProfile.gothra} />
                        <ProfileRow label="Education" value={userProfile.education} />
                        <ProfileRow label="Occupation" value={userProfile.occupation} />
                        <ProfileRow label="Intent" value={userProfile.marriageIntent} />
                        
                        {req.status !== 'pending' && (
                          <div className="pt-4 mt-4 border-t border-white/10">
                            <ProfileRow label="Status" value={<span className={`uppercase font-black ${req.status === 'approved' ? 'text-success' : 'text-danger'}`}>{req.status}</span>} />
                            <ProfileRow label="Reviewed" value={req.reviewedAt ? req.reviewedAt.toLocaleString() : 'N/A'} />
                            {req.rejectionReasons && req.rejectionReasons.length > 0 && (
                              <div className="mt-2 text-danger/80 text-[11px] bg-danger/10 p-2 rounded">
                                <strong>Rejection Reasons:</strong><br/>
                                {req.rejectionReasons.join(', ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Evidence Panel */}
                    <div className="flex-1 p-8 grid grid-cols-1 md:grid-cols-3 gap-8 bg-black/20">
                      <ImagePreview title="Live Selfie" url={req.selfieUrl} onClick={() => setLightbox(req.selfieUrl)} />
                      <ImagePreview title="Govt ID (Front)" url={req.frontIdUrl} onClick={() => setLightbox(req.frontIdUrl)} />
                      <ImagePreview title="Govt ID (Back)" url={req.backIdUrl} onClick={() => setLightbox(req.backIdUrl)} />
                    </div>

                    {/* Actions Panel */}
                    {req.status === 'pending' && (
                      <div className="p-8 xl:w-[260px] shrink-0 flex flex-col justify-center gap-4 bg-surface border-t xl:border-t-0 xl:border-l border-white/5 relative z-10">
                        <button onClick={() => approveRequest(req.id)} className="btn btn-success py-4 shadow-lg shadow-success/10 hover:shadow-success/20">
                          <CheckCircle size={20} /> Approve Profile
                        </button>
                        <button onClick={() => handleOpenRejectModal(req.id)} className="btn btn-danger py-4 shadow-lg shadow-danger/10 hover:shadow-danger/20">
                          <XCircle size={20} /> Reject Profile
                        </button>
                        
                        <div className="w-full h-px bg-white/5 my-2"></div>
                        
                        <button onClick={() => banUser(req.id, true)} className="btn btn-ghost py-3 text-xs opacity-70 hover:opacity-100 hover:text-danger hover:bg-danger/10">
                          <Ban size={16} /> Suspend/Ban
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectModalUserId && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/80 flex flex-col items-center justify-center p-6 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-surface border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-white/5 bg-surface-light">
                <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                  <XCircle className="text-danger" /> Reject Verification
                </h2>
                <p className="text-xs text-gray-400">Select the reasons for rejection. The user will be notified to re-upload.</p>
              </div>
              
              <div className="p-6 space-y-3 max-h-[50vh] overflow-y-auto">
                {REJECTION_REASONS.map(reason => (
                  <label key={reason} className="flex items-start gap-3 cursor-pointer group p-3 rounded-lg hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                    <input 
                      type="checkbox" 
                      className="mt-0.5 w-4 h-4 rounded border-gray-600 text-danger focus:ring-danger bg-surface cursor-pointer"
                      checked={selectedReasons.includes(reason)}
                      onChange={() => toggleReason(reason)}
                    />
                    <span className={`text-sm ${selectedReasons.includes(reason) ? 'text-white font-medium' : 'text-gray-400 group-hover:text-gray-300'}`}>
                      {reason}
                    </span>
                  </label>
                ))}

                <div className="pt-4 mt-4 border-t border-white/5">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Admin Notes (Optional)</label>
                  <textarea 
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="Enter additional details for the user..."
                    className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-primary/50 focus:outline-none resize-none h-24"
                  />
                </div>
              </div>

              <div className="p-6 border-t border-white/5 flex justify-end gap-3 bg-black/20">
                <button onClick={() => setRejectModalUserId(null)} className="btn btn-ghost px-6">Cancel</button>
                <button onClick={handleConfirmReject} className="btn btn-danger px-6 shadow-lg shadow-danger/20">Confirm Rejection</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-6 backdrop-blur-md"
            onClick={() => setLightbox(null)}
          >
            <button className="absolute top-8 right-8 w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 hover:scale-110 transition-all border border-white/20">
              <XCircle size={28} />
            </button>
            <img src={lightbox} alt="Verification Evidence" className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/10" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProfileRow({ label, value }: { label: string, value: any }) {
  return (
    <div className="flex justify-between items-start border-b border-white/5 pb-2">
      <span className="text-gray-500 uppercase tracking-wider font-bold text-[10px]">{label}</span>
      <span className="text-white font-medium text-right ml-4">{value || '-'}</span>
    </div>
  );
}

function TabButton({ active, onClick, label, badge }: { active: boolean, onClick: () => void, label: string, badge?: number }) {
  return (
    <button 
      onClick={onClick}
      className={`relative px-6 py-2.5 rounded-lg font-bold text-sm tracking-wide transition-all duration-300 flex items-center gap-2
        ${active ? 'bg-black/40 text-white shadow-inner' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
    >
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="bg-primary text-white text-[10px] px-2 py-0.5 rounded-full font-black">
          {badge}
        </span>
      )}
    </button>
  );
}

function ImagePreview({ title, url, onClick }: { title: string, url: string, onClick: () => void }) {
  return (
    <div className="flex flex-col gap-3 group">
      <span className="text-xs font-black text-gray-500 uppercase tracking-widest">{title}</span>
      <div 
        className="relative bg-surface rounded-2xl border border-white/5 overflow-hidden cursor-zoom-in h-[260px] group-hover:border-primary/50 group-hover:shadow-[0_0_20px_rgba(139,92,246,0.15)] transition-all duration-300 transform group-hover:-translate-y-1"
        onClick={onClick}
      >
        {url ? (
          <>
            <img src={url} alt={title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
              <span className="flex items-center gap-2 text-white text-xs font-bold bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-md">
                <ZoomIn size={14} /> View Original
              </span>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 bg-surface-light">
            <ImageIcon size={40} className="mb-3 opacity-30" />
            <span className="text-[10px] font-bold uppercase tracking-widest">No Image</span>
          </div>
        )}
      </div>
    </div>
  );
}
