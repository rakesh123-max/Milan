import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StatusBar, StyleSheet, Animated, Image } from 'react-native';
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
import { UserProfile } from '../src/types';
import { useTheme } from '../src/theme';

export default function App() {
  console.log("App Started");
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);

  const store = useAppStore();
  const {
    activeView,
    setActiveView,
    authLoading,
    initializeAuthListener,
    isAuthenticated,
    currentUser,
    logout
  } = store;

  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [profileSourceView, setProfileSourceView] = useState<'discover' | 'chat'>('discover');

  useEffect(() => {
    initializeAuthListener();
    
    let interval: ReturnType<typeof setInterval>;
    if (isAuthenticated) {
      store.updateLastActive();
      interval = setInterval(() => {
        store.updateLastActive();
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
  const prevThemeRef = React.useRef(store.theme);
  useEffect(() => {
    if (prevThemeRef.current !== store.theme) {
      prevThemeRef.current = store.theme;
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
  }, [store.theme]);

  if (authLoading) {
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.loadingText}>Hook - Marwadi Dating</Text>
      </View>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'splash':
        return <SplashView onLoginSuccess={() => {}} />;
      case 'onboarding':
        return (
          <OnboardingFlow
            state={store.onboardingState}
            onChange={store.setOnboardingState}
            onBack={logout}
            onComplete={async () => {
              await store.handleAuthChange(store.supabaseUser);
              setActiveView('verificationPending');
            }}
          />
        );
      case 'verificationPending':
        return (
          <VerificationPendingView
            onContactSupport={() => store.triggerToast('Support line initiated.')}
          />
        );
      case 'discover':
        return (
          <DiscoverView
            profiles={store.profiles}
            onSelectProfile={(p) => {
              setSelectedProfile(p);
              setProfileSourceView('discover');
              setActiveView('profileDetail');
            }}
            onLike={(p, isSuper) => { store.likeProfile(p, isSuper); }}
            onDislike={(p) => { store.dislikeProfile(p); }}
            onSuperLike={(p, msg) => { store.superLikeProfile(p); }}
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
            onLike={(p) => { store.likeProfile(p); }}
            onDislike={(p) => { store.dislikeProfile(p); }}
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
              store.triggerToast(`Successfully upgraded to ${plan} tier!`);
              store.setActiveView('settings');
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

  const showTabBar = ['discover', 'chat', 'premium', 'myProfile', 'settings'].includes(activeView) && !(activeView === 'chat' && store.activeChatProfile);

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle={store.theme === 'dark' ? 'light-content' : 'dark-content'} />
      
      {/* Top Header */}
      {showTabBar && activeView !== 'profileDetail' && activeView !== 'myProfile' && (
        <View style={s.header}>
          <View style={s.headerLeft}>
            <Image source={require('./assets/Hook app logo.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
            <Text style={s.headerTitle}>Hook</Text>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity onPress={() => setActiveView('notifications')} style={s.notifBtn}>
              <Ionicons name="notifications" size={24} color={colors.onSurfaceVariant} />
              {store.notifications?.some(n => !n.is_read) && <View style={s.notifDot} />}
            </TouchableOpacity>
            {(!store.currentUser?.premiumPlanType || store.currentUser?.premiumPlanType === 'free') && (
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
            badge={store.conversations?.reduce((sum: number, c: any) => sum + (c.unreadCount || 0), 0) || 0} 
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
      {store.globalAlert && (
        <View style={s.toast}>
          <View style={s.toastInner}>
            <View style={s.toastIcon}>
              <Ionicons name="notifications" size={16} color={colors.primary} />
            </View>
            <Text style={s.toastText}>{store.globalAlert}</Text>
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
      {store.matchModalUser && (
        <MatchFoundModal 
          currentUser={store.currentUser}
          matchedUser={store.matchModalUser}
          isSuperMatch={false}
          onClose={() => store.setMatchModalUser(null)}
          onStartChat={() => {
            const matchedUser = store.matchModalUser;
            store.setMatchModalUser(null);
            if (matchedUser) {
              store.setActiveChatProfile(matchedUser);
              setActiveView('chat');
            }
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
  headerTitle: { fontSize: 20, fontWeight: '900', color: colors.white, marginLeft: 8 },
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
