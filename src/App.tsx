import { useEffect, useState } from 'react';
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
import AdminConsole from './components/AdminConsole';
import PrivacyPolicyView from './components/PrivacyPolicyView';
import TermsOfServiceView from './components/TermsOfServiceView';
import SettingsView from './components/SettingsView';

export default function App() {
  const store = useAppStore();
  const {
    activeView,
    setActiveView,
    currentUser,
    isAuthenticated,
    authLoading,
    globalAlert,
    initializeAuthListener,
    onboardingState,
    setOnboardingState,
    profiles,
    logout,
  } = store;

  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [profileSourceView, setProfileSourceView] = useState<'discover' | 'chat'>('discover');

  useEffect(() => {
    initializeAuthListener();
    
    // Heartbeat for online status
    let interval: NodeJS.Timeout;
    if (isAuthenticated) {
      store.updateLastActive();
      interval = setInterval(() => {
        store.updateLastActive();
      }, 60000); // every minute
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [initializeAuthListener, isAuthenticated]);

  if (authLoading) {
    return (
      <div className="w-full h-screen bg-background flex flex-col items-center justify-center">
        <div className="relative mb-8">
          <div className="w-24 h-24 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <span className="absolute inset-0 flex items-center justify-center material-symbols-outlined text-primary text-4xl material-icons-filled animate-pulse">
            volunteer_activism
          </span>
        </div>
        <div className="text-center">
          <h1 className="text-xl font-black text-white tracking-tight mb-2">Soulbound Marwadi</h1>
          <div className="w-32 h-1 bg-surface-container rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-primary w-1/2 rounded-full animate-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'splash':
        return <SplashView onLoginSuccess={() => {}} />;
      case 'onboarding':
        return (
          <div className="px-4 py-6 mt-14 max-w-lg mx-auto w-full h-[calc(100vh-80px)] overflow-y-auto no-scrollbar pb-32">
            <OnboardingFlow
              state={onboardingState}
              onChange={setOnboardingState}
              onBack={logout}
              onComplete={async () => {
                await store.handleAuthChange(store.supabaseUser);
                setActiveView('verificationPending');
              }}
            />
          </div>
        );
      case 'verificationPending':
        return (
          <div className="pt-20 px-4 max-w-lg mx-auto w-full">
            <VerificationPendingView
              onContactSupport={() => store.triggerToast('Support line initiated.')}
            />
          </div>
        );
      case 'discover':
        return (
          <div className="pt-safe mt-6 px-2 md:px-6 w-full h-[calc(100vh-100px)] flex justify-center">
            <DiscoverView
              profiles={profiles}
              onSelectProfile={(p) => {
                setSelectedProfile(p);
                setProfileSourceView('discover');
                setActiveView('profileDetail');
              }}
              onLike={store.likeProfile}
              onDislike={store.dislikeProfile}
              onSuperLike={store.superLikeProfile}
            />
          </div>
        );
      case 'chat':
        return (
          <div className="pt-safe mt-6 px-2 md:px-6 w-full">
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
          <div className="pt-safe mt-10 px-4 w-full overflow-y-auto h-[calc(100vh-80px)] pb-24 thin-scrollbar">
            <PremiumView
              onUpgradeSuccess={() => {
                store.triggerToast('Welcome to Premium!');
                setActiveView('discover');
              }}
            />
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
            onLike={store.likeProfile}
            onDislike={store.dislikeProfile}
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
          <div className="pt-safe mt-10 px-4 w-full overflow-y-auto h-[calc(100vh-80px)] pb-24 thin-scrollbar">
            <SettingsView />
          </div>
        );
      default:
        return <div className="text-white text-center mt-20">View not found</div>;
    }
  };

  // Safe area helper for native mobile rendering padding
  const ptSafe = 'pt-[env(safe-area-inset-top,0px)]';
  const showTabBar = ['discover', 'chat', 'premium', 'myProfile', 'settings'].includes(activeView);

  return (
    <div className={`w-full min-h-screen bg-background relative overflow-hidden font-sans ${ptSafe}`}>
      
      {/* Top Navigation Bar - Contextual based on activeView */}
      {showTabBar && activeView !== 'profileDetail' && (
        <header className="absolute top-0 left-0 w-full z-40 bg-surface/80 backdrop-blur-xl border-b border-white/5 h-16 flex items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary material-icons-filled text-2xl shadow-sm">volunteer_activism</span>
            <span className="text-lg font-black text-white tracking-tight hidden sm:block">Soulbound</span>
          </div>
          <div className="flex gap-4 items-center">
            {currentUser?.role === 'admin' && (
              <button onClick={() => setShowAdmin(true)} className="w-9 h-9 rounded-full bg-error/20 flex items-center justify-center text-error hover:bg-error/30 transition-colors btn-haptic">
                <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
              </button>
            )}
            <button onClick={() => setActiveView('premium')} className="bg-gradient-to-r from-primary to-secondary px-4 py-1.5 rounded-full text-on-primary-fixed text-[11px] font-bold uppercase tracking-widest shadow-md shadow-primary/20 btn-haptic flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] material-icons-filled">workspace_premium</span>
              Premium
            </button>
          </div>
        </header>
      )}

      {/* Main View Container */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeView}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          className="w-full h-full"
        >
          {renderActiveView()}
        </motion.div>
      </AnimatePresence>

      {/* iOS-style Bottom Tab Bar */}
      {showTabBar && (
        <nav className="tab-bar px-6 py-3 flex justify-around items-center">
          <TabButton icon="travel_explore" label="Discover" isActive={activeView === 'discover' || activeView === 'profileDetail'} onClick={() => setActiveView('discover')} />
          <TabButton icon="forum" label="Chats" isActive={activeView === 'chat'} onClick={() => setActiveView('chat')} badge={store.conversations.length} />
          <TabButton icon="person" label="Profile" isActive={activeView === 'myProfile'} onClick={() => setActiveView('myProfile')} />
          <TabButton icon="settings" label="Settings" isActive={activeView === 'settings'} onClick={() => setActiveView('settings')} />
        </nav>
      )}

      {/* Admin Console Modal */}
      {showAdmin && <AdminConsole onClose={() => setShowAdmin(false)} />}

      {/* Global Toast Notification System */}
      <AnimatePresence>
        {globalAlert && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="toast-container"
          >
            <div className="toast-item">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30">
                <span className="material-symbols-outlined text-primary text-[18px]">notifications_active</span>
              </div>
              <p className="text-sm font-semibold text-white tracking-wide">{globalAlert}</p>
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
        <span className={`material-symbols-outlined text-[24px] transition-all duration-300 ${isActive ? 'text-primary material-icons-filled scale-110 shadow-primary' : 'text-on-surface-variant group-hover:text-white'}`}>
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
