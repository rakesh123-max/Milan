import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useAppStore } from '../store';
import { supabase } from '../supabase';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

let IAP: any = null;
if (Platform.OS !== 'web') {
  try {
    IAP = require('react-native-iap');
  } catch (e) {
    console.warn('react-native-iap not found. Billing features will be disabled.');
  }
}

interface PremiumViewProps {
  onUpgradeSuccess: (packageName: string) => void;
  onBack?: () => void;
}

const GOOGLE_PRODUCT_IDS = [
  'Milan_plus_monthly',
  'Milan_premium_quarterly',
  'Milan_premium_annual'
];

export default function PremiumView({ onUpgradeSuccess, onBack }: PremiumViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const store = useAppStore();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const [isYearly, setIsYearly] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('');

  const currentUser = useAppStore((s: any) => s.currentUser);
  const appConfig = useAppStore((s: any) => s.appConfig);
  
  const discountPercent = (currentUser?.gender?.toLowerCase() === 'female' && appConfig?.dynamic_discounts?.women_discount_percent) 
    ? appConfig.dynamic_discounts.women_discount_percent 
    : 0;

  React.useEffect(() => {
    if (IAP && (Platform.OS === 'android' || Platform.OS === 'ios')) {
      const initIAP = async () => {
        try {
          await IAP.initConnection();
          if (Platform.OS === 'android') {
            await IAP.flushFailedPurchasesCachedAsPendingAndroid();
          }
        } catch (e) {
          console.warn('IAP connect failed:', e);
        }
      };
      initIAP();
      return () => {
        IAP.endConnection();
      };
    }
  }, []);

  const handleCheckout = (plan: any, finalPrice: number) => {
    store.setCheckoutItem({
      planType: plan.plan_key,
      priceText: `₹${finalPrice}`,
      planName: plan.name,
      basePrice: plan.price,
      discountPercent: discountPercent
    });
    store.setActiveView('checkout');
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <View style={s.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={{ position: 'absolute', top: 0, left: -10, padding: 8 }}>
            <Ionicons name="arrow-back" size={28} color={colors.white} />
          </TouchableOpacity>
        )}
        <View style={s.iconBox}>
          <Ionicons name="star" size={32} color={colors.primary} />
        </View>
        <Text style={s.title}>{t('premium.title', 'Choose Your Journey')}</Text>
        <Text style={s.subtitle}>
          {t('premium.subtitle', 'Elevate your search for a life partner with our premium circles, designed exclusively for the discerning Marwadi community.')}
        </Text>
      </View>

      <TouchableOpacity
        style={s.starStoreBanner}
        onPress={() => store.setActiveView('starStore')}
      >
        <Ionicons name="star" size={24} color="#FFD700" />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={s.starStoreTitle}>{t('premium.starStore.title', 'Need more Priority Stars?')}</Text>
          <Text style={s.starStoreSubtitle}>{t('premium.starStore.subtitle', 'Buy extra stars without upgrading your plan.')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color={colors.onSurfaceVariant} />
      </TouchableOpacity>

      <View style={s.plansWrap}>
        {store.subscriptionPlans.filter(p => p.is_active).map((plan) => {
          const loadingThisPlan = selectedPlan === plan.plan_key;
          const features = Array.isArray(plan.features) ? plan.features : [];
          const finalPrice = Math.round(plan.price * (1 - discountPercent / 100));

          return (
            <View key={plan.plan_key} style={[s.planCard, plan.is_popular ? s.planCardFeatured : s.planCardStandard]}>
              {plan.offer_title ? (
                <View style={s.featuredBadge}>
                  <Text style={s.featuredBadgeText}>{plan.offer_title}</Text>
                </View>
              ) : null}

              <Text style={[s.planName, plan.is_popular && s.planNameFeatured]}>{plan.name}</Text>
              <Text style={s.planTagline}>{plan.description}</Text>

              <View style={s.priceWrap}>
                <Text style={s.priceAmount}>₹{finalPrice} / {plan.billing_cycle}</Text>
                {(plan.original_price || discountPercent > 0) ? (
                  <Text style={{ fontSize: 14, color: colors.onSurfaceVariant, textDecorationLine: 'line-through', marginLeft: 8 }}>
                    ₹{plan.original_price || plan.price}
                  </Text>
                ) : null}
              </View>

              <View style={s.featuresWrap}>
                {features.map((feature: any, fIdx: number) => (
                  <View key={fIdx} style={[s.featureItem, !feature.active && { opacity: 0.3 }]}>
                    <Ionicons
                      name={feature.active ? "checkmark-circle" : "close-circle"}
                      size={20}
                      color={!feature.active ? colors.onSurfaceVariant : feature.highlighted ? colors.primary : 'rgba(255,126,95,0.75)'}
                      style={{ marginRight: 12 }}
                    />
                    <Text style={[s.featureText, feature.highlighted ? { color: colors.primary, fontWeight: '700' } : {}]}>
                      {feature.text}
                    </Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                disabled={!!selectedPlan}
                onPress={() => {
                  setSelectedPlan(plan.plan_key);
                  handleCheckout(plan, finalPrice);
                  setTimeout(() => setSelectedPlan(''), 500);
                }}
                style={[s.btn, plan.is_popular ? s.btnPrimary : s.btnStandard, !!selectedPlan && { opacity: 0.5 }]}
              >
                {loadingThisPlan ? (
                  <ActivityIndicator color={plan.is_popular ? colors.white : colors.primary} />
                ) : (
                  <Text style={[s.btnText, plan.is_popular ? s.btnTextPrimary : s.btnTextStandard]}>
                    {t('premium.selectPlan', 'Select')} {plan.name}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 100, alignItems: 'center' },
  header: { alignItems: 'center', marginBottom: 40, marginTop: 24, maxWidth: 400 },
  iconBox: { width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(255,126,95,0.1)', borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  title: { fontSize: 32, fontWeight: '900', color: colors.white, marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22 },
  toggleWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 48 },
  toggleLabel: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant },
  toggleTrack: { width: 56, height: 28, borderRadius: 14, padding: 4, justifyContent: 'center', marginHorizontal: 16 },
  toggleTrackActive: { backgroundColor: colors.primary },
  toggleTrackInactive: { backgroundColor: colors.surfaceContainerHigh },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white, elevation: 2 },
  yearlyLabelWrap: { flexDirection: 'row', alignItems: 'center' },
  saveBadge: { backgroundColor: 'rgba(255,126,95,0.2)', borderWidth: 1, borderColor: 'rgba(255,126,95,0.3)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, marginLeft: 8 },
  saveBadgeText: { color: colors.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  starStoreBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, padding: 16, borderRadius: 20, width: '100%', maxWidth: 400, marginBottom: 32, borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.3)' },
  starStoreTitle: { color: colors.white, fontSize: 16, fontWeight: '800' },
  starStoreSubtitle: { color: colors.onSurfaceVariant, fontSize: 12, marginTop: 2 },
  plansWrap: { width: '100%', maxWidth: 400, gap: 24 },
  planCard: { borderRadius: 24, padding: 28, borderWidth: 1, position: 'relative' },
  planCardStandard: { backgroundColor: colors.surface, borderColor: 'rgba(0,0,0,0.05)' },
  planCardFeatured: { backgroundColor: colors.surfaceContainer, borderColor: colors.primary },
  featuredBadge: { position: 'absolute', top: -12, alignSelf: 'center', backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 9999, elevation: 4 },
  featuredBadgeText: { color: colors.white, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  planName: { fontSize: 24, fontWeight: '900', color: colors.white, marginBottom: 8 },
  planNameFeatured: { color: colors.primary },
  planTagline: { fontSize: 12, color: colors.onSurfaceVariant, fontWeight: '500', minHeight: 40, lineHeight: 18 },
  priceWrap: { flexDirection: 'row', alignItems: 'baseline', marginTop: 24, marginBottom: 32, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.1)' },
  priceAmount: { fontSize: 36, fontWeight: '900', color: colors.white },
  priceSuffix: { fontSize: 12, color: colors.onSurfaceVariant, fontWeight: '600', marginLeft: 4 },
  featuresWrap: { marginBottom: 32, gap: 16 },
  featureItem: { flexDirection: 'row', alignItems: 'flex-start' },
  featureText: { fontSize: 13, color: colors.onSurfaceVariant, fontWeight: '600', flex: 1, marginTop: 2 },
  btn: { width: '100%', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  btnStandard: { backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  btnPrimary: { backgroundColor: colors.primary },
  btnText: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  btnTextStandard: { color: colors.white },
  btnTextPrimary: { color: colors.white },
});
