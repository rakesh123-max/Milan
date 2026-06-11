import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useAppStore } from '../store';
import { supabase } from '../supabase';
import { Platform } from 'react-native';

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
  'hook_plus_monthly',
  'hook_premium_quarterly',
  'hook_premium_annual'
];

export default function PremiumView({ onUpgradeSuccess, onBack }: PremiumViewProps) {
  const colors = useTheme();
  const store = useAppStore();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const [isYearly, setIsYearly] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('');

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

  const pricingPlans = [
    {
      name: 'Plus',
      priceText: '₹199 / month',
      badge: '',
      tagline: 'Basic premium features.',
      features: [
        { text: 'Unlimited Likes', active: true },
        { text: '10 Stars per month', active: true },
        { text: '5 Rewinds per month', active: true },
        { text: 'Location Filter', active: true },
        { text: 'Premium Theme Pack', active: true },
        { text: 'Premium Badge', active: true },
      ],
      featured: false,
    },
    {
      name: 'Premium',
      priceText: '₹499 / 3 Months',
      badge: '🔥 MOST POPULAR',
      tagline: 'The gold standard in matchmaking.',
      features: [
        { text: 'Everything in Plus', active: true, highlighted: true },
        { text: '30 Stars per month', active: true, highlighted: true },
        { text: 'Unlimited Rewinds', active: true, highlighted: true },
        { text: 'Location Change', active: true, highlighted: true },
        { text: 'AI Chat Assistant', active: true, highlighted: true },
        { text: 'AI Conversation Starters', active: true, highlighted: true },
        { text: 'Visibility Score Boost', active: true, highlighted: true },
        { text: 'Premium Theme Pack', active: true, highlighted: true },
        { text: 'Premium Badge', active: true, highlighted: true },
      ],
      featured: true,
    },
    {
      name: 'Premium Annual',
      priceText: '₹1499 / year',
      badge: '👑 BEST VALUE',
      tagline: 'Maximum value and features.',
      features: [
        { text: 'Everything in Premium', active: true },
        { text: '50 Stars per month', active: true },
        { text: 'Increased Visibility Boosts', active: true },
        { text: 'Exclusive Theme Pack', active: true },
        { text: 'Early Access Features', active: true },
        { text: 'Premium Annual Badge', active: true },
      ],
      featured: false,
    },
  ];

  const handleCheckout = (planName: string) => {
    let planType = '';
    let priceText = '';
    
    const isMobile = Platform.OS === 'android' || Platform.OS === 'ios';

    if (planName === 'Plus') { 
      planType = isMobile ? 'hook_plus_monthly' : 'plus_monthly'; 
      priceText = '₹199'; 
    }
    if (planName === 'Premium') { 
      planType = isMobile ? 'hook_premium_quarterly' : 'premium_quarterly'; 
      priceText = '₹499'; 
    }
    if (planName === 'Premium Annual') { 
      planType = isMobile ? 'hook_premium_annual' : 'premium_annual'; 
      priceText = '₹1499'; 
    }

    store.setCheckoutItem({
      planType,
      priceText,
      planName: `${planName} Plan`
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
        <Text style={s.title}>Choose Your Journey</Text>
        <Text style={s.subtitle}>
          Elevate your search for a life partner with our premium circles, designed
          exclusively for the discerning Marwadi community.
        </Text>
      </View>

      <TouchableOpacity 
        style={s.starStoreBanner} 
        onPress={() => store.setActiveView('starStore')}
      >
        <Ionicons name="star" size={24} color="#FFD700" />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={s.starStoreTitle}>Need more Priority Stars?</Text>
          <Text style={s.starStoreSubtitle}>Buy extra stars without upgrading your plan.</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color={colors.onSurfaceVariant} />
      </TouchableOpacity>

      <View style={s.plansWrap}>
        {pricingPlans.map((plan) => {
          const loadingThisPlan = selectedPlan === plan.name;

          return (
            <View key={plan.name} style={[s.planCard, plan.featured ? s.planCardFeatured : s.planCardStandard]}>
              {plan.badge ? (
                <View style={s.featuredBadge}>
                  <Text style={s.featuredBadgeText}>{plan.badge}</Text>
                </View>
              ) : null}

              <Text style={[s.planName, plan.featured && s.planNameFeatured]}>{plan.name}</Text>
              <Text style={s.planTagline}>{plan.tagline}</Text>

              <View style={s.priceWrap}>
                <Text style={s.priceAmount}>{plan.priceText}</Text>
              </View>

              <View style={s.featuresWrap}>
                {plan.features.map((feature, fIdx) => (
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
                onPress={() => handleCheckout(plan.name)}
                style={[s.btn, plan.featured ? s.btnPrimary : s.btnStandard, !!selectedPlan && { opacity: 0.5 }]}
              >
                {loadingThisPlan ? (
                  <ActivityIndicator color={plan.featured ? colors.white : colors.primary} />
                ) : (
                  <Text style={[s.btnText, plan.featured ? s.btnTextPrimary : s.btnTextStandard]}>
                    {plan.featured ? 'UPGRADE NOW' : 'GET STARTED'}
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
