import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store';
import { useTheme } from '../theme';

interface VerificationPendingViewProps {
  onContactSupport: () => void;
}

export default function VerificationPendingView({
  onContactSupport,
}: VerificationPendingViewProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  
  const store = useAppStore();
  const currentUser = store.currentUser;
  
  const isRejected = currentUser?.verificationStatus === 'rejected';
  const rejectionReasons = currentUser?.rejectionReasons || [];
  const rejectionNote = currentUser?.rejectionNote || '';

  const [progress, setProgress] = useState(30);

  useEffect(() => {
    if (isRejected) {
      setProgress(100);
      return;
    }
    const timer = setTimeout(() => {
      setProgress(65);
    }, 1000);
    return () => clearTimeout(timer);
  }, [isRejected]);

  return (
    <View style={s.container}>
      
      <ScrollView contentContainerStyle={s.scrollContent}>
        
        <View style={[s.iconCircle, isRejected ? s.iconCircleError : s.iconCircleNormal]}>
          <Ionicons name={isRejected ? 'close-circle' : 'shield-checkmark'} size={48} color={isRejected ? colors.error : colors.primary} />
        </View>

        <Text style={[s.title, isRejected && { color: colors.error }]}>
          {isRejected ? 'Verification Rejected' : 'Verifying Your Identity'}
        </Text>
        
        <Text style={s.subtitle}>
          {isRejected 
            ? 'Our curation team could not approve your profile based on the submitted documents.' 
            : 'Our curators are manually verifying your submitted documents to ensure community trust. This usually takes 12-24 hours.'}
        </Text>

        {isRejected ? (
          <View style={s.rejectionCard}>
            <View style={s.rejectionHeader}>
              <Ionicons name="warning" size={16} color={colors.error} />
              <Text style={s.rejectionLabel}>ACTION REQUIRED</Text>
            </View>
            
            {rejectionReasons.length > 0 && (
              <View style={{ marginBottom: 16 }}>
                {rejectionReasons.map((r: string, i: number) => (
                  <View key={i} style={s.reasonRow}>
                    <Text style={s.reasonBullet}>•</Text>
                    <Text style={s.reasonText}>{r}</Text>
                  </View>
                ))}
              </View>
            )}
            
            {rejectionNote ? (
              <View style={s.noteBox}>
                <Text style={s.noteLabel}>Curator Note:</Text>
                <Text style={s.noteText}>{rejectionNote}</Text>
              </View>
            ) : null}
            
            <TouchableOpacity 
              onPress={() => store.setActiveView('onboarding')}
              style={s.reuploadBtn}
            >
              <Text style={s.reuploadBtnText}>Re-upload Documents</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.statusCard}>
            <View style={s.statusHeader}>
              <Text style={s.statusTitle}>STATUS UPDATE</Text>
              <Text style={s.statusBadge}>In Progress</Text>
            </View>
            
            <View style={{ marginBottom: 24 }}>
              <View style={s.stepRow}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <View style={s.stepTextWrap}>
                  <Text style={s.stepTitle}>Profile Submitted</Text>
                  <Text style={s.stepDesc}>Documents uploaded securely.</Text>
                </View>
              </View>
              
              <View style={s.stepLine} />
              
              <View style={s.stepRow}>
                <Ionicons name="sync-circle" size={18} color={colors.primary} />
                <View style={s.stepTextWrap}>
                  <Text style={s.stepTitle}>Manual Review</Text>
                  <Text style={s.stepDesc}>Curators cross-checking lineage details.</Text>
                </View>
              </View>
              
              <View style={s.stepLine} />
              
              <View style={[s.stepRow, { opacity: 0.4 }]}>
                <Ionicons name="ellipse-outline" size={18} color={colors.onSurfaceVariant} />
                <View style={s.stepTextWrap}>
                  <Text style={s.stepTitle}>Final Approval</Text>
                  <Text style={s.stepDesc}>Full access to discover and chat.</Text>
                </View>
              </View>
            </View>

            <View style={s.progressTrack}>
              <View style={[s.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={s.footer}>
        <Text style={s.footerText}>
          {isRejected ? 'Need help with your verification?' : 'We will send you a push notification when approved.'}
        </Text>
        <TouchableOpacity
          onPress={onContactSupport}
          style={s.supportBtn}
        >
          <Text style={s.supportBtnText}>Contact Curator Support</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24, paddingVertical: 48, justifyContent: 'space-between' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  iconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 32, borderWidth: 1 },
  iconCircleError: { backgroundColor: 'rgba(255,100,100,0.1)', borderColor: 'rgba(255,100,100,0.5)' },
  iconCircleNormal: { backgroundColor: colors.surfaceContainer, borderColor: 'rgba(255,126,95,0.3)' },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 12, textAlign: 'center', color: colors.white },
  subtitle: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', marginBottom: 32 },
  rejectionCard: { width: '100%', backgroundColor: 'rgba(255,100,100,0.1)', borderWidth: 1, borderColor: 'rgba(255,100,100,0.2)', borderRadius: 16, padding: 20, marginBottom: 32 },
  rejectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  rejectionLabel: { fontSize: 10, fontWeight: '900', color: colors.error, letterSpacing: 2, marginLeft: 8 },
  reasonRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  reasonBullet: { color: colors.error, marginRight: 8 },
  reasonText: { fontSize: 14, color: colors.white, fontWeight: '500', flex: 1 },
  noteBox: { backgroundColor: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.borderLight, marginBottom: 16 },
  noteLabel: { color: colors.white, fontWeight: '700', marginBottom: 4, fontSize: 12 },
  noteText: { fontSize: 12, color: colors.onSurfaceVariant },
  reuploadBtn: { width: '100%', paddingVertical: 16, backgroundColor: colors.error, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  reuploadBtnText: { color: colors.white, fontWeight: '900' },
  statusCard: { width: '100%', backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.borderLight },
  statusHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  statusTitle: { fontSize: 12, fontWeight: '700', color: colors.white, letterSpacing: 2 },
  statusBadge: { fontSize: 10, fontWeight: '700', color: colors.primary },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start' },
  stepTextWrap: { marginLeft: 12 },
  stepTitle: { fontSize: 12, fontWeight: '700', color: colors.white },
  stepDesc: { fontSize: 10, color: colors.onSurfaceVariant, marginTop: 4 },
  stepLine: { width: 2, height: 24, backgroundColor: colors.border, marginLeft: 8, marginVertical: 4 },
  progressTrack: { height: 6, width: '100%', backgroundColor: colors.surfaceContainer, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  footer: { alignItems: 'center', marginTop: 16 },
  footerText: { fontSize: 11, color: colors.onSurfaceVariant, fontWeight: '500', marginBottom: 12 },
  supportBtn: { paddingHorizontal: 24, paddingVertical: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 9999, width: '100%', maxWidth: 240, alignItems: 'center' },
  supportBtnText: { fontSize: 12, fontWeight: '700', color: colors.white },
});
