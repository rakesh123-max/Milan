import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Image, 
  Animated, 
  PanResponder, 
  Dimensions, 
  Modal, 
  ScrollView,
  StyleSheet,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserProfile } from '../types';
import { useAppStore } from '../store';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 120;

interface DiscoverViewProps {
  profiles: UserProfile[];
  onSelectProfile: (profile: UserProfile) => void;
  onLike: (profile: UserProfile) => Promise<boolean> | void;
  onDislike: (profile: UserProfile) => void;
  onSuperLike: (profile: UserProfile) => Promise<boolean> | void;
}

export default function DiscoverView({
  profiles,
  onSelectProfile,
  onLike,
  onDislike,
  onSuperLike,
}: DiscoverViewProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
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
  const activeProfile = profiles[currentIndex] || null;

  const pan = useRef(new Animated.ValueXY()).current;
  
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

  const advanceProfile = () => {
    setCurrentIndex((prev) => prev + 1);
    setCurrentPhotoIndex(0);
    pan.setValue({ x: 0, y: 0 });
  };

  const forceSwipe = (direction: 'left' | 'right' | 'up') => {
    let toValue = { x: 0, y: 0 };
    if (direction === 'right') toValue = { x: SCREEN_WIDTH + 100, y: 0 };
    if (direction === 'left') toValue = { x: -SCREEN_WIDTH - 100, y: 0 };
    if (direction === 'up') toValue = { x: 0, y: -SCREEN_WIDTH - 100 };

    Animated.timing(pan, {
      toValue,
      duration: 250,
      useNativeDriver: false
    }).start(() => advanceProfile());
  };

  const triggerLike = async () => {
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      const success = await onLike(activeProfile);
      if (success !== false) {
        forceSwipe('right');
      } else {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 4, useNativeDriver: false }).start();
      }
    }
  };

  const triggerDislike = () => {
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      onDislike(activeProfile);
      forceSwipe('left');
    }
  };

  const triggerSuperLike = async () => {
    if (!isVerified) return setShowKycLock(true);
    if (activeProfile) {
      const success = await onSuperLike(activeProfile);
      if (success !== false) {
        forceSwipe('up');
      } else {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 4, useNativeDriver: false }).start();
      }
    }
  };

  const handleRewind = async () => {
    if (store.currentUser?.premiumPlanType === 'free') {
      store.triggerToast('Rewind is a Premium feature.');
      store.setActiveView('premium');
      return;
    }
    
    const restoredUserId = await store.rewindSwipe();
    
    if (restoredUserId && currentIndex > 0) {
      // Check if the previous profile in our local array is the restored user
      if (profiles[currentIndex - 1]?.id === restoredUserId) {
        // Set pan off-screen left (since it was a dislike)
        pan.setValue({ x: -SCREEN_WIDTH - 100, y: 0 });
        setCurrentIndex(currentIndex - 1);
        setCurrentPhotoIndex(0);
        // Animate them sliding back to center
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          friction: 6,
          tension: 40,
          useNativeDriver: false
        }).start();
        return;
      }
    }
    
    // If not in local array or currentIndex === 0, refetch to reset feed
    if (restoredUserId) {
      setCurrentIndex(0);
      setCurrentPhotoIndex(0);
      store.fetchDiscoverProfiles();
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        pan.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_, gesture) => {
        if (!isVerified) {
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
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
            useNativeDriver: false
          }).start();
        }
      }
    })
  ).current;

  const tapToChangePhoto = (e: any) => {
    if (!activeProfile) return;
    const photos = activeProfile.photos && activeProfile.photos.length > 0 ? activeProfile.photos : [activeProfile.imageUrl];
    const isRightHalf = e.nativeEvent.locationX > SCREEN_WIDTH / 2;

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
          <Text style={s.noProfileTitle}>No Profiles Found</Text>
          <Text style={s.noProfileSubtitle}>
            We couldn't find any approved profiles matching your current filters.
          </Text>
          <TouchableOpacity
            onPress={async () => {
              setCurrentIndex(0);
              await store.clearSwipes();
            }}
            style={s.resetBtn}
          >
            <Text style={s.resetBtnText}>Reset / Cycle Back</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return profiles.slice(currentIndex, currentIndex + 3).reverse().map((profile, index, arr) => {
      const isTop = index === arr.length - 1;
      const offset = arr.length - 1 - index;
      
      const photos = getPhotos(profile);
      const photoSrc = isTop ? photos[currentPhotoIndex] : photos[0];

      return (
        <Animated.View
          key={profile.id}
          {...(isTop ? panResponder.panHandlers : {})}
          style={[
            s.card,
            isTop ? {
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { rotate: rotate }
              ]
            } : {
              transform: [
                { scale: 1 - (offset * 0.05) },
                { translateY: offset * 20 }
              ]
            },
          ]}
        >
          {/* Stamp Overlays */}
          {isTop && (
            <>
              <Animated.View style={[s.stampLike, { opacity: likeOpacity }]}>
                <Text style={s.stampLikeText}>LIKE</Text>
              </Animated.View>
              <Animated.View style={[s.stampNope, { opacity: nopeOpacity }]}>
                <Text style={s.stampNopeText}>NOPE</Text>
              </Animated.View>
              <Animated.View style={[s.stampSuper, { opacity: superOpacity }]}>
                <Text style={s.stampSuperText}>SUPER</Text>
              </Animated.View>
            </>
          )}

          {/* Photo Pagination Dots */}
          {photos.length > 1 && (
            <View style={s.dotRow}>
              {photos.map((_, idx) => (
                <View key={idx} style={[s.dot, idx === (isTop ? currentPhotoIndex : 0) ? s.dotActive : s.dotInactive]} />
              ))}
            </View>
          )}

          {/* Touchable overlay */}
          {isTop && (
            <TouchableOpacity 
              activeOpacity={1} 
              onPress={tapToChangePhoto} 
              style={StyleSheet.absoluteFillObject} 
            />
          )}

          <Image source={{ uri: photoSrc }} style={s.cardImage} />

          {/* Crush Banner */}
          {profile.hasSuperLikedMe && (
            <LinearGradient
              colors={['#FFD700', '#FFA500']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.crushBanner}
            >
              <Ionicons name="sparkles" size={16} color="#000" style={{ marginRight: 6 }} />
              <Text style={s.crushBannerText}>Has a Crush on You!</Text>
            </LinearGradient>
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
                    {profile.name.split(' ')[0]}, {profile.age}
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
                  {profile.occupation} â€¢ {profile.city}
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

          {/* Info Button */}
          {isTop && (
            <TouchableOpacity
              onPress={() => onSelectProfile(profile)}
              style={s.infoBtn}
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
            <Text style={s.filterChipText}>Filters</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowFilterModal(true)} style={[s.filterChip, { borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)' }]}>
            <Text style={s.filterChipText}>Age: {discoverFilters.ageMin}-{discoverFilters.ageMax}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            setDiscoverFilters({ diet: discoverFilters.diet === 'Pure Vegetarian' ? 'All' : 'Pure Vegetarian' });
            setCurrentIndex(0);
          }} style={[s.filterChip, discoverFilters.diet === 'Pure Vegetarian' && s.filterChipActive]}>
            <Text style={[s.filterChipText, discoverFilters.diet === 'Pure Vegetarian' && { color: colors.primary }]}>
              {discoverFilters.diet === 'Pure Vegetarian' ? 'Veg Only' : 'Any Diet'}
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
          {store.currentUser?.premiumPlanType === 'free' && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="lock-closed" size={16} color={colors.white} />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => {
            if(activeProfile) {
              pan.setValue({ x: -SCREEN_WIDTH - 100, y: 0 });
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
              pan.setValue({ x: 0, y: -SCREEN_WIDTH - 100 });
              triggerSuperLike();
            }
          }}
          disabled={!activeProfile || isLoadingProfiles}
          style={s.actionBtnSmall}
        >
          <Ionicons name="star" size={28} color={colors.warning} />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => {
            if(activeProfile) {
              pan.setValue({ x: SCREEN_WIDTH + 100, y: 0 });
              triggerLike();
            }
          }}
          disabled={!activeProfile || isLoadingProfiles}
          style={s.actionBtnLarge}
        >
          <Ionicons name="heart" size={32} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity style={s.actionBtnSmall} onPress={() => {
          if (store.currentUser?.premiumPlanType === 'free') {
            store.triggerToast('Boost is a Premium feature.');
            store.setActiveView('premium');
            return;
          }
          store.activateBoost();
        }}>
          <Ionicons name="flash" size={28} color="#A855F7" />
          {store.currentUser?.premiumPlanType === 'free' && (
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
            <Text style={s.modalTitle}>Verification Required</Text>
            <Text style={s.modalSubtitle}>
              Your profile is <Text style={{ fontWeight: '700', color: colors.white }}>{store.currentUser?.verificationStatus?.toUpperCase()}</Text>.
              You cannot match until approved.
            </Text>
            <TouchableOpacity onPress={() => setShowKycLock(false)} style={s.modalBtn}>
              <Text style={s.modalBtnText}>Understood</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Match Modal */}
      <Modal visible={!!store.matchModalUser} transparent animationType="fade">
        {store.matchModalUser && (
          <View style={s.matchOverlay}>
            <Text style={s.matchTitle}>It's a Match!</Text>
            
            <View style={s.matchAvatars}>
              <Image source={{ uri: store.currentUser?.imageUrl }} style={s.matchAvatar} />
              <View style={s.matchHeartCircle}>
                <Ionicons name="heart" size={24} color={colors.primary} />
              </View>
              <Image source={{ uri: store.matchModalUser.photos?.[0] || store.matchModalUser.imageUrl }} style={[s.matchAvatar, { borderColor: colors.primary, marginLeft: -20 }]} />
            </View>

            <Text style={s.matchSubtitle}>
              You and {store.matchModalUser.name.split(' ')[0]} have liked each other!
            </Text>

            <TouchableOpacity 
              onPress={() => {
                store.setActiveChatProfile(store.matchModalUser);
                store.setMatchModalUser(null);
                store.setActiveView('chat');
              }}
              style={s.matchSendBtn}
            >
              <Text style={s.matchSendBtnText}>SEND MESSAGE</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={() => store.setMatchModalUser(null)} style={s.matchKeepBtn}>
              <Text style={s.matchKeepBtnText}>KEEP SWIPING</Text>
            </TouchableOpacity>
          </View>
        )}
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
              <Text style={s.filterLabel}>LOCATION (CITY)</Text>
              {store.currentUser?.premiumPlanType && store.currentUser.premiumPlanType !== 'free' ? (
                <TextInput
                  value={discoverFilters.city !== 'All' ? discoverFilters.city : ''}
                  onChangeText={(t) => setDiscoverFilters({ city: t || 'All' })}
                  placeholder="e.g. Mumbai (leave empty for All)"
                  placeholderTextColor={colors.onSurfaceVariant}
                  style={s.input}
                />
              ) : (
                <TouchableOpacity style={s.lockedFilterBtn} onPress={() => { setShowFilterModal(false); store.setActiveView('premium'); }}>
                  <Ionicons name="lock-closed" size={18} color={colors.warning} style={{ marginRight: 8 }} />
                  <Text style={s.lockedFilterText}>Unlock Location Filter (Premium)</Text>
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
                <Text style={s.filterResetBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => {
                  setCurrentIndex(0);
                  setShowFilterModal(false);
                }}
                style={s.filterApplyBtn}
              >
                <Text style={s.filterApplyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
  actionBtnLarge: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  actionBtnSmall: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  modalIconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,100,100,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.white, marginBottom: 8, textAlign: 'center' },
  modalSubtitle: { fontSize: 14, color: colors.onSurfaceVariant, marginBottom: 24, textAlign: 'center' },
  modalBtn: { backgroundColor: colors.primary, width: '100%', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  modalBtnText: { color: colors.white, fontWeight: '700' },
  matchOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  matchTitle: { fontSize: 48, fontWeight: '900', color: colors.primary, marginBottom: 48, fontStyle: 'italic', letterSpacing: -1 },
  matchAvatars: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 48, position: 'relative' },
  matchAvatar: { width: 128, height: 128, borderRadius: 64, borderWidth: 4, borderColor: colors.white },
  matchHeartCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', position: 'absolute', zIndex: 20 },
  matchSubtitle: { fontSize: 18, color: colors.white, fontWeight: '500', marginBottom: 48, textAlign: 'center' },
  matchSendBtn: { backgroundColor: colors.primary, width: '100%', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginBottom: 16 },
  matchSendBtnText: { color: colors.white, fontWeight: '900', letterSpacing: 4 },
  matchKeepBtn: { width: '100%', paddingVertical: 16, alignItems: 'center' },
  matchKeepBtnText: { color: colors.onSurfaceVariant, fontWeight: '700', letterSpacing: 4 },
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
});
