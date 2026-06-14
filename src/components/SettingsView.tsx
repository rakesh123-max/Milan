import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, LayoutAnimation, UIManager, Platform, StyleSheet, Switch, Linking, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store';
import { useTheme } from '../theme';
import { supabase } from '../supabase';
import { trackAccountDeletionRequested } from '../analytics';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

let IAP: any = null;
if (Platform.OS !== 'web') {
  try {
    IAP = require('react-native-iap');
  } catch (e) {
    // console.warn('react-native-iap not found.');
  }
}

// Enable layout animation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function SettingsView() {
  const { t } = useTranslation();
  const store = useAppStore();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const sUser = store.supabaseUser;
  const kycStatus = store.currentUser?.verificationStatus || 'pending';
  const isUpgraded = store.isUpgraded;

  const { currentUser, logout } = store;

  const [expandedFAQIdx, setExpandedFAQIdx] = useState<number | null>(null);
  const [devTaps, setDevTaps] = useState(0);
  const [showDevMenu, setShowDevMenu] = useState(false);

  // Deletion Modal State
  const [showDeletionModal, setShowDeletionModal] = useState(false);
  const [deletionReason, setDeletionReason] = useState<string>('');
  const [deletionComment, setDeletionComment] = useState<string>('');
  const [isSubmittingDeletion, setIsSubmittingDeletion] = useState(false);

  const deletionReasons = [
    'Found Partner',
    'Privacy Concerns',
    'Too Many Notifications',
    'Not Useful',
    'Other'
  ];

  const handleDeletionSubmit = async () => {
    if (!deletionReason) {
      store.triggerToast("Please select a reason.");
      return;
    }
    if (!sUser) return;

    setIsSubmittingDeletion(true);
    try {
      const { error } = await supabase.from('account_deletion_requests').insert({
        user_id: sUser.id,
        reason: deletionReason,
        comment: deletionComment
      });

      if (error) throw error;

      trackAccountDeletionRequested(deletionReason);
      store.triggerToast("Deletion request submitted. We will process it shortly.");
      setShowDeletionModal(false);
      setDeletionReason('');
      setDeletionComment('');
    } catch (err: any) {
      store.triggerToast(err.message || "Failed to submit request.");
    } finally {
      setIsSubmittingDeletion(false);
    }
  };

  const handleRestorePurchases = async () => {
    if (Platform.OS === 'web' || !IAP) {
      if (!IAP && Platform.OS !== 'web') store.triggerToast("Restore not available in this environment.");
      return;
    }
    try {
      await IAP.initConnection();
      const results = await IAP.getAvailablePurchases();

      if (results && results.length > 0) {
        let restoredCount = 0;
        for (const purchase of results) {
          // Verify and activate each past purchase
          await supabase.functions.invoke('verify-google-purchase', {
            body: {
              purchaseToken: Platform.OS === 'android' ? purchase.purchaseToken : purchase.transactionId,
              productId: purchase.productId,
              userId: sUser?.id
            }
          });
          restoredCount++;
        }
        if (restoredCount > 0) {
          await store.handleAuthChange(store.supabaseUser);
          store.triggerToast(`Restored ${restoredCount} purchases.`);
        } else {
          store.triggerToast("No new purchases to restore.");
        }
      } else {
        store.triggerToast("No previous purchases found.");
      }
    } catch (e) {
      console.error('Restore failed:', e);
      store.triggerToast("Failed to restore purchases.");
    } finally {
      IAP.endConnection();
    }
  };

  const toggleFAQ = (idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedFAQIdx(expandedFAQIdx === idx ? null : idx);
  };

  const faqs = [
    {
      q: "Is my personal information kept secure?",
      a: "Yes. Milan enforces strict Row Level Security (RLS) policies on your Supabase Postgres database. Sensitive details like phone numbers and email addresses are encrypted, visible only to yourself, and never shared with other matches."
    },
    {
      q: "How are uploaded verification IDs handled?",
      a: "Verification documents are uploaded directly to a private, non-public storage bucket. They are manually reviewed and audited by Milan administrators to verify identity and are strictly hidden from all other users and discovery feeds."
    },
    {
      q: "What community rules must I follow?",
      a: "All users must be strictly 18 years of age or older. We maintain a zero-tolerance policy against cyberbullying, harassment, fake details, and profile impersonation. Violators are permanently suspended."
    },
    {
      q: "How do I request complete account deletion?",
      a: "Under GDPR and DPDP compliance rules, you can initiate a complete profile purge by clicking 'Request Data Purge' or contacting support. All matches, messages, photos, and ID documents will be completely wiped from our databases within 30 days."
    }
  ];

  const getKYCBadgeStyle = (status: string) => {
    switch (status) {
      case 'approved': return { backgroundColor: 'rgba(74, 222, 128, 0.15)', borderColor: '#4ADE80' };
      case 'pending': return { backgroundColor: 'rgba(251, 191, 36, 0.15)', borderColor: '#FBBF24' };
      case 'rejected': return { backgroundColor: 'rgba(255, 100, 100, 0.15)', borderColor: '#FF6464' };
      default: return { backgroundColor: 'rgba(0,0,0, 0.1)', borderColor: 'rgba(0,0,0, 0.2)' };
    }
  };

  const getKYCTextStyle = (status: string) => {
    switch (status) {
      case 'approved': return { color: '#4ADE80' };
      case 'pending': return { color: '#FBBF24' };
      case 'rejected': return { color: '#FF6464' };
      default: return { color: colors.white };
    }
  };

  const getKYCStatusText = (status: string) => {
    switch (status) {
      case 'approved': return 'Verified Professional (KYC Approved)';
      case 'pending': return 'Review In Progress (KYC Pending)';
      case 'rejected': return 'Verification Declined (KYC Rejected)';
      default: return 'Incomplete Profile Setup';
    }
  };

  const getKYCIconColor = (status: string) => {
    switch (status) {
      case 'approved': return '#4ADE80';
      case 'pending': return '#FBBF24';
      case 'rejected': return '#FF6464';
      default: return colors.white;
    }
  }

  const getKYCIcon = (status: string) => {
    switch (status) {
      case 'approved': return 'checkmark-circle';
      case 'pending': return 'time';
      case 'rejected': return 'close-circle';
      default: return 'help-circle';
    }
  };

  return (
    <View style={s.container}>
      {/* Deletion Request Modal */}
      <Modal visible={showDeletionModal} transparent animationType="slide" onRequestClose={() => setShowDeletionModal(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <Text style={s.modalTitle}>{t('settings.deleteModal.title', 'Request Account Deletion')}</Text>
              <TouchableOpacity onPress={() => setShowDeletionModal(false)}>
                <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <Text style={s.modalSub}>
              {t('settings.deleteModal.subtitle', 'Please select a reason for your request. This will completely wipe your profile, photos, matches, and messages.')}
            </Text>

            <View style={{ marginBottom: 16 }}>
              {deletionReasons.map(reason => (
                <TouchableOpacity
                  key={reason}
                  onPress={() => setDeletionReason(reason)}
                  style={[s.reasonBtn, deletionReason === reason && s.reasonBtnActive]}
                >
                  <Text style={[s.reasonBtnText, deletionReason === reason && s.reasonBtnTextActive]}>{reason}</Text>
                  {deletionReason === reason && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={s.commentInput}
              placeholder="Additional comments (optional)"
              placeholderTextColor={colors.onSurfaceVariant}
              value={deletionComment}
              onChangeText={setDeletionComment}
              multiline
              maxLength={200}
            />

            <TouchableOpacity
              onPress={handleDeletionSubmit}
              disabled={isSubmittingDeletion}
              style={[s.submitBtn, (!deletionReason || isSubmittingDeletion) && { opacity: 0.5 }]}
            >
              <Text style={s.submitBtnText}>{isSubmittingDeletion ? t('common.submitting', 'SUBMITTING...') : t('settings.deleteModal.submit', 'SUBMIT REQUEST')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={s.scrollContent}>

        {/* Header Title */}
        <View style={s.headerWrap}>
          <Text style={s.headerTitle}>{t('settings.title', 'App Settings')}</Text>
          <Text style={s.headerSub}>{t('settings.subtitle', 'Manage your profile, theme, and legal options')}</Text>
        </View>

        {/* 1. Profile Block */}
        <View style={s.cardProfile}>
          <View style={s.avatarWrap}>
            {currentUser?.imageUrl ? (
              <Image source={{ uri: currentUser.imageUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
            ) : (
              <Text style={s.avatarLetter}>{currentUser?.name ? currentUser.name.charAt(0) : 'U'}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={s.profileName} numberOfLines={1}>{currentUser?.name || 'User Profile'}</Text>
              {currentUser?.isVerified && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}
            </View>
            <Text style={s.profileEmail} numberOfLines={1}>{(currentUser as any)?.email || 'Registered User'}</Text>
          </View>
        </View>

        {/* 2. Theme Selection Card */}
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={s.iconBox}>
              <Ionicons name="color-palette" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={s.cardTitle}>Interface Theme</Text>
              <Text style={s.cardSubtitle}>Customize your app experience</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
            {[
              { id: 'light', name: 'Light', color: '#f3f4f6' },
              { id: 'dark', name: 'Dark', color: '#1a1a1c' },
              { id: 'royalGold', name: 'Royal Gold', color: '#FFD700', premium: true },
              { id: 'midnightBlue', name: 'Midnight', color: '#3b82f6', premium: true },
              { id: 'emeraldGreen', name: 'Emerald', color: '#10b981', premium: true },
              { id: 'platinumSilver', name: 'Platinum', color: '#e5e7eb', premium: true },
            ].map(themeOpt => (
              <TouchableOpacity
                key={themeOpt.id}
                onPress={() => {
                  if (themeOpt.premium && (store.currentUser?.premiumPlanType === 'free')) {
                    store.triggerToast(`${themeOpt.name} is a Premium theme!`);
                    store.setActiveView('premium');
                    return;
                  }
                  store.setTheme(themeOpt.id as any);
                }}
                style={[
                  { padding: 12, borderRadius: 12, borderWidth: 2, borderColor: store.theme === themeOpt.id ? colors.primary : colors.border, width: '48%', alignItems: 'center' },
                  themeOpt.premium && { backgroundColor: 'rgba(255,215,0,0.05)' }
                ]}
              >
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: themeOpt.color, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' }} />
                <Text style={{ color: colors.white, fontWeight: '600', fontSize: 12 }}>{themeOpt.name}</Text>
                {themeOpt.premium && <Ionicons name="star" size={10} color="#FFD700" style={{ position: 'absolute', top: 8, right: 8 }} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 2.5 Language Selection Card */}
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={s.iconBox}>
              <Ionicons name="language" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={s.cardTitle}>{t('settings.languageTitle', 'Language')}</Text>
              <Text style={s.cardSubtitle}>{t('settings.languageSubtitle', 'Choose your preferred language')}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
            <TouchableOpacity
              onPress={() => i18n.changeLanguage('en')}
              style={[
                { padding: 12, borderRadius: 12, borderWidth: 2, borderColor: i18n.language === 'en' ? colors.primary : colors.border, width: '48%', alignItems: 'center' },
              ]}
            >
              <Text style={{ color: colors.white, fontWeight: '600', fontSize: 14 }}>English</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => i18n.changeLanguage('hi')}
              style={[
                { padding: 12, borderRadius: 12, borderWidth: 2, borderColor: i18n.language === 'hi' ? colors.primary : colors.border, width: '48%', alignItems: 'center' },
              ]}
            >
              <Text style={{ color: colors.white, fontWeight: '600', fontSize: 14 }}>हिंदी</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. KYC Status Card */}
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={s.iconBox}>
              <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={s.cardTitle}>{t('settings.kyc.title', 'KYC Verification Status')}</Text>
              <Text style={s.cardSubtitle}>{t('settings.kyc.subtitle', 'Government identity safety check')}</Text>
            </View>
          </View>

          <View style={[s.kycBadge, getKYCBadgeStyle(kycStatus)]}>
            <Ionicons name={getKYCIcon(kycStatus) as any} size={20} color={getKYCIconColor(kycStatus)} style={{ marginRight: 12, marginTop: 4 }} />
            <View style={{ flex: 1 }}>
              <Text style={[s.kycBadgeTitle, getKYCTextStyle(kycStatus)]}>{getKYCStatusText(kycStatus)}</Text>
              <Text style={s.kycBadgeDesc}>
                {kycStatus === 'approved' ? 'Your identity has been fully verified by our safety audits. You now have complete access to the discover feed.' :
                  kycStatus === 'pending' ? 'Our admins are currently checking your government ID and live selfie. This manually takes between 1-6 hours.' :
                    kycStatus === 'rejected' ? 'Verification was declined. Please check that your documents are clear and match your live photo.' :
                      'Complete your onboarding setup to upload ID verification and enter discover matchmaking.'}
              </Text>
            </View>
          </View>
        </View>

        {/* 4. Premium Circle Status */}
        <View style={s.card}>
          <View style={s.cardRowBetween}>
            <View style={s.cardRowLeft}>
              <View style={s.iconBox}>
                <Ionicons name="star" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={s.cardTitle}>{t('settings.premium.title', 'Premium Circles')}</Text>
                <Text style={s.cardSubtitle}>{isUpgraded ? t('settings.premium.upgraded', 'Upgraded Member') : t('settings.premium.standard', 'Standard Circle')}</Text>
              </View>
            </View>

            {isUpgraded ? (
              <View style={s.premiumBadgeActive}>
                <Text style={s.premiumBadgeActiveText}>ACTIVE</Text>
              </View>
            ) : (
              <TouchableOpacity onPress={() => store.setActiveView('premium')} style={s.premiumBadgeBtn}>
                <Text style={s.premiumBadgeBtnText}>{t('settings.premium.upgradeBtn', 'UPGRADE')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {Platform.OS !== 'web' && (
            <TouchableOpacity
              onPress={handleRestorePurchases}
              style={{ marginTop: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.borderLight, alignItems: 'center' }}
            >
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>RESTORE PURCHASES</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 5. FAQs Accordion */}
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Ionicons name="help-circle" size={16} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={s.sectionTitle}>{t('settings.faqs.title', 'FAQS')}</Text>
          </View>

          <View>
            {faqs.map((faq, idx) => {
              const isExpanded = expandedFAQIdx === idx;
              return (
                <View key={idx} style={s.faqItem}>
                  <TouchableOpacity onPress={() => toggleFAQ(idx)} style={s.faqQuestion}>
                    <Text style={s.faqQuestionText}>{faq.q}</Text>
                    <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={16} color={colors.onSurfaceVariant} />
                  </TouchableOpacity>
                  {isExpanded && (
                    <View style={s.faqAnswer}>
                      <Text style={s.faqAnswerText}>{faq.a}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* 6. Contact and Feedback */}
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Ionicons name="headset" size={16} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={s.sectionTitle}>{t('settings.help.title', 'HELP & FEEDBACK')}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity onPress={() => {
              Linking.openURL('mailto:support@Milan.koncs.com?subject=Milan%20Support%20Request');
            }} style={s.actionBox}>
              <Ionicons name="mail" size={24} color={colors.primary} style={{ marginBottom: 8 }} />
              <Text style={s.actionBoxText}>{t('settings.help.contact', 'Contact Support')}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => store.setActiveView('feedback')} style={s.actionBox}>
              <Ionicons name="chatbubbles" size={24} color={colors.primary} style={{ marginBottom: 8 }} />
              <Text style={s.actionBoxText}>{t('settings.help.feedback', 'Send Feedback')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 7. Legal Options */}
        <View style={s.card}>
          <TouchableOpacity onPress={() => store.setActiveView('privacyPolicy')} style={s.legalRow}>
            <Text style={s.legalText}>{t('settings.legal.privacy', 'Review Privacy Policy')}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => store.setActiveView('termsOfService')} style={s.legalRow}>
            <Text style={s.legalText}>{t('settings.legal.terms', 'Review Terms of Service')}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowDeletionModal(true)} style={[s.legalRow, { borderBottomWidth: 0, marginTop: 8 }]}>
            <Text style={s.legalTextDanger}>{t('settings.legal.delete', 'Request Complete Data Purge (GDPR)')}</Text>
            <Ionicons name="trash" size={16} color={colors.error} />
          </TouchableOpacity>
        </View>

        {/* 8. Version Details */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => {
            const newTaps = devTaps + 1;
            setDevTaps(newTaps);
            if (newTaps >= 5) {
              setShowDevMenu(true);
              store.triggerToast("Developer tools unlocked");
            }
          }}
          style={s.versionWrap}
        >
          <Text style={s.versionText}>Milan Matchmaking • v1.0.0 (Build 240)</Text>
        </TouchableOpacity>

        {/* 8.5 Developer Menu (Hidden) */}
        {showDevMenu && (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <Ionicons name="bug" size={16} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={s.sectionTitle}>{t('settings.developer.title', 'DEVELOPER TOOLS')}</Text>
            </View>
            <TouchableOpacity onPress={store.clearSwipes} style={[s.logoutBtn, { borderColor: colors.primary, backgroundColor: 'rgba(255, 126, 95, 0.1)', marginBottom: 8 }]}>
              <Ionicons name="refresh" size={20} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={[s.logoutBtnText, { color: colors.primary }]}>{t('settings.developer.clearSwipes', 'CLEAR SWIPES & RESET FEED')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={async () => {
              if (store.supabaseUser) {
                await supabase.from('users').update({ has_seen_tutorial: false }).eq('id', store.supabaseUser.id);
                store.triggerToast('Tutorial reset. Go to Discover to view it.');
                useAppStore.setState((s: any) => ({ currentUser: { ...s.currentUser, hasSeenTutorial: false } }));
                store.setActiveView('discover');
              }
            }} style={[s.logoutBtn, { borderColor: colors.primary, backgroundColor: 'rgba(255, 126, 95, 0.1)', marginBottom: 0 }]}>
              <Ionicons name="school" size={20} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={[s.logoutBtnText, { color: colors.primary }]}>RESET & VIEW TUTORIAL</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 9. Logout */}
        <TouchableOpacity onPress={logout} style={s.logoutBtn}>
          <Ionicons name="log-out" size={20} color={colors.error} style={{ marginRight: 8 }} />
          <Text style={s.logoutBtnText}>{t('settings.logout', 'EXIT APP / LOGOUT')}</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: 16, paddingBottom: 100 },
  headerWrap: { alignItems: 'center', marginVertical: 24 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: colors.white, letterSpacing: -0.5 },
  headerSub: { fontSize: 12, color: colors.onSurfaceVariant, fontWeight: '500', marginTop: 4 },
  cardProfile: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, marginBottom: 20, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.borderLight },
  avatarWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryContainer, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,126,95,0.2)', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  avatarLetter: { color: colors.primary, fontSize: 20, fontWeight: '700' },
  profileName: { fontSize: 16, fontWeight: '700', color: colors.white, marginRight: 4 },
  profileEmail: { fontSize: 12, color: colors.onSurfaceVariant, fontWeight: '500', marginTop: 4 },
  cardRow: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: colors.borderLight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardRowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 16 },
  iconBox: { width: 40, height: 40, borderRadius: 16, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,126,95,0.15)', marginRight: 12 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.white, letterSpacing: 0.5 },
  cardSubtitle: { fontSize: 10, color: colors.onSurfaceVariant, fontWeight: '500', marginTop: 4 },
  toggleBtn: { width: 56, height: 28, borderRadius: 14, padding: 4, justifyContent: 'center' },
  toggleBtnActive: { backgroundColor: colors.primary },
  toggleBtnInactive: { backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.borderLight },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white, elevation: 2 },
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: colors.borderLight },
  kycBadge: { borderWidth: 1, borderRadius: 16, padding: 16, flexDirection: 'row' },
  kycBadgeTitle: { fontWeight: '700', marginBottom: 4 },
  kycBadgeDesc: { fontSize: 10, opacity: 0.8, lineHeight: 16, fontWeight: '600' },
  cardRowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  premiumBadgeActive: { backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9999 },
  premiumBadgeActiveText: { color: colors.white, fontWeight: '900', fontSize: 9, letterSpacing: 1 },
  premiumBadgeBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999 },
  premiumBadgeBtnText: { color: colors.white, fontWeight: '900', fontSize: 9, letterSpacing: 1 },
  sectionTitle: { fontSize: 14, fontWeight: '900', color: colors.white, letterSpacing: 1 },
  faqItem: { borderBottomWidth: 1, borderBottomColor: colors.borderLight, paddingBottom: 8, marginBottom: 8 },
  faqQuestion: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  faqQuestionText: { fontSize: 12, fontWeight: '700', color: colors.white, flex: 1, paddingRight: 16 },
  faqAnswer: { backgroundColor: colors.surfaceContainerHigh, borderRadius: 12, padding: 12, marginTop: 4 },
  faqAnswerText: { fontSize: 10, color: colors.onSurfaceVariant, fontWeight: '600', lineHeight: 16 },
  actionBox: { flex: 1, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.borderLight, borderRadius: 16, padding: 16, alignItems: 'center' },
  actionBoxText: { fontSize: 10, fontWeight: '700', color: colors.white },
  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.borderLight, marginBottom: 8 },
  legalText: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant },
  legalTextDanger: { fontSize: 10, fontWeight: '700', color: colors.error },
  versionWrap: { alignItems: 'center', marginBottom: 24 },
  versionText: { fontSize: 10, color: 'rgba(160,160,160,0.4)', fontWeight: '700', letterSpacing: 2 },
  logoutBtn: { backgroundColor: 'rgba(255,100,100,0.2)', borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)', paddingVertical: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoutBtnText: { color: colors.error, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  // Deletion Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surfaceContainer, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.white },
  modalSub: { fontSize: 12, color: colors.onSurfaceVariant, marginBottom: 24, lineHeight: 18 },
  reasonBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.borderLight, marginBottom: 8 },
  reasonBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryContainer },
  reasonBtnText: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  reasonBtnTextActive: { color: colors.primary },
  commentInput: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight, borderRadius: 12, padding: 16, color: colors.white, height: 100, textAlignVertical: 'top', marginBottom: 24 },
  submitBtn: { backgroundColor: colors.error, padding: 16, borderRadius: 16, alignItems: 'center' },
  submitBtnText: { color: colors.white, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
});
