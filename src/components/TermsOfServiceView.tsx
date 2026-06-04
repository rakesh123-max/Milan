import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store';
import { useTheme } from '../theme';

export default function TermsOfServiceView() {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();

  const handleBack = () => {
    const sUser = store.supabaseUser;
    const current = store.currentUser;
    if (!sUser) {
      store.setActiveView('splash');
    } else if (current && (current.verificationStatus === 'incomplete' || !current.profileCompleted)) {
      store.setActiveView('onboarding');
    } else {
      store.setActiveView('discover');
    }
  };

  const sections = [
    {
      icon: 'calendar-outline',
      title: 'Minimum Age Requirement (18+)',
      content: 'Hook is designed exclusively for marriage matchmaking and mature relationship discovery. You must be strictly 18 years of age or older to register an account, utilize the app, or swipe on profiles. By signing up, you represent and warrant that you meet this requirement. Any account discovered to be operated by a minor will be immediately deleted.'
    },
    {
      icon: 'hammer-outline',
      title: 'Fake Information Prohibition',
      content: 'All profile fields (including Gothra, sub-community, career, and income) must be accurate, truthful, and representative of your real-world identity. Providing intentionally misleading, exaggerated, or false information is strictly prohibited. Falsified details compromise community trust and will lead to an immediate ban.'
    },
    {
      icon: 'person-outline',
      title: 'Impersonation & Catfishing Ban',
      content: 'Impersonating another person, creating fake accounts, or engaging in "catfishing" (using photos that are not of yourself or fabricating an identity) is an absolute violation of our community standards. We enforce strict live selfie comparison logic to ensure you match your uploaded documentation.'
    },
    {
      icon: 'close-circle-outline',
      title: 'Harassment & Abuse Policy',
      content: 'Hook maintains a zero-tolerance policy against cyberbullying, harassment, hate speech, stalking, unsolicited offensive media, threats, or abuse of any kind. You must treat all matched partners with absolute respect. Reporting a user for abusive behavior initiates a swift review, and verified harassment will result in permanent banishment.'
    },
    {
      icon: 'shield-checkmark-outline',
      title: 'Identity Verification Requirements',
      content: 'To unlock discover feeds, mutual matching, and messaging, all users are required to submit a valid government ID (Front & Back) and a live webcam selfie. Feeds are only accessible to accounts whose identities have been manually reviewed and verified by Hook administrators. This ensures an authentic, secure environment.'
    },
    {
      icon: 'sad-outline',
      title: 'Account Suspension & Bans',
      content: 'Hook reserves the absolute right to suspend, terminate, or permanently disable your account at any time if you violate these Terms of Service. If an account is suspended or banned for severe safety breaches (such as harassment or identity fraud), the user will be blacklisted from re-signing up, and all match associations will be permanently dissolved.'
    },
    {
      icon: 'cog-outline',
      title: 'Moderation & Administrative Rights',
      content: 'Hook administrators reserve full executive rights to audit, review, hide, or delete profiles that fail to meet our community standard. We reserve the right to reject submitted verification documents if they are blurry, suspicious, or do not match the live selfie, with or without notice.'
    },
    {
      icon: 'business-outline',
      title: 'Platform Ownership',
      content: 'The Hook application, codebase, visual designs, brand names, and platform services are the sole property of our company. You agree not to copy, reverse-engineer, scrape, or maliciously flood the API endpoints of our services.'
    }
  ];

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={s.content}>
        
        {/* Header */}
        <View style={s.headerRow}>
          <TouchableOpacity onPress={handleBack} style={s.backBtn}>
            <Ionicons name="arrow-back" size={16} color={colors.onSurfaceVariant} style={{ marginRight: 6 }} />
            <Text style={s.backText}>Back</Text>
          </TouchableOpacity>
          <View style={s.versionBadge}>
            <Text style={s.versionText}>VERSION 1.0.0</Text>
          </View>
        </View>

        {/* Title Section */}
        <View style={s.titleSection}>
          <View style={s.iconBox}>
            <Ionicons name="hammer" size={24} color={colors.primary} />
          </View>
          <Text style={s.mainTitle}>Terms of Service</Text>
          <Text style={s.mainSub}>
            By accessing Hook, you join a sacred community. These terms outline our mutual agreement and community rules.
          </Text>
        </View>

        {/* TOS Sections */}
        <View style={s.sectionsWrap}>
          {sections.map((section, index) => (
            <View key={index} style={s.sectionCard}>
              <View style={s.sectionHeader}>
                <View style={s.sectionIconBox}>
                  <Ionicons name={section.icon as any} size={18} color={colors.primary} />
                </View>
                <Text style={s.sectionTitle}>{section.title}</Text>
              </View>
              <Text style={s.sectionContent}>{section.content}</Text>
            </View>
          ))}
        </View>

        {/* Legal Acknowledgment */}
        <View style={s.disclaimerBox}>
          <Ionicons name="document-text" size={20} color={colors.tertiary} style={{ marginRight: 12, marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={s.disclaimerTitle}>Enforceable Legal Agreement</Text>
            <Text style={s.disclaimerText}>
              These Terms of Service constitute a legally binding agreement between you and Hook. Failing to comply with these rules constitutes a breach of contract and will result in immediate, irreversible suspension.
            </Text>
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 100 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, marginTop: 16 },
  backBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.05)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)' },
  backText: { color: colors.onSurfaceVariant, fontSize: 12, fontWeight: '700' },
  versionBadge: { backgroundColor: 'rgba(255,126,95,0.1)', borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9999 },
  versionText: { color: colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  titleSection: { alignItems: 'center', marginBottom: 40 },
  iconBox: { width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,126,95,0.1)', borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  mainTitle: { fontSize: 28, fontWeight: '900', color: colors.white, marginBottom: 8, letterSpacing: -0.5 },
  mainSub: { fontSize: 12, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 18, maxWidth: 300 },
  sectionsWrap: { gap: 16 },
  sectionCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.borderLight },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sectionIconBox: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,126,95,0.1)', borderWidth: 1, borderColor: 'rgba(255,126,95,0.15)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.white, letterSpacing: 0.5 },
  sectionContent: { fontSize: 12, color: colors.onSurfaceVariant, lineHeight: 20, fontWeight: '500', paddingLeft: 44 },
  disclaimerBox: { marginTop: 32, padding: 16, backgroundColor: 'rgba(192,193,255,0.05)', borderWidth: 1, borderColor: 'rgba(192,193,255,0.15)', borderRadius: 16, flexDirection: 'row' },
  disclaimerTitle: { fontSize: 12, fontWeight: '700', color: colors.white, marginBottom: 4 },
  disclaimerText: { fontSize: 10, color: colors.onSurfaceVariant, lineHeight: 16, fontWeight: '500' }
});
