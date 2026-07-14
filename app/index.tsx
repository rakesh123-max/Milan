import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StatusBar, StyleSheet, Animated, Image, Platform, LogBox } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../src/store';
import SplashView from '../src/components/SplashView';
import OnboardingFlow from '../src/components/OnboardingFlow';
import VerificationPendingView from '../src/components/VerificationPendingView';
import DiscoverView from '../src/components/DiscoverView';
import ProfileDetailView from '../src/components/ProfileDetailView';
import SettingsView from '../src/components/SettingsView';
import ChatView from '../src/components/ChatView';
import PremiumView from '../src/components/PremiumView';
import { StarStoreView } from '../src/components/StarStoreView';
import MatchFoundModal from '../src/components/MatchFoundModal';
import NotificationsView from '../src/components/NotificationsView';
import CheckoutView from '../src/components/CheckoutView';
import FeedbackView from '../src/components/FeedbackView';
import PrivacyPolicyView from '../src/components/PrivacyPolicyView';
import TermsOfServiceView from '../src/components/TermsOfServiceView';
import TutorialView from '../src/components/TutorialView';
import { UserProfile } from '../src/types';
import { useTheme } from '../src/theme';
import appJson from '../app.json';

LogBox.ignoreLogs([
  'VirtualizedList: You have a large list that is slow to update',
  'Navigation Ready'
]);

export default function App() {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);

  const activeView = useAppStore((s: any) => s.activeView);
  const setActiveView = useAppStore((s: any) => s.setActiveView);
  const authLoading = useAppStore((s: any) => s.authLoading);
  const initializeAuthListener = useAppStore((s: any) => s.initializeAuthListener);
  const isAuthenticated = useAppStore((s: any) => s.isAuthenticated);
  const currentUser = useAppStore((s: any) => s.currentUser);
  const logout = useAppStore((s: any) => s.logout);
  const updateLastActive = useAppStore((s: any) => s.updateLastActive);
  const theme = useAppStore((s: any) => s.theme);
  const onboardingState = useAppStore((s: any) => s.onboardingState);
  const setOnboardingState = useAppStore((s: any) => s.setOnboardingState);
  const handleAuthChange = useAppStore((s: any) => s.handleAuthChange);
  const supabaseUser = useAppStore((s: any) => s.supabaseUser);
  const triggerToast = useAppStore((s: any) => s.triggerToast);
  const profiles = useAppStore((s: any) => s.profiles);
  const likeProfile = useAppStore((s: any) => s.likeProfile);
  const dislikeProfile = useAppStore((s: any) => s.dislikeProfile);
  const superLikeProfile = useAppStore((s: any) => s.superLikeProfile);
  const conversations = useAppStore((s: any) => s.conversations);
  const activeChatProfile = useAppStore((s: any) => s.activeChatProfile);
  const matchModalUser = useAppStore((s: any) => s.matchModalUser);
  const setMatchModalUser = useAppStore((s: any) => s.setMatchModalUser);
  const setActiveChatProfile = useAppStore((s: any) => s.setActiveChatProfile);
  const notifications = useAppStore((s: any) => s.notifications);
  const globalAlert = useAppStore((s: any) => s.globalAlert);
  const appConfig = useAppStore((s: any) => s.appConfig);

  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [profileSourceView, setProfileSourceView] = useState<'discover' | 'chat'>('discover');
  
  // Carousel Tutorial State
  const [showCarousel, setShowCarousel] = useState(false);

  useEffect(() => {
    // If user is loaded and hasn't seen the tutorial, show it
    if (currentUser && currentUser.hasSeenTutorial === false) {
      setShowCarousel(true);
    }
  }, [currentUser?.hasSeenTutorial]);

  useEffect(() => {
    initializeAuthListener();

    let interval: ReturnType<typeof setInterval>;
    if (isAuthenticated) {
      updateLastActive();
      interval = setInterval(() => {
        updateLastActive();
      }, 60000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [initializeAuthListener, isAuthenticated]);

  // Theme Transition Animation Setup
  const [isTransitioning, setIsTransitioning] = useState(false);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  // Listen for theme changes to trigger flash
  const prevThemeRef = React.useRef(theme);
  useEffect(() => {
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      // Start fade bridge
      setIsTransitioning(true);
      fadeAnim.setValue(1);
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setIsTransitioning(false);
      });
    }
  }, [theme]);

  const isForceUpdate = React.useMemo(() => {
    if (!appConfig?.force_update?.required_version) return false;
    const required = appConfig.force_update.required_version.split('.').map(Number);
    const current = appJson.expo.version.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      if ((current[i] || 0) < (required[i] || 0)) return true;
      if ((current[i] || 0) > (required[i] || 0)) return false;
    }
    return false;
  }, [appConfig]);

  if (authLoading) {
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.loadingText}>Milan - Marwadi Dating</Text>
      </View>
    );
  }

  if (isForceUpdate) {
    return (
      <View style={[s.loadingContainer, { padding: 24 }]}>
        <Ionicons name="warning" size={64} color={colors.error} />
        <Text style={[s.loadingText, { textAlign: 'center', marginTop: 24, fontSize: 24 }]}>Update Required</Text>
        <Text style={{ color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 12, fontSize: 16 }}>
          A new version of Milan is available. Please update to continue using the app.
        </Text>
      </View>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'splash':
        return <SplashView onLoginSuccess={() => { }} />;
      case 'onboarding':
        return (
          <OnboardingFlow
            state={onboardingState}
            onChange={setOnboardingState}
            onBack={logout}
            onComplete={async () => {
              await handleAuthChange(supabaseUser);
              setActiveView('verificationPending');
            }}
          />
        );
      case 'verificationPending':
        return (
          <VerificationPendingView
            onContactSupport={() => triggerToast('Support line initiated.')}
          />
        );
      case 'discover':
        return (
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
          />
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
      case 'settings':
        return <SettingsView />;
      case 'chat':
        return (
          <ChatView
            onBack={() => setActiveView('discover')}
            onViewProfile={(p) => {
              setSelectedProfile(p);
              setProfileSourceView('chat');
              setActiveView('profileDetail');
            }}
          />
        );
      case 'premium':
        return (
          <PremiumView
            onUpgradeSuccess={(plan) => {
              useAppStore.setState({ isUpgraded: true });
              triggerToast(`Successfully upgraded to ${plan} tier!`);
              setActiveView('settings');
            }}
          />
        );
      case 'checkout':
        return <CheckoutView />;
      case 'starStore':
        return <StarStoreView />;
      case 'notifications':
        return <NotificationsView />;
      case 'feedback':
        return <FeedbackView />;
      case 'privacyPolicy':
        return <PrivacyPolicyView />;
      case 'termsOfService':
        return <TermsOfServiceView />;
      default:
        return (
          <View style={s.centeredContainer}>
            <Text style={s.defaultText}>
              View '{activeView}' not yet migrated.
            </Text>
          </View>
        );
    }
  };

  const showTabBar = ['discover', 'chat', 'premium', 'myProfile', 'settings'].includes(activeView) && !(activeView === 'chat' && activeChatProfile);

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      {appConfig?.system_alert?.show && (
        <View style={[
          { paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
          appConfig.system_alert.type === 'error' ? { backgroundColor: colors.error } :
          appConfig.system_alert.type === 'warning' ? { backgroundColor: '#F59E0B' } :
          { backgroundColor: colors.primary }
        ]}>
          <Ionicons name="information-circle" size={18} color={appConfig.system_alert.type === 'warning' ? '#451A03' : colors.white} style={{ marginRight: 8 }} />
          <Text style={{ 
            color: appConfig.system_alert.type === 'warning' ? '#451A03' : colors.white,
            fontWeight: '700', fontSize: 14 
          }}>
            {appConfig.system_alert.message}
          </Text>
        </View>
      )}

      {/* Top Header */}
      {showTabBar && activeView !== 'profileDetail' && activeView !== 'myProfile' && (
        <View style={s.header}>
          <View style={s.headerLeft}>
            <Image source={require('./assets/icon.png')} style={{ width: 34, height: 34 }} resizeMode="contain" />
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginLeft: 8 }}>
              <Text style={{ fontSize: 28, fontWeight: '900', color: colors.primary, fontFamily: Platform.OS === 'ios' ? 'Didot' : 'serif', letterSpacing: 1, textShadowColor: 'rgba(255, 126, 95, 0.4)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}>M</Text>
              <Text style={{ fontSize: 20, fontWeight: '700', color: colors.white, fontFamily: Platform.OS === 'ios' ? 'Didot' : 'serif', letterSpacing: 2, marginBottom: 2 }}>ILAN</Text>
            </View>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity onPress={() => setActiveView('notifications')} style={s.notifBtn}>
              <Ionicons name="notifications" size={24} color={colors.onSurfaceVariant} />
              {notifications?.some(n => !n.is_read) && <View style={s.notifDot} />}
            </TouchableOpacity>
            {(!currentUser?.premiumPlanType || currentUser?.premiumPlanType === 'free') && (
              <TouchableOpacity onPress={() => setActiveView('premium')} style={s.premiumBtn}>
                <Ionicons name="star" size={14} color={colors.primary} />
                <Text style={s.premiumBtnText}>PREMIUM</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Main Content */}
      <View style={s.mainContent}>
        {renderActiveView()}
      </View>

      {/* Bottom Tab Bar */}
      {showTabBar && (
        <View style={s.tabBar}>
          <TabButton
            icon="compass"
            label="Discover"
            isActive={activeView === 'discover' || activeView === 'profileDetail'}
            onClick={() => setActiveView('discover')}
            colors={colors} s={s}
          />
          <TabButton
            icon="chatbubbles"
            label="Chats"
            isActive={activeView === 'chat'}
            onClick={() => setActiveView('chat')}
            badge={conversations?.reduce((sum: number, c: any) => sum + (c.unreadCount || 0), 0) || 0}
            colors={colors} s={s}
          />
          <TabButton
            icon="person"
            label="Profile"
            isActive={activeView === 'myProfile'}
            onClick={() => setActiveView('myProfile')}
            colors={colors} s={s}
          />
          <TabButton
            icon="settings"
            label="Settings"
            isActive={activeView === 'settings'}
            onClick={() => setActiveView('settings')}
            colors={colors} s={s}
          />
        </View>
      )}

      {/* Global Toast */}
      {globalAlert && (
        <View style={s.toast}>
          <View style={s.toastInner}>
            <View style={s.toastIcon}>
              <Ionicons name="notifications" size={16} color={colors.primary} />
            </View>
            <Text style={s.toastText}>{globalAlert}</Text>
          </View>
          <TouchableOpacity onPress={() => useAppStore.setState({ globalAlert: null })}>
            <Ionicons name="close" size={20} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>
      )}

      {/* Smooth Theme Transition Overlay */}
      {isTransitioning && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.background, opacity: fadeAnim, zIndex: 9999 }
          ]}
        />
      )}
      {matchModalUser && (
        <MatchFoundModal
          currentUser={currentUser}
          matchedUser={matchModalUser}
          isSuperMatch={false}
          onClose={() => setMatchModalUser(null)}
          onStartChat={() => {
            const matchedUser = matchModalUser;
            setMatchModalUser(null);
            if (matchedUser) {
              setActiveChatProfile(matchedUser);
              setActiveView('chat');
            }
          }}
        />
      )}

      {/* Carousel Tutorial Overlay */}
      {showCarousel && (
        <TutorialView 
          onComplete={() => {
            setShowCarousel(false);
            // We intentionally don't call store.completeTutorial() here yet!
            // We let them close the carousel, reveal the Discover screen, 
            // and complete the Coach Marks there, which will trigger the final DB save.
          }} 
        />
      )}

    </SafeAreaView>
  );
}

function TabButton({ icon, label, isActive, onClick, badge, colors, s }: { icon: any; label: string; isActive: boolean; onClick: () => void; badge?: number; colors: any; s: any }) {
  return (
    <TouchableOpacity onPress={onClick} style={s.tabButton}>
      <View style={s.tabIconWrap}>
        <Ionicons name={icon} size={24} color={isActive ? colors.primary : colors.onSurfaceVariant} />
        {badge ? (
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[s.tabLabel, isActive && s.tabLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: colors.white, fontWeight: '900', marginTop: 16, fontSize: 20 },
  centeredContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  premiumText: { color: colors.white, fontWeight: '700', marginTop: 16 },
  defaultText: { color: colors.white, textAlign: 'center' },
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '900', color: colors.primary, marginLeft: 8, fontStyle: 'italic', letterSpacing: -0.5, textShadowColor: 'rgba(255, 126, 95, 0.3)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  notifBtn: { position: 'relative' },
  notifDot: { position: 'absolute', top: 0, right: 0, width: 8, height: 8, backgroundColor: colors.error, borderRadius: 4 },
  premiumBtn: { backgroundColor: colors.primaryContainer, borderWidth: 1, borderColor: colors.primary, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 9999, flexDirection: 'row', alignItems: 'center' },
  premiumBtnText: { color: colors.primary, fontWeight: '700', fontSize: 10, letterSpacing: 2, marginLeft: 4 },
  mainContent: { flex: 1, position: 'relative' },
  tabBar: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: colors.surfaceContainer, paddingVertical: 8, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: colors.borderLight },
  tabButton: { alignItems: 'center', justifyContent: 'center', padding: 8, width: 64 },
  tabIconWrap: { position: 'relative' },
  badge: { position: 'absolute', top: -4, right: -8, backgroundColor: colors.error, borderRadius: 9999, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: '900' },
  tabLabel: { fontSize: 9, fontWeight: '700', marginTop: 4, color: colors.onSurfaceVariant },
  tabLabelActive: { color: colors.primary },
  toast: { position: 'absolute', top: 80, left: 16, right: 16, backgroundColor: colors.surface, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, elevation: 10, zIndex: 50 },
  toastInner: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 16 },
  toastIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  toastText: { fontSize: 14, fontWeight: '600', color: colors.white },
});
