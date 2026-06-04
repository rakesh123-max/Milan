import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

interface PremiumViewProps {
  onUpgradeSuccess: (packageName: string) => void;
}

export default function PremiumView({ onUpgradeSuccess }: PremiumViewProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const [isYearly, setIsYearly] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('');

  const pricingPlans = [
    {
      name: 'Classic',
      monthly: 2499,
      yearly: 1999,
      tagline: 'Essential tools for serious seekers.',
      features: [
        { text: 'Basic AI Matching', active: true },
        { text: 'Profile Verification', active: true },
        { text: '5 Deep Insights / week', active: true },
        { text: '24/7 Concierge Support', active: false },
        { text: 'Profile Analytics', active: false },
      ],
      featured: false,
    },
    {
      name: 'Elite',
      monthly: 7999,
      yearly: 6399,
      tagline: 'The gold standard in Marwadi matchmaking.',
      features: [
        { text: 'Elite AI Matching', active: true, highlighted: true },
        { text: 'Priority Verification', active: true, highlighted: true },
        { text: 'Unlimited Deep Insights', active: true, highlighted: true },
        { text: '24/7 Concierge Support', active: true, highlighted: true },
        { text: 'Profile Analytics', active: true, highlighted: true },
      ],
      featured: true,
    },
    {
      name: 'Gold',
      monthly: 4999,
      yearly: 3999,
      tagline: 'Advanced features for faster results.',
      features: [
        { text: 'Advanced AI Matching', active: true },
        { text: 'Standard Verification', active: true },
        { text: '25 Deep Insights / week', active: true },
        { text: 'Email Concierge', active: true },
        { text: 'Profile Analytics', active: false },
      ],
      featured: false,
    },
  ];

  const handleCheckout = (planName: string) => {
    setSelectedPlan(planName);
    setTimeout(() => {
      onUpgradeSuccess(planName);
      setSelectedPlan('');
    }, 2000);
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <View style={s.header}>
        <View style={s.iconBox}>
          <Ionicons name="star" size={32} color={colors.primary} />
        </View>
        <Text style={s.title}>Choose Your Journey</Text>
        <Text style={s.subtitle}>
          Elevate your search for a life partner with our premium circles, designed
          exclusively for the discerning Marwadi community.
        </Text>
      </View>

      <View style={s.toggleWrap}>
        <Text style={[s.toggleLabel, !isYearly ? { color: colors.white } : {}]}>Monthly</Text>
        <TouchableOpacity onPress={() => setIsYearly(!isYearly)} style={[s.toggleTrack, isYearly ? s.toggleTrackActive : s.toggleTrackInactive]}>
          <View style={[s.toggleThumb, isYearly ? { alignSelf: 'flex-end' } : { alignSelf: 'flex-start' }]} />
        </TouchableOpacity>
        <View style={s.yearlyLabelWrap}>
          <Text style={[s.toggleLabel, isYearly ? { color: colors.white } : {}]}>Yearly</Text>
          <View style={s.saveBadge}>
            <Text style={s.saveBadgeText}>SAVE 20%</Text>
          </View>
        </View>
      </View>

      <View style={s.plansWrap}>
        {pricingPlans.map((plan) => {
          const currentPrice = isYearly ? plan.yearly : plan.monthly;
          const loadingThisPlan = selectedPlan === plan.name;

          return (
            <View key={plan.name} style={[s.planCard, plan.featured ? s.planCardFeatured : s.planCardStandard]}>
              {plan.featured && (
                <View style={s.featuredBadge}>
                  <Text style={s.featuredBadgeText}>MOST POPULAR</Text>
                </View>
              )}

              <Text style={[s.planName, plan.featured && s.planNameFeatured]}>{plan.name}</Text>
              <Text style={s.planTagline}>{plan.tagline}</Text>

              <View style={s.priceWrap}>
                <Text style={s.priceAmount}>₹{currentPrice.toLocaleString('en-IN')}</Text>
                <Text style={s.priceSuffix}>/month</Text>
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
