import './i18n';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppStore } from './store';
import { UserProfile } from './types';

// Components
import SplashView from './components/SplashView';
import OnboardingFlow from './components/OnboardingFlow';
import VerificationPendingView from './components/VerificationPendingView';
import DiscoverView from './components/DiscoverView';
import ChatView from './components/ChatView';
import ProfileDetailView from './components/ProfileDetailView';
import PremiumView from './components/PremiumView';
import LikesView from './components/LikesView';

import PrivacyPolicyView from './components/PrivacyPolicyView';
import TermsOfServiceView from './components/TermsOfServiceView';
import SettingsView from './components/SettingsView';
import MatchFoundModal from './components/MatchFoundModal';
import CheckoutView from './components/CheckoutView';
import { StarStoreView } from './components/StarStoreView';
import TutorialView from './components/TutorialView';
import iconUrl from '../app/assets/icon.png';
import appJson from '../app.json';

export default function App() {
  const activeView = useAppStore((s: any) => s.activeView);
  const setActiveView = useAppStore((s: any) => s.setActiveView);
  const currentUser = useAppStore((s: any) => s.currentUser);
  const isAuthenticated = useAppStore((s: any) => s.isAuthenticated);
  const authLoading = useAppStore((s: any) => s.authLoading);
  const globalAlert = useAppStore((s: any) => s.globalAlert);
  const initializeAuthListener = useAppStore((s: any) => s.initializeAuthListener);
  const onboardingState = useAppStore((s: any) => s.onboardingState);
  const setOnboardingState = useAppStore((s: any) => s.setOnboardingState);
  const profiles = useAppStore((s: any) => s.profiles);
  const logout = useAppStore((s: any) => s.logout);
  const updateLastActive = useAppStore((s: any) => s.updateLastActive);
  const handleAuthChange = useAppStore((s: any) => s.handleAuthChange);
  const supabaseUser = useAppStore((s: any) => s.supabaseUser);
  const likeProfile = useAppStore((s: any) => s.likeProfile);
  const dislikeProfile = useAppStore((s: any) => s.dislikeProfile);
  const superLikeProfile = useAppStore((s: any) => s.superLikeProfile);
  const triggerToast = useAppStore((s: any) => s.triggerToast);
  const conversations = useAppStore((s: any) => s.conversations);
  const matchModalUser = useAppStore((s: any) => s.matchModalUser);
  const setMatchModalUser = useAppStore((s: any) => s.setMatchModalUser);
  const activeChatProfile = useAppStore((s: any) => s.activeChatProfile);
  const setActiveChatProfile = useAppStore((s: any) => s.setActiveChatProfile);
  const completeTutorial = useAppStore((s: any) => s.completeTutorial);
  const appConfig = useAppStore((s: any) => s.appConfig);

  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [profileSourceView, setProfileSourceView] = useState<'discover' | 'chat' | 'likes'>('discover');

  useEffect(() => {
    initializeAuthListener();

    // Heartbeat for online status
    let interval: ReturnType<typeof setInterval>;
    if (isAuthenticated) {
      updateLastActive();
      interval = setInterval(() => {
        updateLastActive();
      }, 60000); // every minute
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [initializeAuthListener, isAuthenticated]);

  if (authLoading) {
    return (
      <div className="w-full h-[100dvh] bg-background flex flex-col items-center justify-center">
        <div className="relative mb-8">
          <div className="w-24 h-24 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <span className="absolute inset-0 flex items-center justify-center material-symbols-outlined text-primary text-4xl material-icons-filled animate-pulse">
            volunteer_activism
          </span>
        </div>
        <div className="text-center">
          <h1 className="text-xl font-black text-on-surface tracking-tight mb-2">Milan - Marwadi Dating</h1>
          <div className="w-32 h-1 bg-surface-container rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-primary w-1/2 rounded-full animate-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  // --- OTA Force Update Logic ---
  const currentVersion = appJson.expo.version;
  const requiredVersion = appConfig?.force_update?.required_version;
  
  const isUpdateRequired = () => {
    if (!requiredVersion) return false;
    // Simple semantic version check (e.g. 1.2.0 < 2.0.0)
    const curParts = currentVersion.split('.').map(Number);
    const reqParts = requiredVersion.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      if ((curParts[i] || 0) < (reqParts[i] || 0)) return true;
      if ((curParts[i] || 0) > (reqParts[i] || 0)) return false;
    }
    return false;
  };

  if (isUpdateRequired()) {
    return (
      <div className="w-full h-[100dvh] bg-background flex flex-col items-center justify-center p-8 text-center z-50">
        <span className="material-symbols-outlined text-primary text-6xl mb-4">system_update</span>
        <h1 className="text-2xl font-black text-on-surface mb-2">Update Required</h1>
        <p className="text-on-surface-variant mb-8">{appConfig.force_update.message || 'A new version of the app is available and required to continue.'}</p>
        <button onClick={() => window.location.reload()} className="px-8 py-3 bg-primary text-white font-bold rounded-xl shadow-lg">Refresh App</button>
      </div>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'splash':
        return <SplashView onLoginSuccess={() => { }} />;
      case 'onboarding':
        return (
          <div className="px-4 py-6 mt-14 max-w-lg mx-auto w-full h-[calc(100vh-80px)] overflow-y-auto no-scrollbar pb-32">
            <OnboardingFlow
              state={onboardingState}
              onChange={setOnboardingState}
              onBack={logout}
              onComplete={async () => {
                await handleAuthChange(supabaseUser);
                setActiveView('verificationPending');
              }}
            />
          </div>
        );
      case 'verificationPending':
        return (
          <div className="pt-20 px-4 max-w-lg mx-auto w-full">
            <VerificationPendingView
              onContactSupport={() => triggerToast('Support line initiated.')}
            />
          </div>
        );
      case 'discover':
        return (
          <div className="py-6 px-2 md:px-6 w-full h-full flex flex-col items-center">
            <DiscoverView
              profiles={profiles}
              onSelectProfile={(p) => {
                setSelectedProfile(p);
                setProfileSourceView('discover');
                setActiveView('profileDetail');
              }}
              onLike={(p, isSuper) => { likeProfile(p, isSuper); }}
              onDislike={(p) => { dislikeProfile(p); }}
              onSuperLike={(p, msg) => { superLikeProfile(p); }}
              showTutorial={!currentUser?.hasSeenTutorial}
              onCompleteTutorial={() => completeTutorial()}
            />
          </div>
        );
      case 'likes':
        return (
          <div className="md:py-6 md:px-6 w-full h-full overflow-hidden">
            <LikesView
              onViewProfile={(p) => {
                setSelectedProfile(p);
                setProfileSourceView('likes');
                setActiveView('profileDetail');
              }}
            />
          </div>
        );
      case 'chat':
        return (
          <div className="md:py-6 md:px-6 w-full h-full overflow-hidden">
            <ChatView
              onBack={() => setActiveView('discover')}
              onViewProfile={(p) => {
                setSelectedProfile(p);
                setProfileSourceView('chat');
                setActiveView('profileDetail');
              }}
            />
          </div>
        );
      case 'chatDetail':
        return null;
      case 'premium':
        return (
          <div className="py-6 px-4 w-full h-full">
            <PremiumView
              onBack={() => setActiveView('discover')}
              onUpgradeSuccess={() => {
                triggerToast('Welcome to Premium!');
                setActiveView('discover');
              }}
            />
          </div>
        );
      case 'checkout':
        return (
          <div className="py-6 px-4 w-full h-full">
            <CheckoutView />
          </div>
        );
      case 'starStore':
        return (
          <div className="py-6 px-4 w-full h-full">
            <StarStoreView />
          </div>
        );
      case 'profileDetail':
        if (!selectedProfile) return null;
        return (
          <ProfileDetailView
            profile={selectedProfile}
            onBack={() => {
              setSelectedProfile(null);
              setActiveView(profileSourceView);
            }}
            onLike={(p) => { likeProfile(p); }}
            onDislike={(p) => { dislikeProfile(p); }}
          />
        );
      case 'myProfile':
        if (!currentUser) return null;
        return (
          <ProfileDetailView
            profile={currentUser}
            onBack={() => setActiveView('discover')}
            isViewOnly
          />
        );
      case 'privacyPolicy':
        return <PrivacyPolicyView />;
      case 'termsOfService':
        return <TermsOfServiceView />;
      case 'settings':
        return (
          <div className="py-6 px-4 w-full h-full overflow-y-auto thin-scrollbar">
            <SettingsView />
          </div>
        );
      default:
        return <div className="text-on-surface text-center mt-20">View not found</div>;
    }
  };

  // Read exact native safe area inset from the Expo wrapper URL if available
  const urlParams = new URLSearchParams(window.location.search);
  const nativeTopInset = urlParams.get('topInset');
  const safeAreaStyle = nativeTopInset ? { paddingTop: `${nativeTopInset}px` } : {};
  // Fallback to CSS env() if not running in the custom Expo wrapper (e.g. mobile browser)
  const ptSafeClass = nativeTopInset ? '' : 'pt-[env(safe-area-inset-top,0px)]';

  const showTabBar = ['discover', 'likes', 'chat', 'premium', 'myProfile', 'settings'].includes(activeView) && !(activeView === 'chat' && activeChatProfile);

  return (
    <div className="fixed inset-0 bg-background flex flex-col overflow-hidden font-sans">
      {/* System Alert Banner */}
      {appConfig?.system_alert?.show && (
        <div className={`w-full py-2 px-4 z-50 flex items-center justify-center gap-2 text-sm font-bold text-white shadow-md ${
          appConfig.system_alert.type === 'error' ? 'bg-red-500' :
          appConfig.system_alert.type === 'warning' ? 'bg-yellow-500 text-yellow-950' : 'bg-blue-500'
        }`}>
          <span className="material-symbols-outlined text-[16px]">info</span>
          {appConfig.system_alert.message}
        </div>
      )}

      {/* Top Navigation Bar - Contextual based on activeView */}
      {showTabBar && activeView !== 'profileDetail' && activeView !== 'myProfile' && (
        <header style={safeAreaStyle} className={`shrink-0 w-full z-40 bg-surface/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4 py-3 ${ptSafeClass}`}>
          <div className="flex items-center gap-2">
            <img src={iconUrl as unknown as string} alt="Milan Logo" className="w-8 h-8 object-contain drop-shadow-sm" />
            <span className="text-2xl font-black bg-gradient-to-r from-primary to-[#feb47b] text-transparent bg-clip-text tracking-tighter" style={{ fontFamily: '"Playfair Display", "Georgia", serif', fontStyle: 'italic', paddingRight: '2px' }}>Milan</span>
          </div>
          <div className="flex gap-3 items-center">

            <button
              className="w-9 h-9 rounded-full bg-on-surface/5 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-on-surface/10 transition-colors btn-haptic relative"
              onClick={() => triggerToast('No new notifications')}
            >
              <span className="material-symbols-outlined text-[18px]">notifications</span>
              {/* Fake red dot for notifications */}
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border border-surface"></span>
            </button>
            {(!currentUser?.premiumPlanType || currentUser?.premiumPlanType === 'free') && (
              <button onClick={() => setActiveView('premium')} className="bg-gradient-to-r from-primary to-secondary px-4 py-1.5 rounded-full text-on-primary-fixed text-[11px] font-bold uppercase tracking-widest shadow-md shadow-primary/20 btn-haptic flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] material-icons-filled">workspace_premium</span>
                Premium
              </button>
            )}
          </div>
        </header>
      )}

      {/* Main View Container */}
      <div className="flex-1 relative overflow-hidden bg-background">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            className="absolute inset-0 w-full h-full overflow-y-auto"
          >
            {renderActiveView()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* iOS-style Bottom Tab Bar */}
      {showTabBar && (
        <nav className="tab-bar shrink-0 flex justify-around items-center px-6 py-3">
          <TabButton icon="travel_explore" label="Discover" isActive={activeView === 'discover' || (activeView === 'profileDetail' && profileSourceView === 'discover')} onClick={() => setActiveView('discover')} />
          <TabButton icon="favorite" label="Likes" isActive={activeView === 'likes' || (activeView === 'profileDetail' && profileSourceView === 'likes')} onClick={() => setActiveView('likes')} />
          <TabButton icon="forum" label="Chats" isActive={activeView === 'chat'} onClick={() => setActiveView('chat')} badge={conversations.reduce((sum: any, c: any) => sum + (c.unreadCount || 0), 0)} />
          <TabButton icon="person" label="Profile" isActive={activeView === 'myProfile'} onClick={() => setActiveView('myProfile')} />
          <TabButton icon="settings" label="Settings" isActive={activeView === 'settings'} onClick={() => setActiveView('settings')} />
        </nav>
      )}


      {/* Match Found Modal */}
      {matchModalUser && (
        <MatchFoundModal
          currentUser={currentUser}
          matchedUser={matchModalUser}
          isSuperMatch={false}
          onClose={() => setMatchModalUser(null)}
          onStartChat={() => {
            setActiveChatProfile(matchModalUser);
            setMatchModalUser(null);
            setActiveView('chat');
          }}
        />
      )}

      {/* Global Toast Notification System */}
      <AnimatePresence>
        {globalAlert && (
          <motion.div
            initial={{ opacity: 0, y: -30, x: '-50%', scale: 0.9 }}
            animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
            exit={{ opacity: 0, y: -20, x: '-50%', scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="toast-container overflow-hidden"
          >
            <div className="toast-item justify-between w-full">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30">
                  <span className="material-symbols-outlined text-primary text-[18px]">notifications_active</span>
                </div>
                <p className="text-sm font-semibold text-on-surface tracking-wide">{globalAlert}</p>
              </div>
              <button
                onClick={() => useAppStore.setState({ globalAlert: null })}
                className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-on-surface transition-colors cursor-pointer select-none"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Custom Tab Button Component
function TabButton({ icon, label, isActive, onClick, badge }: { icon: string; label: string; isActive: boolean; onClick: () => void; badge?: number }) {
  return (
    <button onClick={onClick} className="relative flex flex-col items-center justify-center gap-1 p-2 w-16 btn-haptic group">
      {isActive && (
        <motion.div layoutId="tabIndicator" className="tab-indicator w-8" transition={{ type: 'spring', damping: 25, stiffness: 300 }} />
      )}
      <div className="relative">
        <span className={`material-symbols-outlined text-[24px] transition-all duration-300 ${isActive ? 'text-primary material-icons-filled scale-110 shadow-primary' : 'text-on-surface-variant group-hover:text-on-surface'}`}>
          {icon}
        </span>
        {badge ? (
          <span className="absolute -top-1 -right-2 bg-error text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-md">
            {badge > 9 ? '9+' : badge}
          </span>
        ) : null}
      </div>
      <span className={`text-[9px] font-bold transition-all duration-300 ${isActive ? 'text-primary tracking-wide' : 'text-on-surface-variant'}`}>
        {label}
      </span>
    </button>
  );
}
