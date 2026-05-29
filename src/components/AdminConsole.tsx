import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../supabase';
import { useAppStore } from '../store';

interface VerificationRequest {
  id: string;
  frontIdUrl: string;
  backIdUrl: string;
  selfieUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: any;
}

interface AdminConsoleProps {
  onClose: () => void;
}

export default function AdminConsole({ onClose }: AdminConsoleProps) {
  const store = useAppStore();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  useEffect(() => {
    const fetchRequests = async () => {
      const { data, error } = await supabase.from('verification_documents').select('*').order('created_at', { ascending: false });
      if (data) {
        setRequests(data.map((d: any) => ({
          id: d.user_id,
          frontIdUrl: d.document_image_url,
          backIdUrl: '', // not in new schema, but UI can show placeholder
          selfieUrl: d.selfie_image_url,
          status: d.status,
          submittedAt: new Date(d.created_at)
        })));
      }
    };
    
    fetchRequests();

    const sub = supabase.channel('public:verification_documents')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_documents' }, () => {
        fetchRequests();
      }).subscribe();
      
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const pending = requests.filter(r => r.status === 'pending');
  const history = requests.filter(r => r.status !== 'pending');
  const displayList = activeTab === 'pending' ? pending : history;

  const getStats = () => {
    const total = requests.length;
    const p = pending.length;
    const a = requests.filter(r => r.status === 'approved').length;
    const r = requests.filter(r => r.status === 'rejected').length;
    return { total, pending: p, approved: a, rejected: r };
  };

  const stats = getStats();

  return (
    <div className="fixed inset-0 z-[200] bg-background flex flex-col font-sans">
      {/* Lightbox */}
      <AnimatePresence>
        {lightboxImg && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] bg-black/90 flex flex-col items-center justify-center p-4"
            onClick={() => setLightboxImg(null)}
          >
            <button className="absolute top-6 right-6 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>
            <img src={lightboxImg} alt="Enlarged" className="max-w-full max-h-[85vh] object-contain rounded-lg" />
          </motion.div>
        )}
      </AnimatePresence>

      <header className="p-4 border-b border-white/10 bg-surface-container-high flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-error/20 text-error flex items-center justify-center border border-error/30">
            <span className="material-symbols-outlined">admin_panel_settings</span>
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide uppercase">Curator Console</h1>
            <p className="text-[10px] text-on-surface-variant font-medium">Production Environment</p>
          </div>
        </div>
        <button onClick={onClose} className="btn-haptic px-4 py-2 border border-white/20 rounded-lg text-xs font-bold hover:bg-white/5">
          Exit Console
        </button>
      </header>

      {/* Stats Dash */}
      <div className="grid grid-cols-4 gap-4 p-6 bg-surface-container shrink-0 border-b border-white/5">
        <div className="glass-card p-4 rounded-xl border border-white/5">
          <span className="text-[10px] uppercase font-bold text-on-surface-variant">Total Users</span>
          <p className="text-2xl font-black text-white">{stats.total}</p>
        </div>
        <div className="glass-card p-4 rounded-xl border border-primary/20 bg-primary/5">
          <span className="text-[10px] uppercase font-bold text-primary">Queue</span>
          <p className="text-2xl font-black text-white">{stats.pending}</p>
        </div>
        <div className="glass-card p-4 rounded-xl border border-success/20 bg-success/5">
          <span className="text-[10px] uppercase font-bold text-success">Approved</span>
          <p className="text-2xl font-black text-white">{stats.approved}</p>
        </div>
        <div className="glass-card p-4 rounded-xl border border-error/20 bg-error/5">
          <span className="text-[10px] uppercase font-bold text-error">Rejected</span>
          <p className="text-2xl font-black text-white">{stats.rejected}</p>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="flex px-6 pt-4 gap-6 border-b border-white/5 shrink-0">
          <button
            onClick={() => setActiveTab('pending')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-colors ${activeTab === 'pending' ? 'text-primary' : 'text-on-surface-variant hover:text-white'}`}
          >
            Pending Reviews
            {activeTab === 'pending' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t-full" />}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-colors ${activeTab === 'history' ? 'text-white' : 'text-on-surface-variant hover:text-white'}`}
          >
            History Log
            {activeTab === 'history' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-white rounded-t-full" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 thin-scrollbar">
          {displayList.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-on-surface-variant opacity-50">
              <span className="material-symbols-outlined text-4xl mb-2">task</span>
              <p className="text-sm font-bold uppercase tracking-widest">No Records Found</p>
            </div>
          ) : (
            displayList.map(req => (
              <div key={req.id} className="glass-card rounded-2xl border border-white/10 overflow-hidden flex flex-col md:flex-row">
                <div className="p-4 bg-surface-container-high border-r border-white/5 shrink-0 flex flex-col justify-center items-center gap-2 md:w-48">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase text-center break-all w-full">{req.id}</span>
                  <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                    req.status === 'pending' ? 'bg-primary/20 text-primary border border-primary/30' :
                    req.status === 'approved' ? 'bg-success/20 text-success border border-success/30' :
                    'bg-error/20 text-error border border-error/30'
                  }`}>
                    {req.status}
                  </div>
                  {req.submittedAt && (
                    <span className="text-[9px] text-on-surface-variant/70 mt-2">
                      {req.submittedAt.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 grid grid-cols-3 gap-4 bg-surface-container-low/50">
                  <div className="space-y-2 cursor-zoom-in group" onClick={() => setLightboxImg(req.frontIdUrl)}>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase block">ID Front</span>
                    <div className="aspect-[3/2] bg-surface-container rounded-lg border border-white/5 overflow-hidden group-hover:border-primary/50 transition-colors">
                      {req.frontIdUrl ? <img src={req.frontIdUrl} alt="Front ID" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><span className="material-symbols-outlined opacity-30">image</span></div>}
                    </div>
                  </div>
                  <div className="space-y-2 cursor-zoom-in group" onClick={() => setLightboxImg(req.backIdUrl)}>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase block">ID Back</span>
                    <div className="aspect-[3/2] bg-surface-container rounded-lg border border-white/5 overflow-hidden group-hover:border-primary/50 transition-colors">
                      {req.backIdUrl ? <img src={req.backIdUrl} alt="Back ID" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><span className="material-symbols-outlined opacity-30">image</span></div>}
                    </div>
                  </div>
                  <div className="space-y-2 cursor-zoom-in group" onClick={() => setLightboxImg(req.selfieUrl)}>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase block">Live Selfie</span>
                    <div className="aspect-[3/4] bg-surface-container rounded-lg border border-white/5 overflow-hidden group-hover:border-primary/50 transition-colors max-h-[150px]">
                      {req.selfieUrl ? <img src={req.selfieUrl} alt="Selfie" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><span className="material-symbols-outlined opacity-30">face</span></div>}
                    </div>
                  </div>
                </div>

                {req.status === 'pending' && (
                  <div className="p-5 flex flex-col justify-center gap-3 bg-surface-container-high md:w-48 border-l border-white/5 shrink-0">
                    <button onClick={() => store.approveVerification(req.id)} className="w-full py-3 bg-success/10 hover:bg-success/20 border border-success/30 rounded-xl text-success text-xs font-bold uppercase btn-haptic flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">check_circle</span> Approve
                    </button>
                    <button onClick={() => store.rejectVerification(req.id)} className="w-full py-3 bg-error/10 hover:bg-error/20 border border-error/30 rounded-xl text-error text-xs font-bold uppercase btn-haptic flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">cancel</span> Reject
                    </button>
                    <button onClick={() => store.banUser(req.id)} className="w-full py-2 bg-transparent hover:bg-white/5 border border-white/10 rounded-lg text-on-surface-variant text-[10px] font-bold uppercase mt-2 btn-haptic">
                      Ban Account
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
