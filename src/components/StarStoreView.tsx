import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated } from 'react-native';
import { useTheme } from '../theme';
import { useAppStore } from '../store';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../supabase';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

export function StarStoreView() {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const balance = store.currentUser?.starBalance || 0;

  const starPacks = [
    { amount: 5, price: '₹49', id: 'star_5' },
    { amount: 10, price: '₹89', id: 'star_10' },
    { amount: 20, price: '₹169', id: 'star_20', popular: true },
    { amount: 50, price: '₹399', id: 'star_50', bestValue: true },
  ];

  const [isPurchasing, setIsPurchasing] = React.useState('');

  const handlePurchase = (packId: string) => {
    let priceText = '';
    let planName = '';
    const isMobile = Platform.OS === 'android' || Platform.OS === 'ios';

    if (packId === 'star_5') { priceText = '₹49'; planName = '5 Stars Pack'; }
    if (packId === 'star_10') { priceText = '₹89'; planName = '10 Stars Pack'; }
    if (packId === 'star_20') { priceText = '₹169'; planName = '20 Stars Pack'; }
    if (packId === 'star_50') { priceText = '₹399'; planName = '50 Stars Pack'; }

    const mappedPackId = isMobile ? `hook_${packId}` : packId;

    store.setCheckoutItem({
      planType: mappedPackId,
      priceText,
      planName
    });
    store.setActiveView('checkout');
  };


  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => store.setActiveView('discover')} style={s.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Star Store</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={s.content}>
        <View style={s.balanceCard}>
          <Ionicons name="star" size={48} color={colors.warning} />
          <Text style={s.balanceText}>{balance}</Text>
          <Text style={s.balanceLabel}>Current Balance</Text>
          <Text style={s.balanceDesc}>Use stars to Super Like profiles and get up to 3x more matches.</Text>
        </View>

        <Text style={s.sectionTitle}>Get More Stars</Text>

        <View style={s.packsGrid}>
          {starPacks.map((pack) => (
            <TouchableOpacity key={pack.id} style={[s.packCard, pack.popular && s.packCardPopular, pack.bestValue && s.packCardBest]} onPress={() => handlePurchase(pack.id)}>
              {pack.popular && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>MOST POPULAR</Text>
                </View>
              )}
              {pack.bestValue && (
                <View style={[s.badge, { backgroundColor: colors.tertiary }]}>
                  <Text style={s.badgeText}>BEST VALUE</Text>
                </View>
              )}
              <Ionicons name="star" size={32} color={colors.warning} style={{ marginBottom: 16 }} />
              <Text style={s.packAmount}>{pack.amount}</Text>
              <Text style={s.packLabel}>Stars</Text>
              <View style={s.priceBtn}>
                <Text style={s.priceText}>{pack.price}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.white },
  content: { padding: 24 },
  balanceCard: { backgroundColor: colors.surfaceContainer, padding: 32, borderRadius: 24, alignItems: 'center', marginBottom: 32, borderWidth: 1, borderColor: colors.border },
  balanceText: { fontSize: 48, fontWeight: '900', color: colors.white, marginVertical: 8 },
  balanceLabel: { fontSize: 16, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 2, marginBottom: 12 },
  balanceDesc: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.white, letterSpacing: 2, marginBottom: 16 },
  packsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  packCard: { width: '47%', backgroundColor: colors.surface, padding: 20, borderRadius: 20, alignItems: 'center', borderWidth: 2, borderColor: colors.border, position: 'relative' },
  packCardPopular: { borderColor: colors.primary },
  packCardBest: { borderColor: colors.tertiary },
  badge: { position: 'absolute', top: -12, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9999, zIndex: 10 },
  badgeText: { fontSize: 10, fontWeight: '800', color: colors.staticWhite, letterSpacing: 1 },
  packAmount: { fontSize: 32, fontWeight: '900', color: colors.white },
  packLabel: { fontSize: 14, fontWeight: '700', color: colors.onSurfaceVariant, marginBottom: 16 },
  priceBtn: { width: '100%', backgroundColor: colors.surfaceContainerHigh, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  priceText: { fontSize: 16, fontWeight: '800', color: colors.white },
});
