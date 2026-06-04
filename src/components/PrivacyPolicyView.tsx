import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store';
import { useTheme } from '../theme';

export default function PrivacyPolicyView() {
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
      icon: 'person-outline',
      title: 'Profile Information Collected',
      content: 'We collect personal profile details necessary for authentic community matchmaking. This includes your full name, gender, age, date of birth, current city, native place/village, father\'s name, Gothra, sub-community (e.g., Maheshwari, Agarwal, Oswal, Khandelwal), education background, occupation details, annual income, height, diet preferences, interests, and relationship goals. Sensitive contact details such as your phone number and email address are encrypted and kept strictly confidential—they are never publicly exposed or shared with other profiles.'
    },
    {
      icon: 'camera-outline',
      title: 'Uploaded Photos & Media',
      content: 'Any profile photos you choose to upload are stored in our secure, public-facing cloud storage bucket ("profile-images") to help represent your profile. By uploading photos, you grant Hook the right to display them to other verified members of our community. You can modify, replace, or delete these photos at any time via your profile settings.'
    },
    {
      icon: 'id-card-outline',
      title: 'Verification Documents',
      content: 'To maintain the absolute integrity of our community, we require all users to upload a clear scan/photo of a government-issued ID card (Front & Back) along with a matching live selfie. These document files are transmitted securely and stored in a private, encrypted storage bucket ("verification-documents"). They are only visible to authorized Hook administrators for manual audit reviews and are strictly hidden from all other users.'
    },
    {
      icon: 'chatbubble-outline',
      title: 'Chat Messages & History',
      content: 'When you mutually match with another member, we enable real-time messaging. Your chat messages, images, and voice prompts are stored securely in our database to ensure reliable, persistent message delivery. Messages are only accessible to the two participants of the match and are protected by robust Row Level Security (RLS) policies.'
    },
    {
      icon: 'analytics-outline',
      title: 'Analytics & Platform Usage',
      content: 'We use anonymized platform telemetry and behavioral interactions (such as likes, dislikes, and screen views) to refine our matchmaking algorithms, monitor server health, and optimize discovery features. This data is collected in a fully aggregated, non-identifying format.'
    },
    {
      icon: 'trash-outline',
      title: 'Account Deletion & Data Purge',
      content: 'You retain full ownership of your data. You can request a complete deletion of your account at any time through the in-app settings or support line. Upon receiving an account deletion request, all your profile details, uploaded photos, chat messages, matches, and government verification files will be permanently purged and wiped from our active databases and storage buckets within 30 days.'
    },
    {
      icon: 'lock-closed-outline',
      title: 'Database Security Measures',
      content: 'Hook implements state-of-the-art security practices to protect your data. All database connections are encrypted, and we enforce strict Postgres Row Level Security (RLS) policies to prevent unauthorized access at the database level. Access keys are stored securely, and we maintain an audit-friendly backend log of administrative actions.'
    },
    {
      icon: 'time-outline',
      title: 'Data Retention Rules',
      content: 'We retain your personal data only for as long as your account remains active. If your account is suspended or banned due to policy violations, we may retain your email, phone number, and a hash of your verification ID strictly for audit and fraud prevention purposes to prevent re-registration.'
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
            <Ionicons name="shield" size={24} color={colors.primary} />
          </View>
          <Text style={s.mainTitle}>Privacy Policy</Text>
          <Text style={s.mainSub}>
            Your trust is our sacred bond. Learn how we handle, safeguard, and respect your privacy on Hook.
          </Text>
        </View>

        {/* Policy Sections */}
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

        {/* Legal Disclaimer */}
        <View style={s.disclaimerBox}>
          <Ionicons name="information-circle" size={20} color={colors.tertiary} style={{ marginRight: 12, marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={s.disclaimerTitle}>Consent Acknowledgment</Text>
            <Text style={s.disclaimerText}>
              By registering an account and using the Hook matching platform, you explicitly consent to the collection, storage, and Manual Audit of your identity documents and profile details under these terms.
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
