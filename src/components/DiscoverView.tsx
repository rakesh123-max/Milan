import { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'motion/react';
import { UserProfile, DiscoverFilters } from '../types';
import { useAppStore } from '../store';

interface DiscoverViewProps {
  profiles: UserProfile[];
  onSelectProfile: (profile: UserProfile) => void;
  onLike: (profile: UserProfile) => void;
  onDislike: (profile: UserProfile) => void;
  onSuperLike: (profile: UserProfile) => void;
}

export default function DiscoverView({
  profiles,
  onSelectProfile,
  onLike,
  onDislike,
  onSuperLike,
}: DiscoverViewProps) {
  const store = useAppStore();
  const { isLoadingProfiles, discoverFilters, setDiscoverFilters } = store;

  useEffect(() => {
    store.fetchDiscoverProfiles();
  }, [discoverFilters.ageMin, discoverFilters.ageMax, discoverFilters.city, discoverFilters.diet, discoverFilters.subCommunity]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showKycLock, setShowKycLock] = useState(false);

  const isVerified = store.currentUser?.verificationStatus === 'approved';

  // If currentIndex goes out of bounds, we effectively have "no profiles left" to show.
  const activeProfile = profiles[currentIndex] || null;

  // Motion values for swipe gesture
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const opacity = useTransform(x, [-150, 0, 150], [0.5, 1, 0.5]);
  const scale = useTransform(x, [-150, 0, 150], [0.95, 1, 0.95]);

  // Stamp opacities based on swipe distance
  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0]);
  const superOpacity = useTransform(y, [-100, 0], [1, 0]);

  const swipeThreshold = 100;

  const handleDragEnd = (_event: any, info: any) => {
    if (!isVerified) {
      x.set(0); y.set(0);
      setShowKycLock(true);
      return;
    }

    if (info.offset.x > swipeThreshold) {
      triggerLike();
    } else if (info.offset.x < -swipeThreshold) {
      triggerDislike();
    } else if (info.offset.y < -swipeThreshold) {
      triggerSuperLike();
    } else {
      // Snap back
      x.set(0);
      y.set(0);
    }
  };

  const advanceProfile = () => {
    setCurrentIndex((prev) => prev + 1);
    setCurrentPhotoIndex(0);
    x.set(0);
    y.set(0);
  };

  const triggerLike = () => {
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      onLike(activeProfile);
      x.set(200);
      setTimeout(advanceProfile, 200);
    }
  };

  const triggerDislike = () => {
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      onDislike(activeProfile);
      x.set(-200);
      setTimeout(advanceProfile, 200);
    }
  };

  const triggerSuperLike = () => {
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      onSuperLike(activeProfile);
      y.set(-200);
      setTimeout(advanceProfile, 200);
    }
  };

  const tapToChangePhoto = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeProfile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isRightHalf = e.clientX > rect.left + rect.width / 2;
    const photos = activeProfile.photos && activeProfile.photos.length > 0 ? activeProfile.photos : [activeProfile.imageUrl];

    if (isRightHalf) {
      if (currentPhotoIndex < photos.length - 1) setCurrentPhotoIndex(p => p + 1);
    } else {
      if (currentPhotoIndex > 0) setCurrentPhotoIndex(p => p - 1);
    }
  };

  const getPhotos = (profile: UserProfile | null) => {
    if (!profile) return [];
    return profile.photos && profile.photos.length > 0 ? profile.photos : [profile.imageUrl];
  };

  const toggleFilter = (type: 'diet') => {
    if (type === 'diet') {
      setDiscoverFilters({ diet: discoverFilters.diet === 'Pure Vegetarian' ? 'All' : 'Pure Vegetarian' });
    }
    setCurrentIndex(0);
  };

  // Stack rendering helpers
  const renderCardStack = () => {
    const stack = [];
    // Show current card and up to 2 cards behind it for depth
    for (let i = currentIndex + 2; i >= currentIndex; i--) {
      if (i >= profiles.length) continue;
      const profile = profiles[i];
      const isTop = i === currentIndex;
      const offsetIndex = i - currentIndex; // 0 (top), 1, 2
      const photos = getPhotos(profile);
      const photoSrc = isTop ? photos[currentPhotoIndex] : photos[0];

      stack.push(
        <motion.div
          key={profile.id}
          style={isTop ? { x, y, rotate, opacity, scale } : {}}
          drag={isTop ? true : false}
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
          onDragEnd={isTop ? handleDragEnd : undefined}
          className={`absolute inset-0 rounded-2xl overflow-hidden glass-card flex flex-col shadow-2xl ${isTop ? (profile.hasSuperLikedMe ? 'z-30 cursor-grab active:cursor-grabbing border-2 border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.5)]' : 'z-30 cursor-grab active:cursor-grabbing border-primary/20') : offsetIndex === 1 ? 'z-20 scale-[0.95] translate-y-4 border-white/5 opacity-80' : 'z-10 scale-[0.90] translate-y-8 border-white/5 opacity-50'}`}
        >
          {/* Top Stamp Overlays (Only on top card) */}
          {isTop && (
            <>
              <motion.div style={{ opacity: likeOpacity }} className="swipe-stamp swipe-stamp-like">LIKE</motion.div>
              <motion.div style={{ opacity: nopeOpacity }} className="swipe-stamp swipe-stamp-nope">NOPE</motion.div>
              <motion.div style={{ opacity: superOpacity }} className="swipe-stamp swipe-stamp-super">SUPER</motion.div>
            </>
          )}

          {/* Photo Tap Areas (Only top card) */}
          {isTop && (
            <div className="absolute inset-0 z-20 flex" onClick={tapToChangePhoto}>
              <div className="w-1/2 h-full" />
              <div className="w-1/2 h-full" />
            </div>
          )}

          {/* Info Button (Only top card) */}
          {isTop && (
            <button
              className="absolute top-8 right-4 z-30 w-10 h-10 rounded-full bg-[rgba(0,0,0,0.4)] backdrop-blur-md flex items-center justify-center border border-[rgba(255,255,255,0.3)] text-[#ffffff] shadow-lg hover:scale-110 transition-transform btn-haptic"
              onClick={(e) => {
                e.stopPropagation();
                onSelectProfile(profile);
              }}
            >
              <span className="material-symbols-outlined text-lg material-icons-filled">info</span>
            </button>
          )}

          {/* Photo Pagination Dots */}
          {photos.length > 1 && (
            <div className="absolute top-4 left-4 right-4 z-20 flex gap-1.5 opacity-90">
              {photos.map((_, idx) => (
                <div key={idx} className={`flex-1 h-1 rounded-full ${idx === (isTop ? currentPhotoIndex : 0) ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-white/30'}`} />
              ))}
            </div>
          )}

          <div className="relative w-full h-full flex-1">
            <img alt={profile.name} className="w-full h-full object-cover select-none pointer-events-none" src={photoSrc} />

            <div className="absolute top-10 left-4 flex flex-col gap-2 z-20">
              {profile.hasSuperLikedMe && (
                <div className="bg-yellow-400 text-black uppercase text-[10px] font-black tracking-widest px-3 py-1.5 rounded-full flex items-center gap-1 select-none shadow-[0_0_15px_rgba(250,204,21,0.8)] animate-pulse">
                  <span className="material-symbols-outlined text-xs material-icons-filled">star</span>
                  <span>Super Liked You!</span>
                </div>
              )}
              {profile.isVerified && (
                <div className="bg-primary-container text-on-primary-fixed uppercase text-[10px] font-bold tracking-widest px-3 py-1.5 rounded-full backdrop-blur-md flex items-center gap-1 select-none">
                  <span className="material-symbols-outlined text-xs material-icons-filled">verified</span>
                  <span>Verified Intent</span>
                </div>
              )}
            </div>

            <div
              className="absolute bottom-0 left-0 w-full p-4 pt-20 bg-gradient-to-t from-[rgba(0,0,0,0.95)] via-[rgba(0,0,0,0.6)] to-transparent z-10 flex flex-col justify-end pointer-events-none select-none"
            >
              <div className="flex items-end justify-between w-full mb-2">
                <div className="flex flex-col">
                  <h2 className="text-3xl font-bold text-[#ffffff] flex items-center gap-1.5 tracking-tight">
                    {profile.name.split(' ')[0]}, {profile.age}
                    {profile.isVerified && <span className="material-symbols-outlined text-primary text-xl material-icons-filled shadow-sm">verified</span>}
                  </h2>
                  <p className="text-sm text-[#e0e0e0] font-medium mt-1">
                    {profile.occupation} • {profile.city}
                  </p>
                </div>

                {/* Circular compatibility score */}
                <div className="flex flex-col items-center justify-center w-[52px] h-[52px] rounded-full bg-tertiary-container/90 backdrop-blur-md shadow-lg border border-white/10 shrink-0 select-none">
                  <span className="text-[13px] font-black text-on-tertiary-container leading-none tracking-tighter">{profile.compatibilityPct}%</span>
                  <span className="material-symbols-outlined text-[10px] text-primary material-icons-filled mt-0.5">favorite</span>
                </div>
              </div>

              <div className="flex justify-between items-center mt-3 border-t border-[rgba(255,255,255,0.1)] pt-3">
                <div className="flex flex-wrap gap-2 flex-1">
                  <span className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] px-2 py-1 rounded-full text-[9px] font-bold text-[#ffffff]">Gothra: {profile.gothra}</span>
                  <span className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] px-2 py-1 rounded-full text-[9px] font-bold text-[#ffffff]">Native: {profile.nativePlace.split(',')[0]}</span>
                  <span className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] px-2 py-1 rounded-full text-[9px] font-bold text-[#ffffff]">{profile.subCommunity}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      );
    }
    return stack;
  };

  return (
    <main className="w-full max-w-md mx-auto flex flex-col items-center justify-start font-sans animate-fade-in relative z-10 h-full">
      {/* Horizontal Scrollable Filters Bar */}
      <section className="w-full flex gap-2 overflow-x-auto no-scrollbar py-1 border-b border-white/5 shrink-0 px-4">
        <button
          onClick={() => setShowFilterModal(true)}
          className="pill-selector border-white/10 text-on-surface hover:text-white shrink-0"
        >
          <span className="material-symbols-outlined text-sm select-none">tune</span>
          Filters
        </button>

        <button onClick={() => setShowFilterModal(true)} className={`pill-selector shrink-0 ${(discoverFilters.ageMin > 18 || discoverFilters.ageMax < 40) ? 'pill-selector-active' : ''}`}>
          Age: {discoverFilters.ageMin}-{discoverFilters.ageMax}
        </button>

        <button onClick={() => toggleFilter('diet')} className={`pill-selector shrink-0 ${discoverFilters.diet === 'Pure Vegetarian' ? 'pill-selector-active' : ''}`}>
          {discoverFilters.diet === 'Pure Vegetarian' ? 'Veg Only' : 'Any Diet'}
        </button>
      </section>

      {/* Discovery Active Deck Screen */}
      <div className="relative w-full flex-1 min-h-0 px-2 mt-0">
        {isLoadingProfiles ? (
          <div className="absolute inset-0 rounded-2xl skeleton-pulse skeleton-card shadow-lg" />
        ) : !activeProfile ? (
          <div className="absolute inset-0 glass-card rounded-2xl p-6 flex flex-col items-center justify-center text-center animate-scale-in border border-white/5 shadow-2xl">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
              <div className="w-20 h-20 bg-surface-container-highest border border-primary/20 rounded-full flex items-center justify-center relative z-10">
                <span className="material-symbols-outlined text-4xl text-primary material-icons-filled">search_off</span>
              </div>
            </div>
            <h3 className="text-xl font-black text-white mb-2 tracking-tight">No Profiles Found</h3>
            <p className="text-[13px] text-on-surface-variant leading-relaxed max-w-[240px] mb-8 font-medium">
              We couldn't find any approved profiles matching your current filters.
              Broaden your search or check back later!
            </p>
            <button
              onClick={async () => {
                setCurrentIndex(0);
                await store.clearSwipes();
              }}
              className="btn-haptic px-6 py-3.5 bg-primary/10 border border-primary/20 hover:bg-primary/20 rounded-xl text-[11px] font-black text-primary uppercase tracking-widest transition-colors shadow-sm"
            >
              Reset Filters / Cycle Back
            </button>
          </div>
        ) : (
          renderCardStack()
        )}
      </div>

      {/* Bottom Action Bar - Below card stack */}
      <section className="w-full shrink-0 flex justify-center items-center gap-5 md:gap-6 py-2 px-4 z-40 bg-background">
        <button
          disabled={!activeProfile || isLoadingProfiles}
          onClick={triggerDislike}
          className="w-14 h-14 rounded-full glass-card border border-white/10 flex justify-center items-center text-error hover:bg-error/10 hover:border-error/30 transition-all active:scale-90 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed btn-haptic"
        >
          <span className="material-symbols-outlined text-3xl font-bold">close</span>
        </button>
        <button
          disabled={!activeProfile || isLoadingProfiles}
          onClick={triggerSuperLike}
          className="w-12 h-12 rounded-full glass-card border border-white/10 flex justify-center items-center text-yellow-500 hover:bg-yellow-500/10 hover:border-yellow-500/30 transition-all active:scale-90 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed btn-haptic"
        >
          <span className="material-symbols-outlined text-2xl material-icons-filled">star</span>
        </button>
        <button
          disabled={!activeProfile || isLoadingProfiles}
          onClick={triggerLike}
          className="w-14 h-14 rounded-full glass-card border border-white/10 flex justify-center items-center text-primary hover:bg-primary/10 hover:border-primary/30 transition-all active:scale-90 shadow-[0_0_20px_rgba(73,75,214,0.2)] disabled:opacity-40 disabled:cursor-not-allowed btn-haptic"
        >
          <span className="material-symbols-outlined text-3xl material-icons-filled">favorite</span>
        </button>
      </section>

      {/* Match Modal Overlay */}
      <AnimatePresence>
        {store.matchModalUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6"
          >
            <motion.h1
              initial={{ scale: 0.5, y: -50, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: 'spring', damping: 15 }}
              className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#D8B4E2] via-[#E2C4F2] to-[#A480CF] mb-12 italic tracking-tight drop-shadow-[0_0_20px_rgba(216,180,226,0.3)] filter"
            >
              It's a Match!
            </motion.h1>

            <div className="flex items-center justify-center gap-4 mb-12">
              <motion.img
                initial={{ x: -100, opacity: 0, rotate: -20 }}
                animate={{ x: 0, opacity: 1, rotate: -5 }}
                transition={{ type: 'spring', damping: 20, delay: 0.2 }}
                src={store.currentUser?.imageUrl}
                alt="You"
                className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-2xl z-10"
              />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.5 }}
                className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.5)] z-20 absolute"
              >
                <span className="material-symbols-outlined text-primary text-2xl material-icons-filled">favorite</span>
              </motion.div>
              <motion.img
                initial={{ x: 100, opacity: 0, rotate: 20 }}
                animate={{ x: 0, opacity: 1, rotate: 5 }}
                transition={{ type: 'spring', damping: 20, delay: 0.3 }}
                src={store.matchModalUser.photos?.[0] || store.matchModalUser.imageUrl}
                alt={store.matchModalUser.name}
                className="w-32 h-32 rounded-full object-cover border-4 border-primary shadow-2xl z-10"
              />
            </div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="text-lg text-white font-medium mb-12 text-center"
            >
              You and {store.matchModalUser.name.split(' ')[0]} have liked each other!
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="flex flex-col w-full gap-4 max-w-xs"
            >
              <button
                onClick={() => {
                  store.setActiveChatProfile(store.matchModalUser);
                  store.setMatchModalUser(null);
                  store.setActiveView('chat');
                }}
                className="btn btn-primary py-4 text-sm tracking-widest shadow-[0_0_30px_rgba(139,92,246,0.3)]"
              >
                SEND MESSAGE
              </button>
              <button
                onClick={() => store.setMatchModalUser(null)}
                className="btn btn-ghost py-4 text-sm text-gray-400 hover:text-white"
              >
                KEEP SWIPING
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popover Filter Setup Dialog (Bottom Sheet) */}
      <AnimatePresence>
        {showFilterModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bottom-sheet-overlay"
              onClick={() => setShowFilterModal(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bottom-sheet p-6 pt-2"
            >
              <div className="bottom-sheet-handle" />

              <div className="flex justify-between items-center mb-6 mt-2">
                <h3 className="text-lg font-bold text-white">Search Preferences</h3>
                <button onClick={() => setShowFilterModal(false)} className="text-on-surface-variant hover:text-white btn-haptic">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="space-y-6 pb-safe">
                {/* Age Range */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">Age Range</label>
                    <span className="text-xs font-bold text-primary">{discoverFilters.ageMin} - {discoverFilters.ageMax}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="18" max="80"
                      value={discoverFilters.ageMin}
                      onChange={(e) => setDiscoverFilters({ ageMin: Math.min(Number(e.target.value), discoverFilters.ageMax - 1) })}
                      className="flex-1 accent-primary h-1 bg-surface-container rounded-full appearance-none outline-none"
                    />
                    <input
                      type="range"
                      min="18" max="80"
                      value={discoverFilters.ageMax}
                      onChange={(e) => setDiscoverFilters({ ageMax: Math.max(Number(e.target.value), discoverFilters.ageMin + 1) })}
                      className="flex-1 accent-primary h-1 bg-surface-container rounded-full appearance-none outline-none"
                    />
                  </div>
                </div>

                {/* City / Location (Premium-gated) */}
                <div className="space-y-2 relative">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">Location</label>
                    {!store.isUpgraded && (
                      <span className="flex items-center gap-1 text-[9px] font-bold text-secondary uppercase tracking-wider">
                        <span className="material-symbols-outlined text-xs material-icons-filled">lock</span>
                        Premium
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <select
                      value={store.isUpgraded ? discoverFilters.city : 'All'}
                      onChange={(e) => setDiscoverFilters({ city: e.target.value })}
                      disabled={!store.isUpgraded}
                      className={`input-premium ${!store.isUpgraded ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <option value="All">Everywhere (Current City Match)</option>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Pune">Pune</option>
                      <option value="Jaipur">Jaipur</option>
                      <option value="Jodhpur">Jodhpur</option>
                      <option value="Chennai">Chennai</option>
                      <option value="Ahmedabad">Ahmedabad</option>
                      <option value="Hyderabad">Hyderabad</option>
                      <option value="Surat">Surat</option>
                    </select>
                    {!store.isUpgraded && (
                      <div
                        className="absolute inset-0 rounded-xl cursor-pointer flex items-center justify-center"
                        onClick={() => {
                          store.setActiveView('premium');
                          setShowFilterModal(false);
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* Apply Buttons */}
                <div className="pt-4 flex gap-3 border-t border-white/5 mt-4">
                  <button
                    onClick={() => setDiscoverFilters({ ageMin: 18, ageMax: 80, city: 'All', diet: 'All', subCommunity: 'All' })}
                    className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-on-surface transition-colors btn-haptic"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => {
                      setCurrentIndex(0);
                      setShowFilterModal(false);
                    }}
                    className="flex-[2] py-3.5 btn-primary btn-haptic"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* KYC Lock Modal */}
      <AnimatePresence>
        {showKycLock && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md"
              onClick={() => setShowKycLock(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90%] max-w-sm glass-card p-6 flex flex-col items-center text-center shadow-2xl border border-white/10"
            >
              <div className="w-16 h-16 rounded-full bg-error/20 flex items-center justify-center mb-4 border border-error/30">
                <span className="material-symbols-outlined text-error text-3xl material-icons-filled">lock</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 tracking-tight">KYC Verification Required</h3>
              <p className="text-sm text-on-surface-variant mb-6 leading-relaxed">
                Your profile verification is currently <strong className="text-white uppercase">{store.currentUser?.verificationStatus}</strong>.
                You cannot interact with or match with other users until our admin curation team approves your profile.
              </p>
              <button
                onClick={() => setShowKycLock(false)}
                className="w-full btn-primary btn-haptic py-3 rounded-xl font-bold uppercase tracking-widest text-xs"
              >
                Understood
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
