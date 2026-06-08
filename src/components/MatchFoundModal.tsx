import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { UserProfile } from '../types';
import { useTheme } from '../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;

const FloatingHeart = ({ delay, left }: { delay: number, left: number }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const colors = useTheme();

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 3500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [200, -Dimensions.get('window').height],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.1, 0.8, 1],
    outputRange: [0, 0.6, 0.6, 0],
  });

  const scale = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 1.5, 0.8],
  });

  return (
    <Animated.View style={{ position: 'absolute', left, bottom: 0, opacity, transform: [{ translateY }, { scale }], zIndex: 0 }}>
      <Ionicons name="heart" size={Math.random() * 20 + 20} color={colors.primary} style={{ opacity: 0.3 }} />
    </Animated.View>
  );
};

const FallingDecoration = ({ delay, left, iconName }: { delay: number, left: number, iconName: any }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const colors = useTheme();

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 3500 + Math.random() * 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-50, 500],
  });

  const rotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.1, 0.8, 1],
    outputRange: [0, 0.3, 0.3, 0],
  });

  // Use a golden color for stars, primary for everything else
  const isStar = (iconName as string).includes('star');
  const iconColor = isStar ? '#FFD700' : colors.primary;

  return (
    <Animated.View style={{ position: 'absolute', left, top: 0, opacity, transform: [{ translateY }, { rotate }], zIndex: 0 }}>
      <Ionicons name={iconName} size={Math.random() * 15 + 15} color={iconColor} />
    </Animated.View>
  );
};

interface MatchFoundModalProps {
  currentUser: UserProfile | null;
  matchedUser: UserProfile | null;
  onClose: () => void;
  onStartChat: () => void;
  isSuperMatch?: boolean;
}

export default function MatchFoundModal({ currentUser, matchedUser, onClose, onStartChat, isSuperMatch = false }: MatchFoundModalProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);

  const themeColor = isSuperMatch ? '#FFD700' : colors.primary; // Golden yellow for Super Match
  const matchIcon = isSuperMatch ? 'star' : 'heart';
  const titleText = isSuperMatch ? 'Super Match!' : "It's a Match!";
  const subTitleText = isSuperMatch 
    ? `You and ${matchedUser?.name?.split(' ')[0] || 'them'} prioritized each other!` 
    : `You and ${matchedUser?.name?.split(' ')[0] || 'them'} have liked each other!`;

  const matchPulseAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Staggered Animations
  const titleScaleAnim = useRef(new Animated.Value(5)).current;
  const titleOpacityAnim = useRef(new Animated.Value(0)).current;
  const leftAvatarAnim = useRef(new Animated.Value(-Dimensions.get('window').width)).current;
  const rightAvatarAnim = useRef(new Animated.Value(Dimensions.get('window').width)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const contentOpacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered Entrance Animation
    Animated.sequence([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.spring(titleScaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(leftAvatarAnim, {
          toValue: 0,
          friction: 6,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.spring(rightAvatarAnim, {
          toValue: 0,
          friction: 6,
          tension: 50,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(pulseAnim, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Heart Throbbing Animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(matchPulseAnim, { toValue: 1.25, duration: 600, useNativeDriver: true }),
        Animated.timing(matchPulseAnim, { toValue: 1, duration: 600, useNativeDriver: true })
      ])
    ).start();
  }, []);

  const handleClose = (callback: () => void) => {
    Animated.parallel([
      Animated.timing(contentOpacityAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => callback());
  };

  const myImage = currentUser?.imageUrl || 'https://via.placeholder.com/150';
  const theirImage = matchedUser?.photos?.[0] || matchedUser?.imageUrl || 'https://via.placeholder.com/150';
  const theirName = matchedUser?.name?.split(' ')[0] || 'them';

  return (
    <Animated.View style={[s.container, { opacity: opacityAnim }]}>
      <BlurView intensity={30} tint="dark" style={s.matchOverlay}>
        
        {/* Background Floating Hearts/Stars */}
        <View style={[StyleSheet.absoluteFillObject, { zIndex: 0, overflow: 'hidden' }]}>
          <FloatingHeart delay={0} left={SCREEN_WIDTH * 0.1} />
          <FloatingHeart delay={1200} left={SCREEN_WIDTH * 0.3} />
          <FloatingHeart delay={600} left={SCREEN_WIDTH * 0.5} />
          <FloatingHeart delay={1800} left={SCREEN_WIDTH * 0.7} />
          <FloatingHeart delay={300} left={SCREEN_WIDTH * 0.85} />
          <FloatingHeart delay={2000} left={SCREEN_WIDTH * 0.2} />
          <FloatingHeart delay={900} left={SCREEN_WIDTH * 0.6} />
          <FloatingHeart delay={2500} left={SCREEN_WIDTH * 0.4} />
        </View>

        <Animated.View style={[s.matchCard, isSuperMatch && { borderColor: themeColor, shadowColor: themeColor, shadowOpacity: 0.6 }, { zIndex: 10, overflow: 'hidden' }]}>
          
          {/* Falling Flowers INSIDE the Card */}
          <View style={[StyleSheet.absoluteFillObject, { zIndex: 0, opacity: 0.5 }]} pointerEvents="none">
            <FallingDecoration delay={0} left={30} iconName={isSuperMatch ? "star-outline" : "flower-outline"} />
            <FallingDecoration delay={1200} left={80} iconName={isSuperMatch ? "star-outline" : "heart-outline"} />
            <FallingDecoration delay={600} left={150} iconName={isSuperMatch ? "star-outline" : "flower-outline"} />
            <FallingDecoration delay={1800} left={220} iconName="sparkles-outline" />
            <FallingDecoration delay={300} left={300} iconName={isSuperMatch ? "star-outline" : "flower-outline"} />
            <FallingDecoration delay={2000} left={60} iconName={isSuperMatch ? "star-outline" : "heart-outline"} />
            <FallingDecoration delay={900} left={180} iconName={isSuperMatch ? "star-outline" : "flower-outline"} />
            <FallingDecoration delay={2500} left={260} iconName={isSuperMatch ? "star-outline" : "heart-outline"} />
          </View>

          <Animated.Text style={[s.matchTitle, { color: themeColor, zIndex: 1, opacity: titleOpacityAnim, transform: [{ scale: titleScaleAnim }] }]}>{titleText}</Animated.Text>
          
          <View style={[s.matchAvatars, { zIndex: 1 }]}>
            <Animated.View style={{ transform: [{ translateX: leftAvatarAnim }] }}>
              <Image source={{ uri: myImage }} style={[s.matchAvatar, { borderColor: themeColor }]} />
            </Animated.View>
            
            <Animated.View style={[s.pulseContainer, { transform: [{ scale: pulseAnim }] }]}>
              <Ionicons name="pulse" size={36} color={themeColor} style={{ marginRight: -12, opacity: 0.8 }} />
              <Animated.View style={[s.matchHeartCircle, { backgroundColor: themeColor, transform: [{ scale: matchPulseAnim }] }]}>
                <Ionicons name={matchIcon as any} size={20} color={colors.white} />
              </Animated.View>
              <Ionicons name="pulse" size={36} color={themeColor} style={{ marginLeft: -12, transform: [{ scaleX: -1 }], opacity: 0.8 }} />
            </Animated.View>

            <Animated.View style={{ transform: [{ translateX: rightAvatarAnim }] }}>
              <Image source={{ uri: theirImage }} style={[s.matchAvatar, { borderColor: themeColor }]} />
            </Animated.View>
          </View>

          <Animated.View style={{ width: '100%', opacity: contentOpacityAnim }}>
            <Text style={s.matchSubtitle}>
              {subTitleText}
            </Text>

            <TouchableOpacity onPress={() => handleClose(onStartChat)} style={[s.matchSendBtn, { backgroundColor: themeColor }]}>
              <Text style={s.matchSendBtnText}>SEND MESSAGE</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={() => handleClose(onClose)} style={s.matchKeepBtn}>
              <Text style={s.matchKeepBtnText}>KEEP SWIPING</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </BlurView>
    </Animated.View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, width: Dimensions.get('window').width, height: Dimensions.get('window').height, zIndex: 9999 },
  matchOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  matchCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 32, width: '100%', maxWidth: 360, alignItems: 'center', elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, borderWidth: 1, borderColor: colors.borderLight },
  matchTitle: { fontSize: 42, fontWeight: '900', color: colors.primary, marginBottom: 32, fontStyle: 'italic', letterSpacing: -1, textAlign: 'center' },
  matchAvatars: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 32, position: 'relative', width: '100%' },
  matchAvatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 4 },
  pulseContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: -5, zIndex: 20 },
  matchHeartCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', zIndex: 30 },
  matchSubtitle: { fontSize: 16, color: colors.white, fontWeight: '600', marginBottom: 32, textAlign: 'center', lineHeight: 24, zIndex: 1 },
  matchSendBtn: { backgroundColor: colors.primary, width: '100%', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12, zIndex: 1 },
  matchSendBtnText: { color: colors.white, fontWeight: '900', letterSpacing: 2 },
  matchKeepBtn: { width: '100%', paddingVertical: 16, alignItems: 'center', backgroundColor: colors.surfaceContainer, borderRadius: 12, borderWidth: 1, borderColor: colors.borderLight, zIndex: 1 },
  matchKeepBtnText: { color: colors.onSurfaceVariant, fontWeight: '700', letterSpacing: 2 },
});
