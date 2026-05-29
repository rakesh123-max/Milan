import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAppStore } from '../store';

interface VerificationPendingViewProps {
  onContactSupport: () => void;
}

export default function VerificationPendingView({
  onContactSupport,
}: VerificationPendingViewProps) {
  
  const store = useAppStore();
  const currentUser = store.currentUser;
  
  const isRejected = currentUser?.verificationStatus === 'rejected';
  const rejectionReasons = currentUser?.rejectionReasons || [];
  const rejectionNote = currentUser?.rejectionNote || '';

  // Simulated progress for visual polish
  const [progress, setProgress] = useState(30);

  useEffect(() => {
    if (isRejected) {
      setProgress(100);
      return;
    }
    const timer = setTimeout(() => {
      setProgress(65);
    }, 1000);
    return () => clearTimeout(timer);
  }, [isRejected]);

  return (
    <div className="w-full h-[85vh] max-w-lg mx-auto py-8 px-4 font-sans flex flex-col justify-between animate-fade-in">
      
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
        
        {/* Animated Radar/Ping Effect */}
        <div className="relative w-32 h-32 mb-10 flex items-center justify-center">
          {!isRejected && <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping opacity-75" style={{ animationDuration: '3s' }} />}
          {!isRejected && <div className="absolute -inset-6 rounded-full border border-primary/20 animate-pulse" style={{ animationDuration: '2s' }} />}
          
          <div className={`relative w-24 h-24 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(192,193,255,0.15)] z-10
            ${isRejected ? 'bg-error/10 border-2 border-error/50' : 'bg-gradient-to-br from-surface-container-high to-surface border border-primary/30'}`}>
            <span className={`material-symbols-outlined text-5xl material-icons-filled select-none ${isRejected ? 'text-error' : 'text-primary'}`}>
              {isRejected ? 'gpp_bad' : 'verified_user'}
            </span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className={`text-2xl font-black tracking-tight mb-3 ${isRejected ? 'text-error' : 'text-white'}`}>
            {isRejected ? 'Verification Rejected' : 'Verifying Your Identity'}
          </h2>
          <p className="text-sm text-on-surface-variant opacity-90 leading-relaxed mb-6 font-medium">
            {isRejected 
              ? 'Our curation team could not approve your profile based on the submitted documents.' 
              : <>Our curators are manually verifying your submitted documents to ensure community trust. This usually takes <span className="text-primary font-bold">12-24 hours</span>.</>}
          </p>
        </motion.div>

        {isRejected ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="w-full bg-error/10 border border-error/20 rounded-2xl p-5 text-left mb-8 shadow-xl"
          >
            <h4 className="text-xs font-black text-error uppercase tracking-widest mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">warning</span> Action Required
            </h4>
            
            {rejectionReasons.length > 0 && (
              <ul className="space-y-2 mb-4">
                {rejectionReasons.map((r: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-white font-medium">
                    <span className="text-error mt-0.5">•</span> {r}
                  </li>
                ))}
              </ul>
            )}
            
            {rejectionNote && (
              <div className="bg-black/20 p-3 rounded-lg border border-white/5 text-xs text-on-surface-variant mb-4">
                <strong className="text-white block mb-1">Curator Note:</strong>
                {rejectionNote}
              </div>
            )}
            
            <button 
              onClick={() => store.setActiveView('onboarding')}
              className="w-full py-3.5 bg-error text-white font-black rounded-xl hover:bg-error/90 active:scale-[0.98] transition-all btn-haptic shadow-[0_4px_20px_rgba(255,84,73,0.3)]"
            >
              Re-upload Documents
            </button>
          </motion.div>
        ) : (
          /* Live Progress Tracker */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="w-full glass-card rounded-2xl p-5 text-left border border-white/5"
          >
            <div className="flex justify-between items-end mb-4">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Status Update</span>
              <span className="text-[10px] font-bold text-primary animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                In Progress
              </span>
            </div>
            
            <div className="space-y-4">
              <div className="flex gap-3 items-start">
                <span className="material-symbols-outlined text-success text-sm mt-0.5 material-icons-filled">check_circle</span>
                <div>
                  <h4 className="text-xs font-bold text-white">Profile Submitted</h4>
                  <p className="text-[10px] text-on-surface-variant mt-0.5">Documents and details uploaded securely.</p>
                </div>
              </div>
              
              <div className="w-0.5 h-4 bg-white/10 ml-1.5 -my-2" />
              
              <div className="flex gap-3 items-start">
                <div className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin mt-0.5 ml-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Manual Review</h4>
                  <p className="text-[10px] text-on-surface-variant mt-0.5">Curators are cross-checking lineage details.</p>
                </div>
              </div>
              
              <div className="w-0.5 h-4 bg-white/10 ml-1.5 -my-2" />
              
              <div className="flex gap-3 items-start opacity-40">
                <span className="material-symbols-outlined text-on-surface-variant text-sm mt-0.5">radio_button_unchecked</span>
                <div>
                  <h4 className="text-xs font-bold text-white">Final Approval</h4>
                  <p className="text-[10px] text-on-surface-variant mt-0.5">Full access to discover and chat.</p>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/5">
              <div className="h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary to-secondary rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <motion.footer 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-8 text-center space-y-3 shrink-0"
      >
        <p className="text-[11px] text-on-surface-variant font-medium">
          {isRejected ? 'Need help with your verification?' : 'We will send you a push notification when approved.'}
        </p>
        <button
          onClick={onContactSupport}
          className="px-6 h-12 border border-white/10 hover:bg-white/5 rounded-full text-xs font-bold text-white transition-colors btn-haptic w-full max-w-[240px] mx-auto"
        >
          Contact Curator Support
        </button>
      </motion.footer>
    </div>
  );
}
