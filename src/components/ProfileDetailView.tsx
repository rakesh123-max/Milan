import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../types';
import { useAppStore } from '../store';

interface ProfileDetailViewProps {
  profile: UserProfile;
  onBack: () => void;
  onLike?: (p: UserProfile) => void;
  onDislike?: (p: UserProfile) => void;
  isViewOnly?: boolean;
}

export default function ProfileDetailView({ profile, onBack, onLike, onDislike, isViewOnly }: ProfileDetailViewProps) {
  const store = useAppStore();
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const photos = profile.photos && profile.photos.length > 0 ? profile.photos : [profile.imageUrl];

  const handleNextPhoto = () => {
    if (currentPhotoIdx < photos.length - 1) setCurrentPhotoIdx(p => p + 1);
  };
  const handlePrevPhoto = () => {
    if (currentPhotoIdx > 0) setCurrentPhotoIdx(p => p - 1);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-surface h-full overflow-y-auto pb-24 md:pb-6 relative font-sans animate-fade-in thin-scrollbar">
      {/* Sticky Header */}
      <header className="fixed top-0 left-0 w-full z-40 bg-gradient-to-b from-black/60 to-transparent pt-safe flex items-center justify-between p-4">
        {!isViewOnly ? (
          <button onClick={onBack} className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 hover:bg-black/60 transition-colors btn-haptic z-50">
            <span className="material-symbols-outlined">arrow_downward</span>
          </button>
        ) : (
          <div />
        )}
        {isViewOnly && (
          <button 
            onClick={() => setShowEditModal(true)} 
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary/20 backdrop-blur-md text-primary border border-primary/30 hover:bg-primary/30 transition-colors btn-haptic z-50 text-xs font-bold uppercase tracking-wider"
          >
            <span className="material-symbols-outlined text-sm">edit</span>
            Edit
          </button>
        )}
      </header>

      {/* Parallax Hero Image Gallery */}
      <div className="relative w-full aspect-[3/4] bg-surface-container overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.img
            key={currentPhotoIdx}
            src={photos[currentPhotoIdx]}
            alt={profile.name}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        
        {/* Photo Navigation Overlay */}
        <div className="absolute inset-0 z-20 flex">
          <div className="w-1/2 h-full cursor-pointer" onClick={handlePrevPhoto} />
          <div className="w-1/2 h-full cursor-pointer" onClick={handleNextPhoto} />
        </div>

        {/* Photo Indicators */}
        {photos.length > 1 && (
          <div className="absolute top-safe mt-16 left-4 right-4 z-30 flex gap-1.5 opacity-90">
            {photos.map((_, idx) => (
              <div key={idx} className={`flex-1 h-1 rounded-full ${idx === currentPhotoIdx ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-white/40'}`} />
            ))}
          </div>
        )}

        {/* Gradient Overlay for Text */}
        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-surface via-surface/80 to-transparent z-10 pointer-events-none" />
      </div>

      {/* Profile Content */}
      <div className="px-5 -mt-20 relative z-20">
        
        {/* Header Block */}
        <div className="mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-on-surface tracking-tight flex items-center gap-1.5">
              {profile.name}
              {profile.isVerified && <span className="material-symbols-outlined text-primary text-xl material-icons-filled shadow-sm">verified</span>}
            </h1>
            <p className="text-sm font-semibold text-on-surface-variant mt-1">
              {[profile.age, profile.city].filter(Boolean).join(' • ')}
            </p>
          </div>
          
          {/* Animated Compatibility Ring */}
          {!isViewOnly && (
            <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
              <svg className="absolute inset-0 w-full h-full compat-ring" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="compatGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8083ff" />
                    <stop offset="100%" stopColor="#dbb8ff" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="45" className="compat-ring-track" />
                <circle cx="50" cy="50" r="45" className="compat-ring-fill" strokeDashoffset={283 - (283 * profile.compatibilityPct) / 100} />
              </svg>
              <div className="flex flex-col items-center">
                <span className="text-sm font-black text-on-surface">{profile.compatibilityPct}%</span>
                <span className="text-[7px] font-bold text-on-surface-variant uppercase tracking-widest">Match</span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 pb-8">
          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-1.5 bg-surface-container-high px-3 py-1.5 rounded-full border border-white/5">
              <span className="material-symbols-outlined text-xs text-primary">work</span>
              <span className="text-[11px] font-bold text-on-surface">{profile.occupation}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-surface-container-high px-3 py-1.5 rounded-full border border-white/5">
              <span className="material-symbols-outlined text-xs text-primary">school</span>
              <span className="text-[11px] font-bold text-on-surface truncate max-w-[150px]">{profile.education}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-surface-container-high px-3 py-1.5 rounded-full border border-white/5">
              <span className="material-symbols-outlined text-xs text-primary">height</span>
              <span className="text-[11px] font-bold text-on-surface">{profile.height}</span>
            </div>
          </div>

          {/* Hinge Style Prompts & Details */}
          
          <ProfileSection title="About Me" icon="person">
            <p className="text-lg text-on-surface font-medium leading-relaxed italic border-l-4 border-primary pl-4">{profile.about}</p>
          </ProfileSection>

          <ProfileSection title="Marwadi Heritage" icon="history_edu">
            <div className="grid grid-cols-2 gap-y-4 gap-x-4">
              <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Sub-community</span><span className="text-base font-semibold text-on-surface">{profile.subCommunity}</span></div>
              <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Gothra</span><span className="text-base font-semibold text-on-surface">{profile.gothra}</span></div>
              <div className="col-span-2"><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Native Place</span><span className="text-base font-semibold text-on-surface">{profile.nativePlace}</span></div>
            </div>
          </ProfileSection>

          <ProfileSection title="Family Background" icon="family_restroom">
            <div className="space-y-4">
              <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Father</span><span className="text-base font-semibold text-on-surface">{profile.familyFather}</span></div>
              {profile.familyMother && <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Mother</span><span className="text-base font-semibold text-on-surface">{profile.familyMother}</span></div>}
              {profile.familySiblings && <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Siblings</span><span className="text-base font-semibold text-on-surface">{profile.familySiblings}</span></div>}
              <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Family Values</span><span className="text-base font-semibold text-on-surface">{profile.familyValues}</span></div>
            </div>
          </ProfileSection>

          <ProfileSection title="Lifestyle & Intent" icon="spa">
            <div className="space-y-4">
              <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Diet</span><span className="text-base font-semibold text-on-surface">{profile.diet}</span></div>
              {profile.fitness && <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Fitness</span><span className="text-base font-semibold text-on-surface">{profile.fitness}</span></div>}
              <div><span className="text-[11px] text-on-surface-variant/70 uppercase font-bold tracking-widest block mb-1">Intent</span><span className="text-base font-semibold text-on-surface">{profile.marriageIntent}</span></div>
            </div>
          </ProfileSection>

          {profile.interests && profile.interests.length > 0 && (
            <div className="pt-6">
              <h3 className="text-sm font-black text-on-surface-variant uppercase tracking-widest mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-base">interests</span> Interests
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {profile.interests.map(i => (
                  <span key={i} className="chip bg-surface-container-high border-white/5 py-2 px-4 text-sm">{i}</span>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Sticky Bottom Actions (only if not view-only mode) */}
      {!isViewOnly && onLike && onDislike && (
        <div className="fixed bottom-0 left-0 w-full p-4 md:pb-6 bg-gradient-to-t from-surface via-surface/90 to-transparent z-40 flex justify-center gap-6 items-center">
          <button onClick={() => { onDislike(profile); onBack(); }} className="w-16 h-16 rounded-full glass-card border border-white/10 flex justify-center items-center text-error hover:bg-error/10 hover:border-error/30 transition-all active:scale-90 shadow-xl btn-haptic">
            <span className="material-symbols-outlined text-3xl font-bold">close</span>
          </button>
          
          <button onClick={() => { onLike(profile); onBack(); }} className="w-16 h-16 rounded-full bg-success text-on-surface-container-highest flex justify-center items-center shadow-[0_4px_20px_rgba(74,222,128,0.3)] hover:scale-105 transition-all active:scale-90 btn-haptic">
            <span className="material-symbols-outlined text-3xl font-black material-icons-filled">favorite</span>
          </button>
        </div>
      )}

      {/* Edit Profile Bottom Sheet */}
      <AnimatePresence>
        {showEditModal && isViewOnly && (
          <EditProfileSheet 
            profile={profile} 
            onClose={() => setShowEditModal(false)} 
            onSave={async (updates) => {
              await store.updateProfile(updates);
              setShowEditModal(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ProfileSection({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface-container-lowest/60 border border-outline-variant/20 rounded-3xl p-6 transition-all">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-primary text-xl material-icons-filled">{icon}</span>
        <h3 className="text-sm font-black text-on-surface uppercase tracking-widest">{title}</h3>
      </div>
      <div>
        {children}
      </div>
    </div>
  );
}

// Edit Profile Bottom Sheet Component
function EditProfileSheet({ profile, onClose, onSave }: { profile: UserProfile; onClose: () => void; onSave: (updates: Record<string, any>) => Promise<void> }) {
  const [form, setForm] = useState({
    name: profile.name || '',
    about: profile.about || '',
    education: profile.education || '',
    occupation: profile.occupation || '',
    height: profile.height || '',
    city: profile.city || '',
    nativePlace: profile.nativePlace || '',
    gothra: profile.gothra || '',
    subCommunity: profile.subCommunity || '',
    diet: profile.diet || '',
    marriageIntent: profile.marriageIntent || '',
    fitness: profile.fitness || '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    await onSave(form);
    setIsSaving(false);
  };

  const updateField = (key: string, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed bottom-0 left-0 right-0 z-51 bg-surface-container-low rounded-t-3xl border-t border-outline-variant/20 max-h-[85vh] overflow-y-auto no-scrollbar"
      >
        <div className="p-6 pt-2">
          {/* Handle */}
          <div className="w-9 h-1 rounded-full bg-outline-variant/40 mx-auto mb-4 mt-2" />

          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-on-surface">Edit Profile</h3>
            <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface btn-haptic">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="space-y-5 pb-8">
            <EditField label="Name" value={form.name} onChange={(v) => updateField('name', v)} />
            <EditField label="About Me" value={form.about} onChange={(v) => updateField('about', v)} multiline />
            <EditField label="Education" value={form.education} onChange={(v) => updateField('education', v)} />
            <EditField label="Occupation" value={form.occupation} onChange={(v) => updateField('occupation', v)} />
            <EditField label="Height" value={form.height} onChange={(v) => updateField('height', v)} />
            <EditField label="City" value={form.city} onChange={(v) => updateField('city', v)} />
            <EditField label="Native Place" value={form.nativePlace} onChange={(v) => updateField('nativePlace', v)} />
            <EditField label="Gothra" value={form.gothra} onChange={(v) => updateField('gothra', v)} />
            <EditField label="Sub-Community" value={form.subCommunity} onChange={(v) => updateField('subCommunity', v)} />
            <EditField label="Diet / Lifestyle" value={form.diet} onChange={(v) => updateField('diet', v)} />
            <EditField label="Relationship Intent" value={form.marriageIntent} onChange={(v) => updateField('marriageIntent', v)} />
            <EditField label="Fitness" value={form.fitness} onChange={(v) => updateField('fitness', v)} />

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full btn-primary btn-haptic py-4 rounded-xl font-bold uppercase tracking-widest text-xs mt-4 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function EditField({ label, value, onChange, multiline }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">{label}</label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="input-premium resize-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="input-premium"
        />
      )}
    </div>
  );
}
