import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, OnboardingState, DiscoverFilters } from './types';
import { supabase } from './supabase';
import { User as SupabaseUser } from '@supabase/supabase-js';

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

  // Loading states
  isLoadingProfiles: boolean;
  isLoadingChats: boolean;

  // Actions
  initializeAuthListener: () => void;
  setAuthLoading: (loading: boolean) => void;
  setActiveView: (view: string) => void;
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

  // Internal
  handleAuthChange: (sUser: SupabaseUser | null) => Promise<void>;

  // Profile
  updateProfile: (updates: Record<string, any>) => Promise<void>;

  // Admin Operations
  approveVerification: (userId: string) => Promise<void>;
  rejectVerification: (userId: string) => Promise<void>;
  banUser: (userId: string) => Promise<void>;
  updateLastActive: () => Promise<void>;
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

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      let profileSubscription: any = null;
      let conversationsSubscription: any = null;

      return {
        currentUser: null,
        supabaseUser: null,
        isAuthenticated: false,
        authLoading: true,
        activeView: 'splash',
        likedProfiles: [],
        dislikedProfiles: [],
        profiles: [],
        conversations: [],
        activeChatProfile: null,
        matchModalUser: null,
        globalAlert: null,
        isUpgraded: false,
        theme: 'light',
        isLoadingProfiles: false,
        isLoadingChats: false,
        onboardingState: { ...defaultOnboardingState },
        discoverFilters: {
          ageMin: 18,
          ageMax: 40,
          city: 'All',
          diet: 'All',
          subCommunity: 'All',
          genderPreference: 'All',
        },

        initializeAuthListener: () => {
          supabase.auth.getSession().then(({ data: { session } }) => {
            const user = session?.user ?? null;
            get().handleAuthChange(user);
          });

          supabase.auth.onAuthStateChange((_event, session) => {
            const user = session?.user ?? null;
            get().handleAuthChange(user);
          });
        },

    handleAuthChange: async (sUser: SupabaseUser | null) => {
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
            fitness: profile.fitness,
            profileCompleted: profile.profile_completed,
            familyFather: profile.father_name,
            interests: profile.interests || [],
            starBalance: profile.star_balance || 0,
            premiumPlanType: profile.premium_plan_type || 'free',
            likesToday: profile.likes_today || 0,
            lastLikeDate: profile.last_like_date,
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

          if (consent) {
            set((state) => ({
              onboardingState: {
                ...state.onboardingState,
                privacyAccepted: true,
                termsAccepted: true,
                verificationAcknowledged: true,
                currentStep: 2
              }
            }));
          } else {
            set((state) => ({
              onboardingState: {
                ...state.onboardingState,
                privacyAccepted: false,
                termsAccepted: false,
                verificationAcknowledged: false,
                currentStep: 1
              }
            }));
          }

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
        set({ authLoading: false });

        // Set up real-time listener for this user
        profileSubscription = supabase.channel(`public:users:id=eq.${sUser.id}-${Date.now()}`)
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'users', filter: `id=eq.${sUser.id}` }, (payload) => {
             // Re-run the auth change to sync logic
             get().handleAuthChange(sUser);
          }).subscribe();

      } else {
        set({
          currentUser: null,
          likedProfiles: [],
          dislikedProfiles: [],
          conversations: [],
          activeChatProfile: null,
          matchModalUser: null,
          authLoading: false,
        });
      }
    },

    setAuthLoading: (loading) => set({ authLoading: loading }),

    setActiveView: (view) => {
      const current = get().currentUser;
      const sUser = get().supabaseUser;

      if (!sUser && !['splash', 'onboarding'].includes(view)) {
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

    setCheckoutItem: (item) => set({ checkoutItem: item }),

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
          familyFather: u.father_name,
          interests: u.interests || [],
          hasSuperLikedMe: u.has_super_liked_me || false
        } as unknown as UserProfile));

        set({ profiles: fetched, isLoadingProfiles: false });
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
      const selfUid = sUser.id;

      try {
        await supabase.from('swipes').upsert({
          swiper_user_id: selfUid,
          swiped_user_id: profileId,
          action: isSuperLike ? 'super_like' : 'like'
        });
        
        set((state) => ({ likedProfiles: [...state.likedProfiles, profileId] }));

        // Check for mutual match
        const { data: theirSwipe } = await supabase
          .from('swipes')
          .select('*')
          .eq('swiper_user_id', profileId)
          .eq('swiped_user_id', selfUid)
          .in('action', ['like', 'super_like'])
          .maybeSingle();

        if (theirSwipe) {
          // Mutual Match!
          const { data: match } = await supabase.from('matches').insert({
            user_one_id: selfUid,
            user_two_id: profileId
          }).select().single();

          if (match) {
            const { data: chat } = await supabase.from('chats').insert({
              match_id: match.id,
              last_message: `Namaste! ${current.name.split(' ')[0]} and ${profile.name.split(' ')[0]} are now connected.`
            }).select().single();

            if (chat) {
              await supabase.from('messages').insert({
                chat_id: chat.id,
                sender_id: selfUid, // use self as system for now
                message_content: `Namaste! You both shared mutual interest. Start your conversation!`
              });
            }
            get().setMatchModalUser(profile);
          }
        }
      } catch (err) {
        console.error('Error swiping like:', err);
      }
    },

    dislikeProfile: async (profile) => {
      const sUser = get().supabaseUser;
      if (!sUser) return;
      try {
        await supabase.from('swipes').upsert({
          swiper_user_id: sUser.id,
          swiped_user_id: profile.id,
          action: 'dislike'
        });
        set((state) => ({ dislikedProfiles: [...state.dislikedProfiles, profile.id] }));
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
              familyFather: otherUser.father_name,
              interests: otherUser.interests || [],
              // Chat specific fields
              lastMessage: chatInfo.last_message || 'Tap to start conversation',
              lastMessageAt: chatInfo.last_message_at ? new Date(chatInfo.last_message_at) : null,
              unreadCount: chatId ? (unreadCountsMap[chatId] || 0) : 0,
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
            if (!a.lastMessageAt) return 1;
            if (!b.lastMessageAt) return -1;
            return b.lastMessageAt.getTime() - a.lastMessageAt.getTime();
          });

          set({ conversations: deduplicatedProfiles, isLoadingChats: false });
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
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
          fetchChats();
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

    approveVerification: async (userId) => {
      try {
        await supabase.from('users').update({ verification_status: 'approved' }).eq('id', userId);
        await supabase.from('verification_documents').update({ status: 'approved' }).eq('user_id', userId);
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
        // Map client field names to database column names
        const dbUpdates: Record<string, any> = {};
        if (updates.name !== undefined) dbUpdates.full_name = updates.name;
        if (updates.about !== undefined) dbUpdates.bio = updates.about;
        if (updates.education !== undefined) dbUpdates.education = updates.education;
        if (updates.occupation !== undefined) dbUpdates.occupation = updates.occupation;
        if (updates.height !== undefined) dbUpdates.height = updates.height;
        if (updates.city !== undefined) dbUpdates.city = updates.city;
        if (updates.nativePlace !== undefined) dbUpdates.native_place = updates.nativePlace;
        if (updates.gothra !== undefined) dbUpdates.gothra = updates.gothra;
        if (updates.subCommunity !== undefined) dbUpdates.community = updates.subCommunity;
        if (updates.interests !== undefined) dbUpdates.interests = updates.interests;
        if (updates.diet !== undefined) dbUpdates.lifestyle_preferences = updates.diet;
        if (updates.marriageIntent !== undefined) dbUpdates.relationship_intention = updates.marriageIntent;
        dbUpdates.updated_at = new Date().toISOString();

        const { error } = await supabase.from('users').update(dbUpdates).eq('id', sUser.id);
        if (error) throw error;
        get().handleAuthChange(sUser); // Refresh profile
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
  name: 'hook-app-storage',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: (state) => ({ 
    theme: state.theme,
  }),
}
)
);
