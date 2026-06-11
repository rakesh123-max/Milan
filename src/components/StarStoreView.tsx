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

  const [isPurchasing, setIsPurchasing] = React.useState('');

  const handlePurchase = (pack: any) => {
    const isMobile = Platform.OS === 'android' || Platform.OS === 'ios';
    const mappedPackId = isMobile ? `Milan_star_${pack.stars}` : `star_${pack.stars}`;

    store.setCheckoutItem({
      planType: mappedPackId,
      priceText: `₹${pack.price}`,
      planName: pack.name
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
          {store.starPackages.filter(p => p.is_active).map((pack) => {
            const isPopular = pack.offer_title?.toLowerCase().includes('popular');
            const isBestValue = pack.offer_title?.toLowerCase().includes('best');

            return (
              <TouchableOpacity 
                key={pack.id} 
                style={[s.packCard, isPopular && s.packCardPopular, isBestValue && s.packCardBest]} 
                onPress={() => handlePurchase(pack)}
              >
                {pack.offer_title && (
                  <View style={[s.badge, isBestValue && { backgroundColor: colors.tertiary }]}>
                    <Text style={s.badgeText}>{pack.offer_title}</Text>
                  </View>
                )}
                
                <Ionicons name="star" size={32} color={colors.warning} style={{ marginBottom: 16 }} />
                <Text style={s.packAmount}>{pack.stars}</Text>
                <Text style={s.packLabel}>Stars</Text>
                
                <View style={s.priceBtn}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={s.priceText}>₹{pack.price}</Text>
                    {pack.original_price && (
                      <Text style={{ fontSize: 10, color: colors.onSurfaceVariant, textDecorationLine: 'line-through' }}>
                        ₹{pack.original_price}
                      </Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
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
