import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, OnboardingState, DiscoverFilters } from './types';
import { supabase } from './supabase';
import { User as SupabaseUser } from '@supabase/supabase-js';
import {
  trackVerificationApproved,
  trackProfileLiked,
  trackProfileStarred,
  trackMatchCreated
} from './analytics';

interface AppState {
  currentUser: UserProfile | null;
  supabaseUser: SupabaseUser | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  activeView: string;
  likedProfiles: string[];
  dislikedProfiles: string[];
  profiles: UserProfile[];
  conversations: UserProfile[];
  activeChatProfile: UserProfile | null;
  matchModalUser: UserProfile | null;
  globalAlert: string | null;
  isUpgraded: boolean;
  theme: 'light' | 'dark' | 'royalGold' | 'midnightBlue' | 'emeraldGreen' | 'platinumSilver';
  onboardingState: OnboardingState;
  discoverFilters: DiscoverFilters;
  checkoutItem: { planType: string; priceText: string; planName: string } | null;
  setCheckoutItem: (item: { planType: string; priceText: string; planName: string } | null) => void;
  notifications?: any[];
  appConfig: {
    system_alert?: { show: boolean; type: string; message: string };
    force_update?: { required_version: string; message: string };
    dynamic_discounts?: { women_discount_percent: number };
  };

  // Loading states
  isLoadingProfiles: boolean;
  isLoadingChats: boolean;
  discoverCurrentIndex: number;

  // Actions
  initializeAuthListener: () => void;
  fetchAppConfig: () => Promise<void>;
  setAuthLoading: (loading: boolean) => void;
  setActiveView: (view: string) => void;
  setDiscoverCurrentIndex: (updater: number | ((prev: number) => number)) => void;
  setOnboardingState: (updates: Partial<OnboardingState>) => void;
  setDiscoverFilters: (updates: Partial<DiscoverFilters>) => void;
  triggerToast: (msg: string) => void;
  registerPushToken: () => Promise<void>;
  setMatchModalUser: (user: UserProfile | null) => void;
  clearSwipes: () => Promise<void>;
  logout: () => Promise<void>;

  // Discover & Swiping
  fetchDiscoverProfiles: () => Promise<void>;
  likeProfile: (profile: UserProfile, isSuperLike?: boolean) => Promise<void>;
  dislikeProfile: (profile: UserProfile) => Promise<void>;
  superLikeProfile: (profile: UserProfile) => Promise<void>;

  // Chats & Matches
  fetchConversations: () => void;
  setActiveChatProfile: (profile: UserProfile | null) => void;
  markMessagesAsRead: (chatId: string) => Promise<void>;
  toggleTheme: () => void;
  setTheme: (theme: AppState['theme']) => void;

  // Chat Extensions
  activeMessages: import('./types').ChatMessage[];
  lastSwipeAction: import('./types').SwipeAction | null;
  fetchMessages: (chatId: string) => Promise<void>;
  sendMessage: (chatId: string, text: string, type?: string) => Promise<void>;
  editMessage: (messageId: string, newText: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  blockUser: (userId: string) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  deleteConversation: (userId: string) => Promise<void>;
  // Dynamic Store Configuration
  subscriptionPlans: any[];
  starPackages: any[];
  fetchDynamicStoreConfig: () => Promise<void>;

  // AI Store
  generateBio: (prompt: string) => Promise<string>;

  // Discover Extensions
  rewindSwipe: () => Promise<UserProfile | null>;
  activateBoost: () => Promise<void>;

  // Notifications
  fetchNotifications: () => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;

  // Internal
  handleAuthChange: (sUser: SupabaseUser | null) => Promise<void>;

  // Profile
  updateProfile: (updates: Record<string, any>) => Promise<void>;

  // Admin Operations
  approveVerification: (userId: string) => Promise<void>;
  rejectVerification: (userId: string) => Promise<void>;
  banUser: (userId: string) => Promise<void>;
  updateLastActive: () => Promise<void>;
  completeTutorial: () => Promise<void>;
}

const defaultOnboardingState: OnboardingState = {
  currentStep: 1,
  privacyAccepted: false,
  termsAccepted: false,
  verificationAcknowledged: false,
  fullName: '',
  age: 25,
  gender: 'Male',
  city: '',
  education: '',
  occupation: '',
  phoneNumber: '',
  fathersName: '',
  gothra: '',
  subCommunity: '',
  nativePlace: '',
  diet: 'Pure Vegetarian',
  fitness: '',
  marriageIntent: 'Seeking a companion for life within 6-12 months.',
  about: '',
  height: '',
  income: '',
  interests: [],
  photos: [],
  imageUrl: '',
  idFrontSelected: false,
  idBackSelected: false,
  selfieTaken: false,
};

export let useAppStore: any = null;
export let storeStartupError: any = null;

try {
  useAppStore = create<AppState>()(
    persist(
      (set, get) => {
        let profileSubscription: any = null;
        let conversationsSubscription: any = null;
        let presenceChannel: any = null;
        let authChangePromise: Promise<void> | null = null;
        let appConfigSubscription: any = null;

        return {
          currentUser: null,
          supabaseUser: null,
          isAuthenticated: false,
          authLoading: true,
          activeView: 'splash',
          likedProfiles: [],
          dislikedProfiles: [],
          profiles: [],
          lastSwipeAction: null,
          conversations: [],
          activeChatProfile: null,
          matchModalUser: null,
          globalAlert: null,
          notifications: [],
          isUpgraded: false,
          theme: 'light',
          discoverCurrentIndex: 0,
          setDiscoverCurrentIndex: (updater: number | ((prev: number) => number)) => set((state) => ({ 
            discoverCurrentIndex: typeof updater === 'function' ? updater(state.discoverCurrentIndex) : updater 
          })),
          checkoutItem: null,
          setCheckoutItem: (item) => set({ checkoutItem: item }),
          isLoadingProfiles: false,
          isLoadingChats: false,
          appConfig: {},
          onboardingState: { ...defaultOnboardingState },
          discoverFilters: {
            ageMin: 18,
            ageMax: 40,
            city: 'All',
            diet: 'All',
            subCommunity: 'All',
            genderPreference: 'All',
          },
          activeMessages: [],

          fetchAppConfig: async () => {
            try {
              const { data, error } = await supabase.from('app_config').select('*').in('config_key', ['system_alert', 'force_update', 'dynamic_discounts']);
              if (error) throw error;
              if (data) {
                const config: any = {};
                data.forEach(row => {
                  if (row.config_key === 'system_alert') config.system_alert = row.config_value;
                  if (row.config_key === 'force_update') config.force_update = row.config_value;
                  if (row.config_key === 'dynamic_discounts') config.dynamic_discounts = row.config_value;
                });
                set({ appConfig: config });
              }
            } catch (err) {
              console.error('Error fetching app config:', err);
            }
          },

          completeTutorial: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              const { error } = await supabase.from('users').update({ has_seen_tutorial: true }).eq('id', sUser.id);
              if (error) console.error('Error updating tutorial status', error);
              const current = get().currentUser;
              if (current) {
                set({ currentUser: { ...current, hasSeenTutorial: true } as any });
              }
            } catch (err) {
              console.error('Error completing tutorial:', err);
            }
          },

          fetchMessages: async (chatId: string) => {
            const sUser = get().supabaseUser;
            if (!sUser || !chatId) return;
            try {
              const { data, error } = await supabase
                .from('messages')
                .select('*')
                .eq('chat_id', chatId)
                .order('created_at', { ascending: true });

              if (error) throw error;

              if (data) {
                const mapped = data.map((m: any) => ({
                  id: m.id,
                  profilesId: m.sender_id || '',
                  sender: (m.message_type === 'system' ? 'system' : (m.sender_id === sUser.id ? 'user' : 'match')) as 'system' | 'user' | 'match',
                  text: m.message_content,
                  timestamp: new Date(m.created_at),
                  isRead: m.is_read || false,
                  isEdited: m.is_edited || false,
                  isDeleted: m.is_deleted || false,
                  imageUrl: m.message_type === 'image' ? m.message_content : undefined
                }));
                set({ activeMessages: mapped });
              }
            } catch (err) {
              console.error('Error fetching messages:', err);
            }
          },
          sendMessage: async (chatId, text, type = 'text') => {
            const sUser = get().supabaseUser;
            if (!sUser || !chatId) return;
            try {
              const { error } = await supabase.from('messages').insert({
                chat_id: chatId,
                sender_id: sUser.id,
                message_content: text,
                message_type: type
              });
              if (error) throw error;

              // Trigger a notification for the recipient so they know they received a message
              const currentChat = get().conversations.find(c => c.chatId === chatId);
              if (currentChat) {
                await supabase.from('notifications').insert({
                  user_id: currentChat.id,
                  sender_id: sUser.id,
                  type: 'message',
                  title: 'New Message',
                  message: type === 'image' ? 'Sent you an image' : text
                });
              }

              // Realtime will handle updating the UI
            } catch (err: any) {
              console.error('Error sending message:', err);
              get().triggerToast(err.message || 'Failed to send message.');
            }
          },
          editMessage: async (messageId: string, newText: string) => {
            try {
              // Optimistic update
              set((state) => ({
                activeMessages: state.activeMessages?.map(m => 
                  m.id === messageId ? { ...m, text: newText, isEdited: true } : m
                )
              }));
              
              const { error } = await supabase
                .from('messages')
                .update({ message_content: newText, is_edited: true })
                .eq('id', messageId);
                
              if (error) throw error;
            } catch (err: any) {
              console.error('Error editing message:', err);
              get().triggerToast('Failed to edit message.');
            }
          },
          deleteMessage: async (messageId: string) => {
            try {
              // Optimistic update
              set((state) => ({
                activeMessages: state.activeMessages?.map(m => 
                  m.id === messageId ? { ...m, text: '🚫 This message was deleted', isDeleted: true, imageUrl: undefined } : m
                )
              }));
              
              const { error } = await supabase
                .from('messages')
                .update({ message_content: '🚫 This message was deleted', is_deleted: true, message_type: 'deleted' })
                .eq('id', messageId);
                
              if (error) throw error;
            } catch (err: any) {
              console.error('Error deleting message:', err);
              get().triggerToast('Failed to delete message.');
            }
          },
          subscriptionPlans: [],
          starPackages: [],
          fetchDynamicStoreConfig: async () => {
            try {
              const { data: plans } = await supabase.from('subscription_plans').select('*').order('sort_order', { ascending: true });
              const { data: stars } = await supabase.from('star_packages').select('*').order('sort_order', { ascending: true });
              const { data: config } = await supabase.from('app_config').select('*');
              
              const configMap: Record<string, any> = {};
              if (config) {
                config.forEach((c: any) => { configMap[c.config_key] = c.config_value; });
              }

              set({
                subscriptionPlans: plans || [],
                starPackages: stars || [],
                appConfig: configMap
              });
            } catch (err) {
              console.error('Failed to fetch dynamic store config:', err);
            }
          },
          generateBio: async (prompt) => { return ""; },
          rewindSwipe: async () => {
            const sUser = get().supabaseUser;
            const { lastSwipeAction } = get();

            if (!sUser || !lastSwipeAction || lastSwipeAction.action !== 'dislike') {
              get().triggerToast('Nothing to rewind.');
              return null;
            }

            try {
              // Delete the swipe from DB
              const { error } = await supabase
                .from('swipes')
                .delete()
                .eq('swiper_user_id', sUser.id)
                .eq('swiped_user_id', lastSwipeAction.profile.id)
                .eq('action', 'dislike');

              if (error) {
                console.error('Failed to rewind swipe in DB', error);
                // We will continue optimistically anyway to unblock the user
              }

              // Remove from local dislikedProfiles array
              set((state) => ({
                dislikedProfiles: state.dislikedProfiles.filter(id => id !== lastSwipeAction.profile.id),
                lastSwipeAction: null // Clear the action so they can't rewind it twice
              }));

              // Return the entire cached profile so the UI can inject it immediately
              return lastSwipeAction.profile;
            } catch (err) {
              console.error('Error rewinding swipe:', err);
              get().triggerToast('Failed to rewind.');
              return null;
            }
          },
          activateBoost: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              const { error } = await supabase.rpc('activate_boost');
              if (error) {
                if (error.message.includes('Boost is a Premium feature')) {
                  get().triggerToast('Boost is a Premium feature.');
                  get().setActiveView('premium');
                  return;
                }
                throw error;
              }
              get().triggerToast('Boost activated successfully!');
              // Re-fetch user profile to sync boost_expires_at
              get().handleAuthChange(sUser);
            } catch (err: any) {
              console.error('Error activating boost:', err);
              get().triggerToast(err.message || 'Failed to activate boost.');
            }
          },

          fetchNotifications: async () => {
            const user = get().currentUser;
            if (!user) return;
            try {
              const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(50);
              if (!error && data) {
                set({ notifications: data });
              }
            } catch (error) {
              console.error('Error fetching notifications:', error);
            }
          },
          markNotificationAsRead: async (id: string) => {
            try {
              await supabase.from('notifications').update({ is_read: true }).eq('id', id);
              set((state) => ({
                notifications: (state.notifications || []).map((n: any) =>
                  n.id === id ? { ...n, is_read: true } : n
                ),
              }));
            } catch (error) {
              console.error('Error marking notification read:', error);
            }
          },

          initializeAuthListener: () => {
            get().fetchAppConfig();
            supabase.auth.getSession().then(({ data: { session }, error }) => {
              if (error) {
                console.warn('Supabase getSession warning:', error.message);
              }
              const user = session?.user ?? null;
              get().handleAuthChange(user).catch(console.warn);
            }).catch((err) => {
              console.warn('Unhandled getSession error:', err);
            });

            supabase.auth.onAuthStateChange((event, session) => {
              const user = session?.user ?? null;
              get().handleAuthChange(user).catch(console.warn);
            });

            // Listen for live system setting changes (Banners, Force Updates, etc.)
            if (appConfigSubscription) {
              supabase.removeChannel(appConfigSubscription);
              appConfigSubscription = null;
            }
            appConfigSubscription = supabase.channel(`public:app_config_${Date.now()}`)
              .on('postgres_changes', { event: '*', schema: 'public', table: 'app_config' }, () => {
                get().fetchAppConfig();
              })
              .subscribe();
          },

          handleAuthChange: async (sUser: SupabaseUser | null) => {
            // Use a promise to serialize concurrent calls
            if (authChangePromise) {
              await authChangePromise;
            }

            const doAuthChange = async () => {
              set({ supabaseUser: sUser, isAuthenticated: !!sUser });

              if (profileSubscription) {
                supabase.removeChannel(profileSubscription);
                profileSubscription = null;
              }

              if (sUser) {
                // Fetch user profile from public.users table
                const { data: profile, error } = await supabase
                  .from('users')
                  .select('*')
                  .eq('id', sUser.id)
                  .single();

                if (profile) {
                  // Resolve display name: prefer full_name from onboarding, never show email prefix
                  const emailPrefix = sUser.email?.split('@')[0] || '';
                  const rawName = profile.full_name || '';
                  const displayName = (rawName && rawName !== emailPrefix) ? rawName : (rawName || 'User');

                  const formattedProfile = {
                    id: profile.id,
                    name: displayName,
                    email: profile.email,
                    gender: profile.gender,
                    city: profile.city,
                    imageUrl: profile.profile_image,
                    verificationStatus: profile.verification_status,
                    isVerified: profile.verification_status === 'approved',
                    isBanned: profile.is_blocked,
                    photos: profile.additional_images || [],
                    age: profile.age,
                    height: profile.height,
                    education: profile.education,
                    occupation: profile.occupation,
                    income: profile.income,
                    gothra: profile.gothra,
                    nativePlace: profile.native_place,
                    subCommunity: profile.community,
                    about: profile.bio,
                    marriageIntent: profile.relationship_intention,
                    diet: profile.lifestyle_preferences,
                    fitness: profile.fitness_routine,
                    familyFather: profile.father_name,
                    hideFamilyBackground: profile.hide_family_background,
                    profileCompleted: profile.profile_completed,
                    interests: profile.interests || [],
                    starBalance: profile.star_balance || 0,
                    premiumPlanType: profile.premium_plan_type || 'free',
                    likesToday: profile.likes_today || 0,
                    lastLikeDate: profile.last_like_date,
                    starsUsedMonth: profile.stars_used_month || 0,
                    lastStarDate: profile.last_star_reset_date,
                    boostsRemaining: profile.boosts_remaining || 0,
                    boostStartedAt: profile.boost_started_at,
                    boostExpiresAt: profile.boost_expires_at,
                    hasSeenTutorial: profile.has_seen_tutorial || false,
                  } as any;

                  set({ currentUser: formattedProfile });

                  if (formattedProfile.isBanned) {
                    set({ activeView: 'splash', currentUser: null });
                    get().triggerToast('This account has been permanently suspended.');
                    supabase.auth.signOut();
                    return;
                  }

                  if (formattedProfile.gender) {
                    const opposite = formattedProfile.gender === 'Male' ? 'Female' : formattedProfile.gender === 'Female' ? 'Male' : 'All';
                    set((s) => ({
                      discoverFilters: { ...s.discoverFilters, genderPreference: opposite }
                    }));
                  }

                  // Check if consent has already been accepted
                  const { data: consent } = await supabase
                    .from('user_consents')
                    .select('*')
                    .eq('user_id', sUser.id)
                    .eq('privacy_policy_version', 'v1.0.0')
                    .eq('terms_version', 'v1.0.0')
                    .maybeSingle();

                  // Prepopulate onboarding state with DB profile data if available
                  const onboardingState = {
                    ...get().onboardingState,
                    privacyAccepted: !!consent,
                    termsAccepted: !!consent,
                    verificationAcknowledged: !!consent,
                    fullName: formattedProfile.name !== 'User' ? formattedProfile.name : '',
                    age: formattedProfile.age || 25,
                    gender: formattedProfile.gender || 'Male',
                    about: formattedProfile.about || '',
                    interests: formattedProfile.interests || [],
                    city: formattedProfile.city || '',
                    education: formattedProfile.education || '',
                    occupation: formattedProfile.occupation || '',
                    fathersName: formattedProfile.familyFather || '',
                    gothra: formattedProfile.gothra || '',
                    subCommunity: formattedProfile.subCommunity || '',
                    nativePlace: formattedProfile.nativePlace || '',
                    diet: formattedProfile.diet || 'Pure Vegetarian',
                    marriageIntent: formattedProfile.marriageIntent || 'Seeking a companion for life within 6-12 months.',
                    height: formattedProfile.height || '',
                    income: formattedProfile.income || '',
                    imageUrl: formattedProfile.imageUrl || '',
                    photos: formattedProfile.photos || [],
                    currentStep: 1,
                  };

                  if (formattedProfile.verificationStatus === 'rejected') {
                    onboardingState.currentStep = 5;
                  } else if (consent) {
                    if (!onboardingState.city) onboardingState.currentStep = 2;
                    else if (!onboardingState.fathersName) onboardingState.currentStep = 3;
                    else if (onboardingState.photos.length === 0) onboardingState.currentStep = 4;
                    else onboardingState.currentStep = 5;
                  }

                  set({ onboardingState });

                  if (formattedProfile.verificationStatus === 'approved' || formattedProfile.verificationStatus === 'pending') {
                    if (['splash', 'onboarding', 'verificationPending'].includes(get().activeView)) {
                      set({ activeView: 'discover' });
                    }
                  } else if (formattedProfile.verificationStatus === 'rejected') {
                    set({ activeView: 'verificationPending' });
                  } else if (formattedProfile.verificationStatus === 'incomplete' || !formattedProfile.profileCompleted) {
                    set({ activeView: 'onboarding' });
                  }
                } else {
                  // If the profile doesn't exist yet (just signed up)
                  const { data: newProfile } = await supabase.from('users').insert({
                    id: sUser.id,
                    email: sUser.email,
                    full_name: sUser.email?.split('@')[0] || 'User',
                    verification_status: 'incomplete',
                    profile_completed: false
                  }).select().single();

                  set({
                    currentUser: { id: sUser.id, verificationStatus: 'incomplete' } as any,
                    activeView: 'onboarding',
                    onboardingState: {
                      ...defaultOnboardingState,
                      currentStep: 1
                    }
                  });
                }

                // Fetch swipes
                const { data: swipes } = await supabase
                  .from('swipes')
                  .select('*')
                  .eq('swiper_user_id', sUser.id);

                if (swipes) {
                  const likes = swipes.filter(s => s.action === 'like' || s.action === 'super_like').map(s => s.swiped_user_id);
                  const dislikes = swipes.filter(s => s.action === 'dislike').map(s => s.swiped_user_id);
                  set({ likedProfiles: likes, dislikedProfiles: dislikes });
                }

                get().fetchConversations();
                get().fetchNotifications();
                get().fetchDynamicStoreConfig();
                set({ authLoading: false });

                // Set up real-time listener for this user
                profileSubscription = supabase.channel(`public:users:id=eq.${sUser.id}-${Date.now()}`)
                  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'users', filter: `id=eq.${sUser.id}` }, (payload) => {
                    const p = payload.new;
                    const current = get().currentUser;
                    if (current) {
                      set({
                        currentUser: {
                          ...current,
                          likesToday: p.likes_today,
                          starBalance: p.star_balance,
                          starsUsedMonth: p.stars_used_month,
                          premiumPlanType: p.premium_plan_type,
                          verificationStatus: p.verification_status,
                          isBanned: p.is_blocked
                        } as any
                      });
                    }
                  }).subscribe();

                // Realtime Presence tracking
                if (!presenceChannel) {
                  // Clean up any lingering channel from hot reloads
                  const existingChannels = supabase.getChannels();
                  existingChannels.forEach(c => {
                    if (c.topic === 'realtime:online-users') {
                      supabase.removeChannel(c);
                    }
                  });

                  presenceChannel = supabase.channel('online-users', {
                    config: {
                      presence: { key: sUser.id },
                    },
                  });

                  presenceChannel
                    .on('presence', { event: 'sync' }, () => {
                      const state = presenceChannel.presenceState();
                      const onlineIds = Object.keys(state);

                      set((s) => {
                        const newConversations = s.conversations.map(c => ({
                          ...c,
                          isOnline: onlineIds.includes(c.id)
                        }));
                        const newActiveChat = s.activeChatProfile ? {
                          ...s.activeChatProfile,
                          isOnline: onlineIds.includes(s.activeChatProfile.id)
                        } : null;

                        return {
                          conversations: newConversations,
                          activeChatProfile: newActiveChat
                        };
                      });
                    })
                    .subscribe(async (status: string) => {
                      if (status === 'SUBSCRIBED') {
                        try {
                          await presenceChannel.track({ online_at: new Date().toISOString() });
                        } catch (e) {
                          console.error('Failed to track presence', e);
                        }
                      }
                    });
                }

              } else {
                if (presenceChannel) {
                  supabase.removeChannel(presenceChannel);
                  presenceChannel = null;
                }
                set({
                  currentUser: null,
                  likedProfiles: [],
                  dislikedProfiles: [],
                  profiles: [],
                  lastSwipeAction: null,
                  conversations: [],
                  activeChatProfile: null,
                  matchModalUser: null,
                  authLoading: false,
                });
              }
            };

            authChangePromise = doAuthChange().finally(() => {
              authChangePromise = null;
            });

            await authChangePromise;
          },

          setAuthLoading: (loading) => set({ authLoading: loading }),

          setActiveView: (view) => {
            const current = get().currentUser;
            const sUser = get().supabaseUser;

            if (!sUser && !['splash', 'onboarding', 'termsOfService', 'privacyPolicy'].includes(view)) {
              set({ activeView: 'splash' });
              return;
            }

            if (sUser && current) {
              if ((current.verificationStatus === 'incomplete' || !(current as any).profileCompleted) && ['discover', 'profileDetail', 'premium', 'chat'].includes(view)) {
                set({ activeView: 'onboarding' });
                get().triggerToast('Complete your profile setup first.');
                return;
              }
            }

            if (view !== 'chat') {
              set({ activeView: view, activeChatProfile: null });
            } else {
              set({ activeView: view });
            }
          },

          setOnboardingState: (updates) =>
            set((state) => ({
              onboardingState: { ...state.onboardingState, ...updates },
            })),

          setDiscoverFilters: (updates) =>
            set((state) => ({
              discoverFilters: { ...state.discoverFilters, ...updates },
            })),

          triggerToast: (msg) => {
            set({ globalAlert: msg });
            setTimeout(() => {
              set({ globalAlert: null });
            }, 3500);
          },

          setMatchModalUser: (user) => set({ matchModalUser: user }),

          clearSwipes: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              await supabase.from('swipes').delete().eq('swiper_user_id', sUser.id);
              set({ likedProfiles: [], dislikedProfiles: [] });
              get().fetchDiscoverProfiles();
              get().triggerToast('Swipes cleared for testing! Feed reset.');
            } catch (err) {
              console.error('Error clearing swipes:', err);
            }
          },



          registerPushToken: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              const { status } = await supabase.rpc('update_user_push_token', {
                token_val: 'mock_token_for_now' // Implement actual token logic if needed
              });
            } catch (err) {
              console.log('Push token update skipped or failed');
            }
          },

          logout: async () => {
            set({ authLoading: true });
            if (profileSubscription) {
              supabase.removeChannel(profileSubscription);
              profileSubscription = null;
            }
            if (conversationsSubscription) {
              supabase.removeChannel(conversationsSubscription);
              conversationsSubscription = null;
            }
            await supabase.auth.signOut();
            set({
              activeView: 'splash',
              currentUser: null,
              supabaseUser: null,
              isAuthenticated: false,
              authLoading: false,
              onboardingState: { ...defaultOnboardingState },
            });
          },

          fetchDiscoverProfiles: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;

            set({ isLoadingProfiles: true });

            try {
              const filters = get().discoverFilters;
              const current = get().currentUser;
              if (!current) {
                set({ isLoadingProfiles: false });
                return;
              }

              // Enforce strict opposite-gender filtering — never pass 'All' to the RPC
              const currentGender = current.gender;
              const oppositeGender = currentGender === 'Male' ? 'Female' : currentGender === 'Female' ? 'Male' : 'Female';
              // Always use the computed opposite gender; genderPreference filter is removed from UI
              const searchGender = oppositeGender;

              const { data: feedProfiles, error } = await supabase.rpc('get_matchmaking_feed', {
                current_user_id: sUser.id,
                filter_city: filters.city || 'All',
                filter_diet: filters.diet || 'All',
                filter_community: filters.subCommunity || 'All',
                filter_gender: searchGender,
                filter_age_min: filters.ageMin || 18,
                filter_age_max: filters.ageMax || 80,
                limit_val: 50,
                offset_val: 0
              });

              if (error) throw error;

              const fetched: UserProfile[] = (feedProfiles || []).map((u: any) => ({
                id: u.id,
                name: u.full_name,
                gender: u.gender,
                city: u.city,
                imageUrl: u.profile_image,
                verificationStatus: u.verification_status,
                photos: u.additional_images || [],
                age: u.age,
                height: u.height,
                education: u.education,
                occupation: u.occupation,
                gothra: u.gothra,
                nativePlace: u.native_place,
                subCommunity: u.community,
                about: u.bio,
                marriageIntent: u.relationship_intention,
                diet: u.lifestyle_preferences,
                profileCompleted: u.profile_completed,
                compatibilityPct: u.compatibility_score || 0,
                fitness: u.fitness_routine,
                familyFather: u.father_name,
                hideFamilyBackground: u.hide_family_background,
                interests: u.interests || [],
                hasSuperLikedMe: u.has_super_liked_me || false,
                isBoosted: u.is_boosted || false
              } as unknown as UserProfile));

              // Local safety filter to ensure no swiped profiles appear
              const { likedProfiles, dislikedProfiles } = get();
              const filtered = fetched.filter((p: UserProfile) => !likedProfiles.includes(p.id) && !dislikedProfiles.includes(p.id));

              // Jumble the stack like Tinder/Hinge (batch randomization)
              // Keep priority/super likes at the front, shuffle the rest to prevent predictable sequential feeds
              const superLikes = filtered.filter(p => p.hasSuperLikedMe);
              const standardProfiles = filtered.filter(p => !p.hasSuperLikedMe);

              // Fisher-Yates shuffle for standard profiles
              for (let i = standardProfiles.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [standardProfiles[i], standardProfiles[j]] = [standardProfiles[j], standardProfiles[i]];
              }

              const jumbledProfiles = [...superLikes, ...standardProfiles];

              set({ profiles: jumbledProfiles, isLoadingProfiles: false, discoverCurrentIndex: 0 });
            } catch (err) {
              console.error('Error fetching discover profiles via RPC:', err);
              set({ isLoadingProfiles: false });
            }
          },



          likeProfile: async (profile, isSuperLike = false) => {
            const sUser = get().supabaseUser;
            const current = get().currentUser;
            if (!sUser || !current) return;

            const profileId = profile.id;

            try {
              if (isSuperLike) trackProfileStarred(profileId);
              else trackProfileLiked(profileId);

              // TRUE OPTIMISTIC UPDATE: Update local state immediately before DB call
              set((state) => ({
                likedProfiles: [...state.likedProfiles, profileId],
                lastSwipeAction: null // Clear rewind state on like
              }));

              const { data, error } = await supabase.rpc('process_swipe', {
                target_user_id: profileId,
                swipe_action: isSuperLike ? 'super_like' : 'like'
              });

              if (error) {
                // Rollback on limit
                if (error.message?.toLowerCase().includes('limit')) {
                  get().triggerToast('Daily like limit reached! Upgrade to Premium.');
                  useAppStore.setState({ activeView: 'premium' });
                  get().rewindSwipe();
                } else {
                  get().triggerToast(error.message || 'Failed to swipe.');
                }
                return;
              }

              // Check for mutual match returned from RPC
              if (data && data.mutual_match) {
                trackMatchCreated(profileId);
                get().setMatchModalUser(profile);
              }
            } catch (err: any) {
              console.error('Error swiping like:', err);
              get().triggerToast(err.message || 'An error occurred while swiping.');
            }
          },

          dislikeProfile: async (profile) => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              console.log('Attempting dislike on profile.id:', profile.id, 'sUser.id:', sUser.id);
              
              // TRUE OPTIMISTIC UPDATE: Update local state immediately before DB call
              set((state) => ({
                dislikedProfiles: [...state.dislikedProfiles, profile.id],
                lastSwipeAction: { profile, action: 'dislike', timestamp: Date.now() }
              }));

              const { error } = await supabase.rpc('process_swipe', {
                target_user_id: profile.id,
                swipe_action: 'dislike'
              });

              if (error) {
                console.warn('Backend swipe rejection:', error.message);
                // If the backend rejects it (e.g. "Cannot swipe on yourself"), we still advance the UI
                // so the user doesn't get stuck.
              }
            } catch (err) {
              console.error('Error swiping dislike:', err);
            }
          },

          superLikeProfile: async (profile) => {
            get().triggerToast(`Priority notification sent to ${profile.name}!`);
            await get().likeProfile(profile, true);
          },

          fetchConversations: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;

            if (conversationsSubscription) {
              supabase.removeChannel(conversationsSubscription);
            }

            set({ isLoadingChats: true });

            const fetchChats = async () => {
              const { data: matches } = await supabase
                .from('matches')
                .select('*, user_one:user_one_id(*), user_two:user_two_id(*), chats(*)')
                .or(`user_one_id.eq.${sUser.id},user_two_id.eq.${sUser.id}`);

              // Fetch block relationships for the user
              const { data: blocks } = await supabase
                .from('blocked_users')
                .select('*')
                .or(`blocker_user_id.eq.${sUser.id},blocked_user_id.eq.${sUser.id}`);

              // Fetch unread messages count map for this user
              const { data: unreadData } = await supabase
                .from('messages')
                .select('chat_id')
                .neq('sender_id', sUser.id)
                .eq('is_read', false);

              const unreadCountsMap: Record<string, number> = {};
              if (unreadData) {
                unreadData.forEach(msg => {
                  unreadCountsMap[msg.chat_id] = (unreadCountsMap[msg.chat_id] || 0) + 1;
                });
              }

              if (matches && matches.length > 0) {
                const fetchedProfiles: UserProfile[] = [];

                matches.forEach(m => {
                  const otherUser = m.user_one_id === sUser.id ? m.user_two : m.user_one;
                  const chatInfo = (m.chats as any)?.[0] || m.chats || {};
                  const chatId = chatInfo.id;

                  // Calculate a synthetic compatibility score if they matched, since we don't have the feed RPC calculation here.
                  // A match implies a high score, so we can calculate it or default to a high value.
                  const ageDiff = Math.abs((otherUser.age || 25) - (sUser.user_metadata?.age || 25));
                  let simScore = 60; // Base match score
                  if (otherUser.city === sUser.user_metadata?.city) simScore += 20;
                  if (otherUser.community === sUser.user_metadata?.community) simScore += 15;
                  if (ageDiff <= 3) simScore += 10;
                  simScore = Math.min(simScore, 99);

                  if (m.deleted_by && m.deleted_by.includes(sUser.id)) {
                    return; // Skip this match, the current user has deleted it
                  }

                  const isBlockedByMe = blocks?.some(b => b.blocker_user_id === sUser.id && b.blocked_user_id === otherUser.id) || false;
                  const hasBlockedMe = blocks?.some(b => b.blocked_user_id === sUser.id && b.blocker_user_id === otherUser.id) || false;

                  fetchedProfiles.push({
                    id: otherUser.id,
                    name: otherUser.full_name,
                    gender: otherUser.gender,
                    city: otherUser.city,
                    imageUrl: otherUser.profile_image,
                    verificationStatus: otherUser.verification_status,
                    photos: otherUser.additional_images || [],
                    age: otherUser.age,
                    height: otherUser.height,
                    education: otherUser.education,
                    occupation: otherUser.occupation,
                    gothra: otherUser.gothra,
                    nativePlace: otherUser.native_place,
                    subCommunity: otherUser.community,
                    about: otherUser.bio,
                    marriageIntent: otherUser.relationship_intention,
                    diet: otherUser.lifestyle_preferences,
                    profileCompleted: otherUser.profile_completed,
                    compatibilityPct: simScore, // Synthetic score for chat view
                    fitness: otherUser.fitness_routine,
                    familyFather: otherUser.father_name,
                    hideFamilyBackground: otherUser.hide_family_background,
                    interests: otherUser.interests || [],
                    // Chat specific fields
                    chatId: chatId,
                    lastMessage: chatInfo.last_message || 'Tap to start conversation',
                    lastMessageAt: chatInfo.last_message_at ? new Date(chatInfo.last_message_at) : null,
                    unreadCount: chatId ? (unreadCountsMap[chatId] || 0) : 0,
                    isBlockedByMe,
                    hasBlockedMe
                  } as any);
                });

                // Deduplicate based on profile ID (in case of duplicate match records)
                const uniqueProfilesMap = new Map();
                fetchedProfiles.forEach(p => {
                  if (!uniqueProfilesMap.has(p.id)) {
                    uniqueProfilesMap.set(p.id, p);
                  } else {
                    const existing = uniqueProfilesMap.get(p.id);
                    if (p.lastMessageAt && (!existing.lastMessageAt || p.lastMessageAt > existing.lastMessageAt)) {
                      uniqueProfilesMap.set(p.id, p);
                    }
                  }
                });
                const deduplicatedProfiles = Array.from(uniqueProfilesMap.values());

                // Sort by last message time
                deduplicatedProfiles.sort((a: any, b: any) => {
                  const timeA = a.lastMessageAt ? a.lastMessageAt.getTime() : 0;
                  const timeB = b.lastMessageAt ? b.lastMessageAt.getTime() : 0;
                  return timeB - timeA;
                });

                // Apply presence state
                const currentPresenceState = presenceChannel ? presenceChannel.presenceState() : {};
                const onlineIds = Object.keys(currentPresenceState);

                const finalProfiles = deduplicatedProfiles.map(p => ({
                  ...p,
                  isOnline: onlineIds.includes(p.id)
                }));

                set({ conversations: finalProfiles, isLoadingChats: false });

                // Keep activeChatProfile in sync with latest data (e.g. lastMessage updates)
                const currentActiveChat = get().activeChatProfile;
                if (currentActiveChat) {
                  const updatedActive = finalProfiles.find(p => p.id === currentActiveChat.id);
                  if (updatedActive) {
                    set({ activeChatProfile: updatedActive });
                  }
                }

              } else {
                set({ conversations: [], isLoadingChats: false });
              }
            };

            await fetchChats();

            conversationsSubscription = supabase.channel(`public:matches-and-chats-${Date.now()}`)
              .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
                fetchChats();
              })
              .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, () => {
                fetchChats();
              })
              .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload: any) => {
                fetchChats();

                // Realtime updates for active messages
                const state = get();
                if (state.activeChatProfile) {
                  const currentChat = state.conversations.find(c => c.id === state.activeChatProfile?.id);
                  if (currentChat && payload.new && payload.new.chat_id === currentChat.chatId) {
                    state.fetchMessages(currentChat.chatId);
                  }
                }
              })
              .subscribe();
          },

          markMessagesAsRead: async (chatId) => {
            const sUser = get().supabaseUser;
            if (!sUser || !chatId) return;
            try {
              await supabase
                .from('messages')
                .update({ is_read: true })
                .eq('chat_id', chatId)
                .neq('sender_id', sUser.id)
                .eq('is_read', false);
              get().fetchConversations();
            } catch (err) {
              console.error('Error marking messages as read:', err);
            }
          },

          toggleTheme: () => {
            const currentTheme = get().theme;
            const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
            set({ theme: nextTheme });
          },

          setTheme: (theme) => set({ theme }),

          setActiveChatProfile: (profile) => set({ activeChatProfile: profile }),

          deleteConversation: async (profileId) => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              const matches = await supabase
                .from('matches')
                .select('id')
                .or(`user_one_id.eq.${sUser.id},user_two_id.eq.${sUser.id}`);

              // Find the match ID for this profile
              const matchData = await supabase
                .from('matches')
                .select('id')
                .or(`and(user_one_id.eq.${sUser.id},user_two_id.eq.${profileId}),and(user_one_id.eq.${profileId},user_two_id.eq.${sUser.id})`)
                .maybeSingle();

              if (matchData?.data?.id) {
                await supabase.rpc('delete_chat', { chat_match_id: matchData.data.id });
                get().triggerToast('Chat deleted successfully.');
                set({ activeChatProfile: null });
                get().fetchConversations();
              }
            } catch (err) {
              console.error('Error deleting conversation:', err);
            }
          },

          blockUser: async (profileId) => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            
            // OPTIMISTIC UPDATE for instant UI
            const currentProfile = get().activeChatProfile;
            if (currentProfile && currentProfile.id === profileId) {
              set({ activeChatProfile: { ...currentProfile, isBlockedByMe: true } });
            }

            try {
              const { error } = await supabase.from('blocked_users').insert({
                blocker_user_id: sUser.id,
                blocked_user_id: profileId
              });
              if (error) {
                if (error.code !== '23505') throw error;
              }
              get().triggerToast('User has been blocked.');
              get().fetchConversations();
            } catch (err) {
              console.error('Error blocking user:', err);
              // REVERT OPTIMISTIC UPDATE
              if (currentProfile && currentProfile.id === profileId) {
                set({ activeChatProfile: { ...currentProfile, isBlockedByMe: false } });
              }
            }
          },

          unblockUser: async (profileId) => {
            const sUser = get().supabaseUser;
            if (!sUser) return;

            // OPTIMISTIC UPDATE for instant UI
            const currentProfile = get().activeChatProfile;
            if (currentProfile && currentProfile.id === profileId) {
              set({ activeChatProfile: { ...currentProfile, isBlockedByMe: false } });
            }

            try {
              const { error } = await supabase
                .from('blocked_users')
                .delete()
                .eq('blocker_user_id', sUser.id)
                .eq('blocked_user_id', profileId);
              
              if (error) throw error;
              
              get().triggerToast('User has been unblocked.');
              get().fetchConversations();
            } catch (err) {
              console.error('Error unblocking user:', err);
              // REVERT OPTIMISTIC UPDATE
              if (currentProfile && currentProfile.id === profileId) {
                set({ activeChatProfile: { ...currentProfile, isBlockedByMe: true } });
              }
            }
          },

          approveVerification: async (userId) => {
            try {
              await supabase.from('users').update({ verification_status: 'approved' }).eq('id', userId);
              await supabase.from('verification_documents').update({ status: 'approved' }).eq('user_id', userId);

              trackVerificationApproved(userId);

              get().triggerToast('Profile approved and verified successfully.');
            } catch (err) {
              console.error('Error approving verification:', err);
              get().triggerToast('Failed to approve. Check permissions.');
            }
          },

          rejectVerification: async (userId) => {
            try {
              await supabase.from('users').update({ verification_status: 'rejected' }).eq('id', userId);
              await supabase.from('verification_documents').update({ status: 'rejected' }).eq('user_id', userId);
              get().triggerToast('Verification declined. User notified.');
            } catch (err) {
              console.error('Error rejecting verification:', err);
              get().triggerToast('Failed to reject. Check permissions.');
            }
          },

          banUser: async (userId) => {
            try {
              await supabase.from('users').update({ is_blocked: true }).eq('id', userId);
              get().triggerToast('User banned successfully.');
            } catch (err) {
              console.error('Error banning user:', err);
              get().triggerToast('Failed to ban user.');
            }
          },
          updateProfile: async (updates: Record<string, any>) => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              console.log('[updateProfile] Starting profile update with:', JSON.stringify(updates, null, 2));

              // Map client field names to database column names
              const dbUpdates: Record<string, any> = {};
              if (updates.name !== undefined) dbUpdates.full_name = updates.name;
              if (updates.about !== undefined) dbUpdates.bio = updates.about;
              if (updates.education !== undefined) dbUpdates.education = updates.education;
              if (updates.occupation !== undefined) dbUpdates.occupation = updates.occupation;
              if (updates.height !== undefined) dbUpdates.height = updates.height;
              if (updates.city !== undefined) dbUpdates.city = updates.city;
              if (updates.familyFather !== undefined) dbUpdates.father_name = updates.familyFather;
              if (updates.hideFamilyBackground !== undefined) dbUpdates.hide_family_background = updates.hideFamilyBackground;
              if (updates.nativePlace !== undefined) dbUpdates.native_place = updates.nativePlace;
              if (updates.gothra !== undefined) dbUpdates.gothra = updates.gothra;
              if (updates.subCommunity !== undefined) dbUpdates.community = updates.subCommunity;
              if (updates.interests !== undefined) dbUpdates.interests = updates.interests;
              if (updates.diet !== undefined) dbUpdates.lifestyle_preferences = updates.diet;
              if (updates.marriageIntent !== undefined) dbUpdates.relationship_intention = updates.marriageIntent;
              if (updates.imageUrl !== undefined || updates.profile_image !== undefined) {
                dbUpdates.profile_image = updates.imageUrl || updates.profile_image;
              }
              if (updates.photos !== undefined) {
                dbUpdates.additional_images = updates.photos;
              }
              dbUpdates.updated_at = new Date().toISOString();

              console.log('[updateProfile] Mapped database updates:', JSON.stringify(dbUpdates, null, 2));

              const { data, error } = await supabase.from('users').update(dbUpdates).eq('id', sUser.id).select();
              if (error) {
                console.error('[updateProfile] Database update error:', error);
                throw error;
              }
              console.log('[updateProfile] Database update successful:', data);

              console.log('[updateProfile] Refreshing local Zustand state...');
              await get().handleAuthChange(sUser); // Refresh profile
              console.log('[updateProfile] Local Zustand state refreshed.');
              get().triggerToast('Profile updated successfully.');
            } catch (err: any) {
              console.error('Error updating profile:', err);
              get().triggerToast(err.message || 'Failed to update profile.');
            }
          },

          updateLastActive: async () => {
            const sUser = get().supabaseUser;
            if (!sUser) return;
            try {
              await supabase.from('users').update({ updated_at: new Date().toISOString() }).eq('id', sUser.id);
            } catch (err) {
              console.error('Failed to update lastActive', err);
            }
          }
        };
      },
      {
        name: 'Milan-app-storage',
        storage: createJSONStorage(() => AsyncStorage),
        partialize: (state) => ({
          theme: state.theme,
          discoverCurrentIndex: state.discoverCurrentIndex,
        }),
      }
    )
  );
} catch (error) {
  storeStartupError = { module: 'Zustand Store', error };
  console.error("Zustand Store Initialization Failed:", error);
  // Fallback dummy store to prevent import crash
  useAppStore = create<AppState>()(() => ({} as unknown as AppState));
}
