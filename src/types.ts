export interface UserProfile {
  id: string;
  name: string;
  age: number;
  height: string;
  education: string;
  occupation: string;
  income: string;
  city: string;
  gothra: string;
  nativePlace: string;
  subCommunity: string;
  about: string;
  marriageIntent: string;
  diet: string;
  fitness: string;
  familyFather: string;
  hideFamilyBackground?: boolean;
  familyMother: string;
  familySiblings: string;
  familyValues: string;
  valuesMatchPct: number;
  compatibilityPct: number;
  imageUrl: string;
  audioUrl?: string;
  audioDuration?: string;
  isVerified: boolean;
  isMarriageReady: boolean;

  // Extended Profile Fields
  photos?: string[];
  interests?: string[];
  voicePromptUrl?: string;

  // Database & Control Fields
  verificationStatus?: 'incomplete' | 'pending' | 'approved' | 'rejected';
  profileCompleted?: boolean;
  rejectionReasons?: string[];
  rejectionNote?: string;
  role?: 'user' | 'admin';
  isBanned?: boolean;
  hasSeenTutorial?: boolean;
  phoneNumber?: string;
  email?: string;
  gender?: 'Male' | 'Female' | 'Other';
  createdAt?: any;
  likedProfiles?: string[];
  dislikedProfiles?: string[];
  isUpgraded?: boolean;
  hasSuperLikedMe?: boolean;
  superLikeMessage?: string;

  // Monetization & Limits
  premiumPlanType?: string;
  is_premium?: boolean;
  premium_expires_at?: string;
  starBalance?: number;
  lastStarDate?: string;
  starsUsedMonth?: number;
  likesToday?: number;
  lastLikeDate?: string;
  rewindsRemaining?: number;
  boostsRemaining?: number;
  boostStartedAt?: string;
  boostExpiresAt?: string;

  // Chat-related optional fields (injected dynamically)
  lastMessage?: string;
  lastMessageAt?: Date | string | null;
  unreadCount?: number;
  isOnline?: boolean;
  chatId?: string;
  isBlockedByMe?: boolean;
  hasBlockedMe?: boolean;

  // AI-Ready Extensible Structure
  aiCompatScore?: number;
  aiConversationOpeners?: string[];
  aiPersonalityInsights?: string;

  // Frontend State Flags
  isSuperMatch?: boolean;
  isBoosted?: boolean;
}

export type SubCommunityOption = 'Maheshwari' | 'Agarwal' | 'Oswal' | 'Khandelwal' | 'Other';

export interface OnboardingState {
  currentStep: number; // 1 to 9
  // Step 1: Registration Consent
  privacyAccepted: boolean;
  termsAccepted: boolean;
  verificationAcknowledged: boolean;
  // Step 2: Basic Identity
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  // Step 3: Location & Education
  city: string;
  education: string;
  occupation: string;
  phoneNumber: string;
  // Step 4: Community Heritage
  fathersName: string;
  gothra: string;
  subCommunity: string;
  nativePlace: string;
  // Step 5: Lifestyle & Values
  diet: string;
  fitness: string;
  marriageIntent: string;
  about: string;
  height: string;
  income: string;
  // Step 6: Interests & Personality
  interests: string[];
  // Step 7: Photo Upload
  photos: (File | string)[];
  imageUrl: string;
  // Step 8: Identity Verification
  idFrontSelected: boolean;
  idFrontFile?: File | null;
  idBackSelected: boolean;
  idBackFile?: File | null;
  selfieTaken: boolean;
  selfieImage?: string;
  // Step 9: Review (no new state needed)
  email?: string;
}

export interface DiscoverFilters {
  ageMin: number;
  ageMax: number;
  city: string;
  diet: string;
  subCommunity: string;
  genderPreference: 'Male' | 'Female' | 'All';
}

// Kept for backward compatibility
export interface FilterState {
  ageMin: number;
  ageMax: number;
  city: string;
  diet: string;
}

export interface SwipeAction {
  profile: UserProfile;
  action: 'like' | 'dislike' | 'super_like';
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  profilesId: string;
  sender: 'user' | 'match' | 'system';
  text: string;
  timestamp: Date;
  imageUrl?: string;
  isRead?: boolean;
  isEdited?: boolean;
  isDeleted?: boolean;
  reactions?: string[];
}

export interface MatchHistory {
  profilesId: string;
  likedAt: Date;
  status: 'pending' | 'matched' | 'declined';
}

export interface AppNotification {
  id: string;
  user_id: string;
  sender_id?: string;
  type: 'super_like' | 'match' | 'super_match' | 'message' | 'system';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  senderProfile?: UserProfile;
}
