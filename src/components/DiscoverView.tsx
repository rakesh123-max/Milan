import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Animated, 
  PanResponder, 
  Dimensions, 
  Modal, 
  ScrollView,
  StyleSheet,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { UserProfile } from '../types';
import { useAppStore } from '../store';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { useTranslation } from 'react-i18next';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 120;

interface DiscoverViewProps {
  profiles: UserProfile[];
  onSelectProfile: (profile: UserProfile) => void;
  onLike: (profile: UserProfile, isSuperLike?: boolean) => Promise<boolean> | void;
  onDislike: (profile: UserProfile) => void;
  onSuperLike: (profile: UserProfile, message?: string) => Promise<boolean> | void;
  showTutorial?: boolean;
  onCompleteTutorial?: () => void;
}

export default function DiscoverView({
  profiles,
  onSelectProfile,
  onLike,
  onDislike,
  onSuperLike,
  showTutorial,
  onCompleteTutorial,
}: DiscoverViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const isLoadingProfiles = useAppStore((s: any) => s.isLoadingProfiles);
  const discoverFilters = useAppStore((s: any) => s.discoverFilters);
  const setDiscoverFilters = useAppStore((s: any) => s.setDiscoverFilters);
  const currentUser = useAppStore((s: any) => s.currentUser);
  const likedProfiles = useAppStore((s: any) => s.likedProfiles);
  const dislikedProfiles = useAppStore((s: any) => s.dislikedProfiles);
  const fetchDiscoverProfiles = useAppStore((s: any) => s.fetchDiscoverProfiles);
  const triggerToast = useAppStore((s: any) => s.triggerToast);
  const setActiveView = useAppStore((s: any) => s.setActiveView);
  const clearSwipes = useAppStore((s: any) => s.clearSwipes);
  const rewindSwipe = useAppStore((s: any) => s.rewindSwipe);
  const activateBoost = useAppStore((s: any) => s.activateBoost);
  const completeTutorial = useAppStore((s: any) => s.completeTutorial);

  useEffect(() => {
    fetchDiscoverProfiles();
  }, [discoverFilters.ageMin, discoverFilters.ageMax, discoverFilters.city, discoverFilters.diet, discoverFilters.subCommunity]);

  const currentIndex = useAppStore((s: any) => s.discoverCurrentIndex);
  const setCurrentIndex = useAppStore((s: any) => s.setDiscoverCurrentIndex);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showKycLock, setShowKycLock] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [isSuperStarAnimating, setIsSuperStarAnimating] = useState(false);
  const [showSuperLikeMessageModal, setShowSuperLikeMessageModal] = useState(false);
  const [superLikeMessageText, setSuperLikeMessageText] = useState('');
  const [preloadedImages, setPreloadedImages] = useState<Map<string, string[]>>(new Map());
  
  const superStarScale = useRef(new Animated.Value(0)).current;
  const superStarOpacity = useRef(new Animated.Value(0)).current;
  const isSwipingRef = useRef(false);

  const isVerified = currentUser?.verificationStatus === 'approved';
  const activeProfile = profiles[currentIndex] || null;

  // Dynamic Limits Calculation in IST
  const getISTDate = () => {
    const d = new Date();
    d.setUTCHours(d.getUTCHours() + 5);
    d.setUTCMinutes(d.getUTCMinutes() + 30);
    return d;
  };
  const istDate = getISTDate();
  const today = `${istDate.getUTCFullYear()}-${String(istDate.getUTCMonth() + 1).padStart(2, '0')}-${String(istDate.getUTCDate()).padStart(2, '0')}`;
  
  const isFree = currentUser?.premiumPlanType === 'free';
  
  let likesRemaining = '∞';
  if (isFree) {
    const likesToday = currentUser?.lastLikeDate === today ? (currentUser?.likesToday || 0) : 0;
    likesRemaining = Math.max(0, 15 - likesToday).toString();
  }

  const starBalance = currentUser?.starBalance || 0;
  const totalStarsAvailable = starBalance;
  
  const starsRemaining = totalStarsAvailable > 99 ? '99+' : totalStarsAvailable.toString();

  const [pan] = useState(new Animated.ValueXY());
  const [boostTimeLeft, setBoostTimeLeft] = useState<number | null>(null);

  // Timer for active boost
  useEffect(() => {
    if (currentUser?.boostExpiresAt) {
      const expiresAt = new Date(currentUser.boostExpiresAt).getTime();
      
      const updateTimer = () => {
        const now = Date.now();
        if (expiresAt > now) {
          setBoostTimeLeft(Math.floor((expiresAt - now) / 1000));
        } else {
          setBoostTimeLeft(null);
        }
      };

      updateTimer(); // Initial call
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    } else {
      setBoostTimeLeft(null);
    }
  }, [currentUser?.boostExpiresAt]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const rotate = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp'
  });

  const likeOpacity = pan.x.interpolate({
    inputRange: [0, SCREEN_WIDTH / 4],
    outputRange: [0, 1],
    extrapolate: 'clamp'
  });

  const nopeOpacity = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 4, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp'
  });

  const superOpacity = pan.y.interpolate({
    inputRange: [-SCREEN_WIDTH / 4, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp'
  });

  const [isPanReady, setIsPanReady] = useState(true);

  const advanceProfile = () => {
    setIsPanReady(false); // Disconnect pan from the next card temporarily
    setCurrentIndex((prev) => prev + 1);
    setCurrentPhotoIndex(0);
    isSwipingRef.current = false;
  };

  // Safely reset pan ONLY AFTER the old card has unmounted to prevent snap-back flickering
  useEffect(() => {
    if (!isPanReady) {
      pan.setValue({ x: 0, y: 0 });
      setIsPanReady(true);
    }
  }, [isPanReady, pan]);

  const forceSwipe = (direction: 'left' | 'right' | 'up', callback?: () => void) => {
    let toValue = { x: 0, y: 0 };
    if (direction === 'right') toValue = { x: SCREEN_WIDTH + 100, y: 0 };
    if (direction === 'left') toValue = { x: -SCREEN_WIDTH - 100, y: 0 };
    if (direction === 'up') toValue = { x: 0, y: -SCREEN_WIDTH - 100 };

    Animated.timing(pan, {
      toValue,
      duration: 250,
      useNativeDriver: true
    }).start(() => {
      advanceProfile();
      if (callback) callback();
    });
  };

  const triggerLike = () => {
    if (isSwipingRef.current) return;
    if (!isVerified) return setShowKycLock(true);
    
    // Optimistic Limit Check
    if (isFree && (currentUser?.lastLikeDate === today ? (currentUser?.likesToday || 0) : 0) >= 15) {
      triggerToast('Daily like limit reached! Upgrade to Premium.');
      setActiveView('premium');
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 4, useNativeDriver: true }).start();
      return;
    }

    if (activeProfile) {
      isSwipingRef.current = true;
      forceSwipe('right');
      onLike(activeProfile);
    }
  };

  const triggerDislike = () => {
    if (isSwipingRef.current) return;
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      isSwipingRef.current = true;
      forceSwipe('left');
      onDislike(activeProfile);
    }
  };

  const triggerSuperLike = () => {
    if (!isVerified) return setShowKycLock(true);
    
    // Optimistic Limit Check
    if (totalStarsAvailable <= 0) {
      triggerToast('Out of Stars! Purchase more to continue.');
      setActiveView('starStore');
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 4, useNativeDriver: true }).start();
      return;
    }

    if (activeProfile) {
      // Instead of instantly swiping, open the message modal
      setSuperLikeMessageText('');
      setShowSuperLikeMessageModal(true);
      // Reset pan in case they dragged it
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 4, useNativeDriver: true }).start();
    }
  };

  const confirmSuperLike = () => {
    if (isSwipingRef.current) return;
    if (!activeProfile) return;
    
    setShowSuperLikeMessageModal(false);

    useAppStore.setState((s: any) => ({
      currentUser: { ...s.currentUser!, starBalance: Math.max(0, starBalance - 1) }
    }));

    const profileToSuperLike = activeProfile;
    const message = superLikeMessageText.trim();
    
    isSwipingRef.current = true;
    forceSwipe('up');
    onSuperLike(activeProfile, message);

    setIsSuperStarAnimating(true);
    Animated.sequence([
      Animated.parallel([
        Animated.spring(superStarScale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
        Animated.timing(superStarOpacity, { toValue: 1, duration: 200, useNativeDriver: true })
      ]),
      Animated.delay(700),
      Animated.parallel([
        Animated.timing(superStarScale, { toValue: 3, duration: 300, useNativeDriver: true }),
        Animated.timing(superStarOpacity, { toValue: 0, duration: 300, useNativeDriver: true })
      ])
    ]).start(() => {
      setIsSuperStarAnimating(false);
      superStarScale.setValue(0);
    });
  };

  const handleRewind = async () => {
    if (isSwipingRef.current) return;
    if (currentUser?.premiumPlanType === 'free') {
      triggerToast('Rewind is a Premium feature.');
      setActiveView('premium');
      return;
    }
    
    const restoredProfile = await rewindSwipe();
    
    if (restoredProfile) {
      // Pre-position the card off-screen left before it becomes the active profile
      pan.setValue({ x: -SCREEN_WIDTH - 100, y: 0 });

      setCurrentIndex((prevIndex: number) => {
        const currentProfiles = useAppStore.getState().profiles;
        
        if (prevIndex > 0 && currentProfiles[prevIndex - 1]?.id === restoredProfile.id) {
          // The profile is already in the array right behind our current index, step back
          return prevIndex - 1;
        } else {
          // The profile is NOT in the array (e.g., from a previous session or filtered out)
          // Inject it at the exact current position so we see it without replaying the deck
          const newProfiles = [...currentProfiles];
          newProfiles.splice(prevIndex, 0, restoredProfile);
          useAppStore.setState({ profiles: newProfiles });
          return prevIndex;
        }
      });
      
      setCurrentPhotoIndex(0);

      // Animate them sliding back to center from the left
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        friction: 6,
        tension: 40,
        useNativeDriver: true
      }).start();
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => {
        return Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5;
      },
      onPanResponderMove: (_, gesture) => {
        pan.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_, gesture) => {
        if (!isVerified) {
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
          setShowKycLock(true);
          return;
        }

        if (gesture.dx > SWIPE_THRESHOLD) {
          triggerLike();
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          triggerDislike();
        } else if (gesture.dy < -SWIPE_THRESHOLD) {
          triggerSuperLike();
        } else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            friction: 4,
            useNativeDriver: true
          }).start();
        }
      }
    })
  ).current;

  const getPhotos = (profile: UserProfile | null) => {
    if (!profile) return [];
    return profile.photos && profile.photos.length > 0 ? profile.photos : [profile.imageUrl];
  };

  // Preload images for smooth navigation
  const preloadImages = (profile: UserProfile) => {
    if (!profile) return;
    const photos = getPhotos(profile);
    if (preloadedImages.has(profile.id)) return; // Already preloaded
    
    // Cache preloaded state (actual image loading happens in Image component)
    setPreloadedImages(prev => new Map(prev).set(profile.id, photos));
  };

  // Preload images when active profile changes
  useEffect(() => {
    if (activeProfile) {
      preloadImages(activeProfile);
    }
  }, [activeProfile?.id]);

  const tapToChangePhoto = (e: any) => {
    if (!activeProfile) return;
    const photos = getPhotos(activeProfile);
    if (photos.length === 0) return;
    
    const isRightHalf = e.nativeEvent.locationX > SCREEN_WIDTH / 2;

    if (isRightHalf) {
      // Tap right side: next photo with infinite loop
      setCurrentPhotoIndex(p => (p + 1) % photos.length);
    } else {
      // Tap left side: previous photo with infinite loop
      setCurrentPhotoIndex(p => (p - 1 + photos.length) % photos.length);
    }
  };

  // Allow progress bar clicks to jump to specific photo
  const onProgressBarTap = (index: number) => {
    setCurrentPhotoIndex(index);
  };

  const renderCards = () => {
    if (isLoadingProfiles) {
      return (
        <View style={s.emptyCard}>
          <Ionicons name="scan" size={48} color={colors.primary} />
        </View>
      );
    }

    if (!activeProfile) {
      return (
        <View style={s.noProfileCard}>
          <View style={s.noProfileIcon}>
            <Ionicons name="search-outline" size={40} color={colors.primary} />
          </View>
          <Text style={s.noProfileTitle}>{t('discover.noProfiles.title', 'No more profiles available right now.')}</Text>
          <Text style={s.noProfileSubtitle}>
            {t('discover.noProfiles.subtitle', 'Check back later for new members.')}
          </Text>
        </View>
      );
    }

    // Map the visible profiles forwards (NO reverse).
    // This guarantees that when a profile is swiped, it is removed from the FRONT of the DOM array,
    // and the next profile seamlessly inherits the top spot without React unmounting and remounting it.
    const visibleProfiles = profiles.slice(currentIndex, currentIndex + 3);

    return visibleProfiles.map((profile, index) => {
      const isTop = index === 0;
      
      const photos = getPhotos(profile);
      const photoSrc = isTop ? photos[currentPhotoIndex] : photos[0];

      return (
        <Animated.View
          key={profile.id}
          {...(isTop ? panResponder.panHandlers : {})}
          pointerEvents={isTop ? 'auto' : 'none'}
          style={[
            s.card,
            profile.isBoosted && s.boostedCard,
            {
              // We use zIndex to stack them, but KEEP elevation at 0 to prevent Android shadow tearing!
              zIndex: 100 - index,
              elevation: 0,
              transform: isTop ? [
                { translateX: isPanReady ? pan.x : 0 },
                { translateY: isPanReady ? pan.y : 0 },
                { rotate: isPanReady ? rotate : '0deg' },
                { scale: 1 }
              ] : [
                { translateX: 0 },
                { translateY: index * 20 },
                { rotate: '0deg' },
                { scale: 1 - (index * 0.05) }
              ]
            },
          ]}
        >
          {profile.isBoosted && (
            <View style={s.boostBadge}>
              <Ionicons name="flash" size={14} color="#FFF" style={{ marginRight: 4 }} />
              <Text style={s.boostBadgeText}>{t('discover.badges.boosted', 'BOOSTED')}</Text>
            </View>
          )}
          {/* Stamp Overlays */}
          {isTop && (
            <>
              <Animated.View style={[s.stampLike, { opacity: isPanReady ? likeOpacity : 0 }]}>
                <Text style={s.stampLikeText}>LIKE</Text>
              </Animated.View>
              <Animated.View style={[s.stampNope, { opacity: isPanReady ? nopeOpacity : 0 }]}>
                <Text style={s.stampNopeText}>NOPE</Text>
              </Animated.View>
              <Animated.View style={[s.stampSuper, { opacity: isPanReady ? superOpacity : 0 }]}>
                <Text style={s.stampSuperText}>SUPER</Text>
              </Animated.View>
            </>
          )}

          {/* Photo Progress Bar Indicator */}
          {photos.length > 1 && (
            <View style={s.progressBarContainer}>
              {photos.map((_, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => onProgressBarTap(idx)}
                  activeOpacity={0.7}
                  style={[
                    s.progressBarSegment,
                    idx === (isTop ? currentPhotoIndex : 0) && s.progressBarSegmentActive,
                  ]}
                />
              ))}
            </View>
          )}

          <Image source={{ uri: photoSrc }} style={s.cardImage} contentFit="cover" cachePolicy="memory-disk" />

          {/* Crush Banner & Message */}
          {profile.hasSuperLikedMe && (
            <View style={{ position: 'absolute', top: 20, left: 0, right: 0, zIndex: 10, alignItems: 'center' }}>
              <LinearGradient
                colors={['#FFD700', '#FFA500']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.crushBanner}
              >
                <Ionicons name="sparkles" size={16} color="#000" style={{ marginRight: 6 }} />
                <Text style={s.crushBannerText}>{t('discover.badges.crush', 'Sent you a Priority Star!')}</Text>
              </LinearGradient>
              
              {profile.superLikeMessage && (
                <BlurView intensity={60} tint="dark" style={{ marginTop: 8, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.4)', width: '90%' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                    <Ionicons name="chatbubble-ellipses" size={20} color="#FFD700" style={{ marginRight: 8, marginTop: 2 }} />
                    <Text style={{ color: colors.staticWhite, fontSize: 16, fontWeight: '500', flex: 1, fontStyle: 'italic' }}>
                      "{profile.superLikeMessage}"
                    </Text>
                  </View>
                </BlurView>
              )}
            </View>
          )}

          {/* Gradient */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)', 'rgba(0,0,0,1)']}
            style={s.gradient}
          >
            <View style={s.cardInfoRow}>
              <View>
                <View style={s.nameRow}>
                  <Text style={s.cardName}>
                    {(profile.name || '').split(' ')[0]}, {profile.age}
                  </Text>
                  {profile.isVerified && <Ionicons name="checkmark-circle" size={24} color={colors.primary} style={{ marginLeft: 4 }} />}
                </View>
                {profile.premiumPlanType && profile.premiumPlanType !== 'free' && (
                  <View style={{ backgroundColor: 'rgba(255, 215, 0, 0.2)', alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginTop: 2, marginBottom: 4, borderWidth: 1, borderColor: '#FFD700', flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="star" size={8} color="#FFD700" />
                    <Text style={{ fontSize: 8, fontWeight: '800', color: '#FFD700', marginLeft: 4, letterSpacing: 1 }}>
                      {profile.premiumPlanType.toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text style={s.cardOccupation}>
                  {profile.occupation} . {profile.city}
                </Text>
              </View>

              <View style={s.compatCircle}>
                <Text style={s.compatText}>{profile.compatibilityPct}%</Text>
                <Ionicons name="heart" size={12} color={colors.primary} />
              </View>
            </View>

            <View style={s.tagRow}>
              <View style={s.tag}><Text style={s.tagText}>Gothra: {profile.gothra}</Text></View>
              <View style={s.tag}><Text style={s.tagText}>Native: {profile.nativePlace?.split(',')[0]}</Text></View>
              <View style={s.tag}><Text style={s.tagText}>{profile.subCommunity}</Text></View>
            </View>
          </LinearGradient>

          {/* Touchable overlay for photo cycling MUST be above image/gradient but below infoBtn */}
          {isTop && (
            <TouchableOpacity 
              activeOpacity={1} 
              onPress={tapToChangePhoto} 
              style={[StyleSheet.absoluteFillObject, { zIndex: 1 }]} 
            />
          )}

          {/* Info Button */}
          {isTop && (
            <TouchableOpacity
              onPress={() => onSelectProfile(profile)}
              style={[s.infoBtn, { zIndex: 10 }]}
            >
              <Ionicons name="information" size={24} color={colors.staticWhite} />
            </TouchableOpacity>
          )}

        </Animated.View>
      );
    });
  };

  return (
    <View style={s.container}>
      
      {/* Top Filter Bar */}
      <View style={s.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity onPress={() => setShowFilterModal(true)} style={s.filterChip}>
            <Ionicons name="options" size={16} color={colors.white} />
            <Text style={s.filterChipText}>{t('discover.filters.title', 'Filters')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowFilterModal(true)} style={[s.filterChip, { borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)' }]}>
            <Text style={s.filterChipText}>{t('discover.filters.age', 'Age')}: {discoverFilters.ageMin}-{discoverFilters.ageMax}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            setDiscoverFilters({ diet: discoverFilters.diet === 'Pure Vegetarian' ? 'All' : 'Pure Vegetarian' });
            setCurrentIndex(0);
          }} style={[s.filterChip, discoverFilters.diet === 'Pure Vegetarian' && s.filterChipActive]}>
            <Text style={[s.filterChipText, discoverFilters.diet === 'Pure Vegetarian' && { color: colors.primary }]}>
              {discoverFilters.diet === 'Pure Vegetarian' ? t('discover.filters.vegOnly', 'Veg Only') : t('discover.filters.anyDiet', 'Any Diet')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Cards Area */}
      <View style={s.cardsArea}>
        {renderCards()}
      </View>

      {/* Bottom Action Bar */}
      <View style={s.actionBar}>
        <TouchableOpacity style={s.actionBtnSmall} onPress={handleRewind}>
          <Ionicons name="refresh" size={28} color={colors.tertiary} />
          {currentUser?.premiumPlanType === 'free' && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="lock-closed" size={16} color={colors.white} />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => {
            if(activeProfile) {
              triggerDislike();
            }
          }}
          disabled={!activeProfile || isLoadingProfiles}
          style={s.actionBtnLarge}
        >
          <Ionicons name="close" size={32} color={colors.error} />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => {
            if(activeProfile) {
              triggerSuperLike();
            }
          }}
          disabled={!activeProfile || isLoadingProfiles}
          style={s.actionBtnSmall}
        >
          <Ionicons name="star" size={28} color={colors.warning} />
          <View style={s.badgeOverlay}>
            <Text style={s.badgeText}>{starsRemaining}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => {
            if(activeProfile) {
              triggerLike();
            }
          }}
          disabled={!activeProfile || isLoadingProfiles}
          style={s.actionBtnLarge}
        >
          <Ionicons name="heart" size={32} color={colors.primary} />
          {isFree && (
            <View style={[s.badgeOverlay, { backgroundColor: colors.primary }]}>
              <Text style={s.badgeText}>{likesRemaining}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[s.actionBtnSmall, boostTimeLeft !== null && { backgroundColor: 'rgba(168, 85, 247, 0.2)', borderWidth: 1, borderColor: '#A855F7' }]} 
          onPress={() => {
            if (currentUser?.premiumPlanType === 'free') {
              triggerToast('Boost is a Premium feature.');
              setActiveView('premium');
              return;
            }
            if (boostTimeLeft !== null) {
              triggerToast('Boost is already active!');
              return;
            }
            activateBoost();
          }}
          disabled={boostTimeLeft !== null}
        >
          {boostTimeLeft !== null ? (
            <Text style={{ color: '#A855F7', fontWeight: 'bold', fontSize: 12 }}>{formatTime(boostTimeLeft)}</Text>
          ) : (
            <Ionicons name="flash" size={28} color="#A855F7" />
          )}
          
          {(currentUser?.premiumPlanType === 'free' || !currentUser?.premiumPlanType) && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="lock-closed" size={16} color={colors.white} />
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* KYC Lock Modal */}
      <Modal visible={showKycLock} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalIconCircle}>
              <Ionicons name="lock-closed" size={32} color={colors.error} />
            </View>
            <Text style={s.modalTitle}>{t('discover.kycModal.title', 'Verification Required')}</Text>
            <Text style={s.modalSubtitle}>
              {t('discover.kycModal.subtitle1', 'Your profile is ')}<Text style={{ fontWeight: '700', color: colors.white }}>{String(t(`discover.kycModal.status.${currentUser?.verificationStatus}`, currentUser?.verificationStatus?.toUpperCase() || ''))}</Text>.
              {t('discover.kycModal.subtitle2', ' You cannot match until approved.')}
            </Text>
            <TouchableOpacity onPress={() => setShowKycLock(false)} style={s.modalBtn}>
              <Text style={s.modalBtnText}>{t('common.understood', 'Understood')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal visible={showFilterModal} transparent animationType="slide">
        <View style={s.filterModalOverlay}>
          <View style={s.filterModalContent}>
            <View style={s.filterModalHeader}>
              <Text style={s.filterModalTitle}>Search Preferences</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            
            <View style={{ marginBottom: 24 }}>
              <Text style={s.filterLabel}>{t('discover.filtersModal.location', 'LOCATION (CITY)')}</Text>
              {currentUser?.premiumPlanType && currentUser.premiumPlanType !== 'free' ? (
                <TextInput
                  value={discoverFilters.city !== 'All' ? discoverFilters.city : ''}
                  onChangeText={(t) => setDiscoverFilters({ city: t || 'All' })}
                  placeholder={t('discover.filtersModal.locationPlaceholder', 'e.g. Mumbai (leave empty for All)')}
                  placeholderTextColor={colors.onSurfaceVariant}
                  style={s.input}
                />
              ) : (
                <TouchableOpacity style={s.lockedFilterBtn} onPress={() => { setShowFilterModal(false); setActiveView('premium'); }}>
                  <Ionicons name="lock-closed" size={18} color={colors.warning} style={{ marginRight: 8 }} />
                  <Text style={s.lockedFilterText}>{t('discover.filtersModal.unlockLocation', 'Unlock Location Filter (Premium)')}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={{ marginBottom: 24 }}>
              <Text style={s.filterLabel}>AGE RANGE</Text>
              
              <View style={s.filterAgeRow}>
                <View style={s.ageSelectorGroup}>
                  <Text style={s.ageSelectorLabel}>Min: {discoverFilters.ageMin}</Text>
                  <View style={s.ageSelectorButtons}>
                    <TouchableOpacity onPress={() => setDiscoverFilters({ ageMin: Math.max(18, discoverFilters.ageMin - 1) })}>
                      <Ionicons name="remove-circle" size={28} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDiscoverFilters({ ageMin: Math.min(discoverFilters.ageMax - 1, discoverFilters.ageMin + 1) })}>
                      <Ionicons name="add-circle" size={28} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={s.ageSelectorGroup}>
                  <Text style={s.ageSelectorLabel}>Max: {discoverFilters.ageMax}</Text>
                  <View style={s.ageSelectorButtons}>
                    <TouchableOpacity onPress={() => setDiscoverFilters({ ageMax: Math.max(discoverFilters.ageMin + 1, discoverFilters.ageMax - 1) })}>
                      <Ionicons name="remove-circle" size={28} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDiscoverFilters({ ageMax: Math.min(80, discoverFilters.ageMax + 1) })}>
                      <Ionicons name="add-circle" size={28} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>

            <View style={s.filterActions}>
              <TouchableOpacity 
                onPress={() => setDiscoverFilters({ ageMin: 18, ageMax: 80, city: 'All', diet: 'All', subCommunity: 'All' })}
                style={s.filterResetBtn}
              >
                <Text style={s.filterResetBtnText}>{t('common.reset', 'Reset')}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => {
                  setCurrentIndex(0);
                  setShowFilterModal(false);
                }}
                style={s.filterApplyBtn}
              >
                <Text style={s.filterApplyBtnText}>{t('discover.filtersModal.applyBtn', 'Apply Filters')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Super Like Message Modal */}
      <Modal visible={showSuperLikeMessageModal} transparent animationType="slide">
        <View style={s.modalOverlayMessage}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFillObject} />
          <View style={s.modalContentMessage}>
            <View style={s.modalHeaderMessage}>
              <Text style={s.modalTitleMessage}>{t('discover.superLikeModal.title', 'Send Priority Interest?')}</Text>
            </View>
            <Text style={{ color: colors.onSurfaceVariant, marginBottom: 16 }}>
              {t('discover.superLikeModal.subtitle', 'This will use 1 Star. You can optionally attach a message to stand out:')}
            </Text>
            
            <TextInput
              style={{
                backgroundColor: colors.surfaceContainer,
                color: colors.onSurface,
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                borderWidth: 1,
                borderColor: 'rgba(255, 215, 0, 0.5)',
                minHeight: 100,
                textAlignVertical: 'top'
              }}
              placeholder={t('discover.superLikeModal.placeholder', 'E.g., I saw you also love mountain biking, we should go sometime!')}
              placeholderTextColor={colors.onSurfaceVariant}
              multiline
              maxLength={140}
              value={superLikeMessageText}
              onChangeText={setSuperLikeMessageText}
            />
            <Text style={{ color: colors.onSurfaceVariant, alignSelf: 'flex-end', marginTop: 4, fontSize: 12 }}>
              {superLikeMessageText.length}/140
            </Text>

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
              <TouchableOpacity 
                onPress={() => setShowSuperLikeMessageModal(false)}
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  paddingVertical: 14,
                  borderRadius: 24,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: colors.border
                }}
              >
                <Text style={{ color: colors.white, fontWeight: 'bold', fontSize: 16 }}>
                  {t('common.cancel', 'Cancel')}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                onPress={confirmSuperLike} 
                style={{
                  flex: 1,
                  backgroundColor: '#FFD700',
                  paddingVertical: 14,
                  borderRadius: 24,
                  alignItems: 'center',
                  shadowColor: '#FFD700',
                  shadowOpacity: 0.5,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 }
                }}
              >
                <Text style={{ color: '#000', fontWeight: 'bold', fontSize: 16 }}>
                  {t('discover.superLikeModal.sendBtn', 'Send Star')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Premium Priority Star Animation */}
      {isSuperStarAnimating && (
        <Animated.View style={[
          StyleSheet.absoluteFillObject,
          { zIndex: 100, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
          { opacity: superStarOpacity }
        ]}>
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFillObject} />
          <Animated.View style={{ alignItems: 'center', transform: [{ scale: superStarScale }] }}>
            <Ionicons name="star" size={160} color="#FFD700" style={{ opacity: 0.9 }} />
            <Text style={{ color: '#FFD700', fontSize: 26, fontWeight: '900', marginTop: 24, letterSpacing: 2, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 }}>
              PRIORITY STAR SENT
            </Text>
          </Animated.View>
        </Animated.View>
      )}

      {/* Coach Marks Overlay Tutorial */}
      {(!currentUser?.hasSeenTutorial) && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 9999, backgroundColor: 'rgba(0,0,0,0.65)' }}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
            {/* Text container positioned above the bottom bar */}
            <View style={{ position: 'absolute', bottom: 120, alignItems: 'center', width: '100%' }}>
              <View style={s.coachBubble}>
                {tutorialStep === 0 && <Text style={s.coachText}>{t('tutorial.coach.rewind', 'Accidentally passed on someone? Use Rewind to bring their profile back. (Premium feature)')}</Text>}
                {tutorialStep === 1 && <Text style={s.coachText}>{t('tutorial.coach.reject', 'Swipe Left or tap this button to politely pass on a profile.')}</Text>}
                {tutorialStep === 2 && <Text style={s.coachText}>{t('tutorial.coach.star', 'Tap the Star to send a Priority Interest. You get 5 free stars when you first join!')}</Text>}
                {tutorialStep === 3 && <Text style={s.coachText}>{t('tutorial.coach.like', 'Swipe Right or tap the Heart to Like. Free users get 15 likes per day!')}</Text>}
                {tutorialStep === 4 && <Text style={s.coachText}>{t('tutorial.coach.boost', 'Activate a Boost to become the top profile in your area for 30 minutes. (Premium feature)')}</Text>}
                {tutorialStep === 5 && <Text style={s.coachText}>{t('tutorial.coach.match', "When you both Like each other, it is a Match! Chat will unlock automatically.")}</Text>}
                
                <TouchableOpacity 
                  onPress={() => {
                    if (tutorialStep < 5) setTutorialStep(prev => prev + 1);
                    else completeTutorial();
                  }}
                  style={s.coachNextBtn}
                >
                  <Text style={s.coachNextText}>{tutorialStep < 5 ? t('common.next', 'NEXT') : t('common.finish', 'FINISH')}</Text>
                </TouchableOpacity>

                {/* Triangle pointing down */}
                {tutorialStep < 5 && (
                  <View style={s.coachArrow} />
                )}
              </View>
            </View>
          </View>

          {/* Duplicate the action bar but only show the highlighted button */}
          {tutorialStep < 5 && (
            <View style={[s.actionBar, { zIndex: 10001 }]} pointerEvents="box-none">
              <View style={[s.actionBtnSmall, tutorialStep === 0 ? s.coachHighlight : { opacity: 0 }]} pointerEvents="none">
                <Ionicons name="refresh" size={28} color={colors.tertiary} />
              </View>
              <View style={[s.actionBtnLarge, tutorialStep === 1 ? s.coachHighlight : { opacity: 0 }]} pointerEvents="none">
                <Ionicons name="close" size={32} color={colors.error} />
              </View>
              <View style={[s.actionBtnSmall, tutorialStep === 2 ? s.coachHighlight : { opacity: 0 }]} pointerEvents="none">
                <Ionicons name="star" size={28} color={colors.warning} />
              </View>
              <View style={[s.actionBtnLarge, tutorialStep === 3 ? s.coachHighlight : { opacity: 0 }]} pointerEvents="none">
                <Ionicons name="heart" size={32} color={colors.primary} />
              </View>
              <View style={[s.actionBtnSmall, tutorialStep === 4 ? s.coachHighlight : { opacity: 0 }]} pointerEvents="none">
                <Ionicons name="flash" size={28} color="#A855F7" />
              </View>
            </View>
          )}
        </View>
      )}

    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  crushBanner: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderTopLeftRadius: 24, borderTopRightRadius: 24, zIndex: 5 },
  crushBannerText: { color: '#000', fontWeight: '900', fontSize: 14, letterSpacing: 1, textTransform: 'uppercase' },
  filterBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', paddingVertical: 8, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, marginRight: 8 },
  filterChipActive: { backgroundColor: colors.primaryContainer, borderWidth: 1, borderColor: colors.primary },
  filterChipText: { color: colors.white, marginLeft: 8, fontSize: 12, fontWeight: '700' },
  cardsArea: { flex: 1, position: 'relative', zIndex: 10, paddingBottom: 0 },
  emptyCard: { position: 'absolute', top: 16, bottom: 16, left: 16, right: 16, borderRadius: 16, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  noProfileCard: { position: 'absolute', top: 16, bottom: 16, left: 16, right: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center', padding: 24, elevation: 10 },
  noProfileIcon: { width: 80, height: 80, backgroundColor: colors.surfaceContainer, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 24, borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)' },
  noProfileTitle: { fontSize: 20, fontWeight: '900', color: colors.white, marginBottom: 8 },
  noProfileSubtitle: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', marginBottom: 32 },
  resetBtn: { backgroundColor: colors.primaryContainer, borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)', paddingHorizontal: 24, paddingVertical: 16, borderRadius: 12 },
  resetBtnText: { color: colors.primary, fontWeight: '700' },
  card: { position: 'absolute', top: 16, bottom: 96, left: 16, right: 16, borderRadius: 24, backgroundColor: colors.surface, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  boostedCard: { shadowColor: '#A855F7', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 20, borderColor: '#A855F7', borderWidth: 2 },
  boostBadge: { position: 'absolute', top: 16, right: 16, backgroundColor: 'rgba(168, 85, 247, 0.9)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, zIndex: 50, flexDirection: 'row', alignItems: 'center', shadowColor: '#A855F7', shadowOpacity: 0.5, shadowRadius: 10, borderWidth: 1, borderColor: '#FFF' },
  boostBadgeText: { color: colors.staticWhite, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  stampLike: { position: 'absolute', top: 40, left: 32, zIndex: 30, borderWidth: 4, borderColor: colors.success, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, transform: [{ rotate: '-12deg' }] },
  stampLikeText: { color: colors.success, fontWeight: '900', fontSize: 30, letterSpacing: 4 },
  stampNope: { position: 'absolute', top: 40, right: 32, zIndex: 30, borderWidth: 4, borderColor: colors.error, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, transform: [{ rotate: '12deg' }] },
  stampNopeText: { color: colors.error, fontWeight: '900', fontSize: 30, letterSpacing: 4 },
  stampSuper: { position: 'absolute', bottom: 160, alignSelf: 'center', zIndex: 30, borderWidth: 4, borderColor: colors.warning, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, transform: [{ rotate: '-6deg' }] },
  stampSuperText: { color: colors.warning, fontWeight: '900', fontSize: 30, letterSpacing: 4 },
  dotRow: { position: 'absolute', top: 16, left: 16, right: 16, zIndex: 20, flexDirection: 'row', gap: 8 },
  dot: { flex: 1, height: 4, borderRadius: 2 },
  dotActive: { backgroundColor: colors.staticWhite },
  dotInactive: { backgroundColor: 'rgba(255,255,255,0.4)' },
  progressBarContainer: { position: 'absolute', top: 8, left: 12, right: 12, zIndex: 20, flexDirection: 'row', gap: 4, height: 3, borderRadius: 2 },
  progressBarSegment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  progressBarSegmentActive: { backgroundColor: colors.staticWhite, height: 4 },
  cardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  gradient: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingTop: 120, zIndex: 10, paddingBottom: 24 },
  cardInfoRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  cardName: { fontSize: 32, fontWeight: '900', color: colors.staticWhite, letterSpacing: -0.5, marginBottom: 4 },
  cardOccupation: { fontSize: 14, color: colors.staticWhite, fontWeight: '600', marginTop: 4 },
  compatCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(34,34,37,0.9)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  compatText: { color: colors.primary, fontWeight: '900', fontSize: 16 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' },
  tag: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9999 },
  tagText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  infoBtn: { position: 'absolute', top: 24, right: 24, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  actionBar: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 8, backgroundColor: 'transparent', zIndex: 50 },
  actionBtnLarge: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, position: 'relative' },
  actionBtnSmall: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, position: 'relative' },
  badgeOverlay: { position: 'absolute', top: -6, right: -6, backgroundColor: colors.warning, borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surfaceContainer, paddingHorizontal: 4 },
  badgeText: { color: colors.staticWhite, fontSize: 10, fontWeight: '900' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  modalIconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,100,100,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.white, marginBottom: 8, textAlign: 'center' },
  modalSubtitle: { fontSize: 14, color: colors.onSurfaceVariant, marginBottom: 24, textAlign: 'center' },
  modalBtn: { backgroundColor: colors.primary, width: '100%', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  modalBtnText: { color: colors.white, fontWeight: '700' },
  filterModalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  filterModalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderTopWidth: 1, borderTopColor: colors.border },
  filterModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  filterModalTitle: { fontSize: 18, fontWeight: '700', color: colors.white },
  filterLabel: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 2, marginBottom: 16 },
  filterAgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surfaceContainer, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.borderLight },
  filterAgeText: { color: colors.white, fontWeight: '700' },
  filterActions: { flexDirection: 'row', gap: 16, paddingTop: 16, marginTop: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: 32 },
  filterResetBtn: { flex: 1, paddingVertical: 16, backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 12, alignItems: 'center' },
  filterResetBtnText: { color: colors.white, fontWeight: '700' },
  filterApplyBtn: { flex: 2, paddingVertical: 16, backgroundColor: colors.primary, borderRadius: 12, alignItems: 'center' },
  filterApplyBtnText: { color: colors.white, fontWeight: '700' },
  input: { backgroundColor: colors.surfaceContainer, color: colors.white, paddingHorizontal: 16, paddingVertical: 16, borderRadius: 12, fontSize: 16, borderWidth: 1, borderColor: colors.borderLight },
  lockedFilterBtn: { backgroundColor: colors.surfaceContainer, paddingVertical: 16, paddingHorizontal: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,160,0,0.3)', borderStyle: 'dashed' },
  lockedFilterText: { color: colors.warning, fontWeight: '700', fontSize: 14 },
  ageSelectorGroup: { alignItems: 'center' },
  ageSelectorLabel: { color: colors.white, fontWeight: '700', marginBottom: 8 },
  ageSelectorButtons: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  modalOverlayMessage: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContentMessage: { backgroundColor: '#1E1E1E', borderRadius: 24, padding: 24, width: '100%', maxWidth: 400, borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.2)', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
  modalHeaderMessage: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitleMessage: { fontSize: 20, fontWeight: 'bold', color: '#FFD700' },
  coachBubble: { backgroundColor: colors.surfaceContainerHigh, padding: 24, borderRadius: 24, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', width: '90%', maxWidth: 340, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 10, position: 'relative' },
  coachText: { color: colors.onSurface, fontSize: 16, fontWeight: '800', textAlign: 'center', marginBottom: 24, lineHeight: 24 },
  coachNextBtn: { backgroundColor: colors.primary, paddingHorizontal: 40, paddingVertical: 14, borderRadius: 9999, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  coachNextText: { color: colors.white, fontWeight: '900', fontSize: 14, letterSpacing: 1 },
  coachHighlight: { borderColor: colors.white, borderWidth: 4, backgroundColor: colors.surface, shadowColor: '#FFF', shadowOpacity: 1, shadowRadius: 20, shadowOffset: { width: 0, height: 0 }, elevation: 20 },
  coachArrow: { position: 'absolute', bottom: -12, borderLeftWidth: 12, borderRightWidth: 12, borderTopWidth: 12, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.primary, alignSelf: 'center' }
});
