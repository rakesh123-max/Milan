import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Modal, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../supabase';
import { useAppStore } from '../store';
import { useTheme } from '../theme';

interface VerificationRequest {
  id: string;
  frontIdUrl: string;
  backIdUrl: string;
  selfieUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: any;
}

interface AdminConsoleProps {
  onClose: () => void;
}

const { width } = Dimensions.get('window');

export default function AdminConsole({ onClose }: AdminConsoleProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  useEffect(() => {
    const fetchRequests = async () => {
      const { data, error } = await supabase.from('verification_documents').select('*').order('created_at', { ascending: false });
      if (data) {
        setRequests(data.map((d: any) => ({
          id: d.user_id,
          frontIdUrl: d.document_image_url,
          backIdUrl: d.back_document_image_url || '',
          selfieUrl: d.selfie_image_url,
          status: d.status,
          submittedAt: new Date(d.created_at)
        })));
      }
    };
    
    fetchRequests();

    const sub = supabase.channel(`public:verification_documents-${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_documents' }, () => {
        fetchRequests();
      }).subscribe();
      
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const pending = requests.filter(r => r.status === 'pending');
  const history = requests.filter(r => r.status !== 'pending');
  const displayList = activeTab === 'pending' ? pending : history;

  const getStats = () => {
    const total = requests.length;
    const p = pending.length;
    const a = requests.filter(r => r.status === 'approved').length;
    const r = requests.filter(r => r.status === 'rejected').length;
    return { total, pending: p, approved: a, rejected: r };
  };

  const stats = getStats();

  return (
    <View style={s.container}>
      {/* Lightbox Modal */}
      <Modal visible={!!lightboxImg} transparent animationType="fade" onRequestClose={() => setLightboxImg(null)}>
        <View style={s.lightboxOverlay}>
          <TouchableOpacity onPress={() => setLightboxImg(null)} style={s.lightboxClose}>
            <Ionicons name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          {lightboxImg && <Image source={{ uri: lightboxImg }} style={s.lightboxImg} resizeMode="contain" />}
        </View>
      </Modal>

      {/* Header */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <View style={s.headerIconBox}>
            <Ionicons name="shield" size={24} color={colors.error} />
          </View>
          <View>
            <Text style={s.headerTitle}>Curator Console</Text>
            <Text style={s.headerSub}>Production Environment</Text>
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={s.exitBtn}>
          <Text style={s.exitBtnText}>EXIT</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Dash */}
      <View style={s.statsRow}>
        <View style={[s.statCard, { borderColor: 'rgba(0,0,0,0.05)' }]}>
          <Text style={s.statLabel}>Total Users</Text>
          <Text style={s.statValue}>{stats.total}</Text>
        </View>
        <View style={[s.statCard, { borderColor: 'rgba(255,126,95,0.2)', backgroundColor: 'rgba(255,126,95,0.05)' }]}>
          <Text style={[s.statLabel, { color: colors.primary }]}>Queue</Text>
          <Text style={s.statValue}>{stats.pending}</Text>
        </View>
        <View style={[s.statCard, { borderColor: 'rgba(74,222,128,0.2)', backgroundColor: 'rgba(74,222,128,0.05)' }]}>
          <Text style={[s.statLabel, { color: colors.success }]}>Approved</Text>
          <Text style={s.statValue}>{stats.approved}</Text>
        </View>
        <View style={[s.statCard, { borderColor: 'rgba(255,100,100,0.2)', backgroundColor: 'rgba(255,100,100,0.05)' }]}>
          <Text style={[s.statLabel, { color: colors.error }]}>Rejected</Text>
          <Text style={s.statValue}>{stats.rejected}</Text>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {/* Tabs */}
        <View style={s.tabRow}>
          <TouchableOpacity onPress={() => setActiveTab('pending')} style={[s.tab, activeTab === 'pending' && s.tabActive]}>
            <Text style={[s.tabText, activeTab === 'pending' && s.tabTextActive]}>PENDING REVIEWS</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setActiveTab('history')} style={[s.tab, activeTab === 'history' && s.tabActive]}>
            <Text style={[s.tabText, activeTab === 'history' && s.tabTextActive]}>HISTORY LOG</Text>
          </TouchableOpacity>
        </View>

        {/* List */}
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
          {displayList.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="document-text" size={48} color={colors.onSurfaceVariant} style={{ opacity: 0.5, marginBottom: 8 }} />
              <Text style={s.emptyText}>NO RECORDS FOUND</Text>
            </View>
          ) : (
            displayList.map(req => (
              <View key={req.id} style={s.reqCard}>
                {/* User Info */}
                <View style={s.reqInfo}>
                  <Text style={s.reqId} numberOfLines={1}>{req.id}</Text>
                  <View style={[s.reqStatusBadge, req.status === 'pending' ? s.badgePending : req.status === 'approved' ? s.badgeApproved : s.badgeRejected]}>
                    <Text style={[s.reqStatusText, req.status === 'pending' ? s.badgeTextPending : req.status === 'approved' ? s.badgeTextApproved : s.badgeTextRejected]}>
                      {req.status}
                    </Text>
                  </View>
                  {req.submittedAt && <Text style={s.reqDate}>{req.submittedAt.toLocaleString()}</Text>}
                </View>

                {/* Images */}
                <View style={s.reqImagesRow}>
                  <TouchableOpacity onPress={() => setLightboxImg(req.frontIdUrl)} style={s.imgBoxWrap}>
                    <Text style={s.imgBoxLabel}>ID FRONT</Text>
                    <View style={[s.imgBox, { aspectRatio: 3/2 }]}>
                      {req.frontIdUrl ? <Image source={{ uri: req.frontIdUrl }} style={StyleSheet.absoluteFillObject} /> : <Ionicons name="image" size={24} color={colors.onSurfaceVariant} style={{ opacity: 0.3 }} />}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setLightboxImg(req.backIdUrl)} style={s.imgBoxWrap}>
                    <Text style={s.imgBoxLabel}>ID BACK</Text>
                    <View style={[s.imgBox, { aspectRatio: 3/2 }]}>
                      {req.backIdUrl ? <Image source={{ uri: req.backIdUrl }} style={StyleSheet.absoluteFillObject} /> : <Ionicons name="image" size={24} color={colors.onSurfaceVariant} style={{ opacity: 0.3 }} />}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setLightboxImg(req.selfieUrl)} style={s.imgBoxWrap}>
                    <Text style={s.imgBoxLabel}>LIVE SELFIE</Text>
                    <View style={[s.imgBox, { aspectRatio: 3/4 }]}>
                      {req.selfieUrl ? <Image source={{ uri: req.selfieUrl }} style={StyleSheet.absoluteFillObject} /> : <Ionicons name="person" size={24} color={colors.onSurfaceVariant} style={{ opacity: 0.3 }} />}
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Actions */}
                {req.status === 'pending' && (
                  <View style={s.reqActions}>
                    <TouchableOpacity onPress={() => store.approveVerification(req.id)} style={s.btnApprove}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.success} style={{ marginRight: 6 }} />
                      <Text style={s.btnTextApprove}>APPROVE</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => store.rejectVerification(req.id)} style={s.btnReject}>
                      <Ionicons name="close-circle" size={16} color={colors.error} style={{ marginRight: 6 }} />
                      <Text style={s.btnTextReject}>REJECT</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => store.banUser(req.id)} style={s.btnBan}>
                      <Text style={s.btnTextBan}>BAN ACCOUNT</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, zIndex: 200, ...StyleSheet.absoluteFillObject },
  lightboxOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  lightboxClose: { position: 'absolute', top: 40, right: 20, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.1)', alignItems: 'center', justifyContent: 'center', zIndex: 260 },
  lightboxImg: { width: '100%', height: '80%', borderRadius: 16 },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.1)', backgroundColor: colors.surfaceContainerHigh, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerIconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,100,100,0.2)', borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  headerTitle: { fontSize: 14, fontWeight: '700', color: colors.white, textTransform: 'uppercase', letterSpacing: 0.5 },
  headerSub: { fontSize: 10, fontWeight: '500', color: colors.onSurfaceVariant },
  exitBtn: { paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)', borderRadius: 8 },
  exitBtnText: { fontSize: 12, fontWeight: '700', color: colors.white },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, backgroundColor: colors.surfaceContainer, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', gap: 8 },
  statCard: { flex: 1, minWidth: (width - 48) / 4, padding: 12, borderRadius: 12, borderWidth: 1, backgroundColor: colors.surface },
  statLabel: { fontSize: 9, fontWeight: '700', color: colors.onSurfaceVariant, textTransform: 'uppercase', marginBottom: 4 },
  statValue: { fontSize: 20, fontWeight: '900', color: colors.white },
  tabRow: { flexDirection: 'row', paddingHorizontal: 24, paddingTop: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  tab: { paddingVertical: 12, marginRight: 24, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.white },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 1 },
  tabTextActive: { color: colors.white },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 100, gap: 24 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  emptyText: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 2, opacity: 0.5 },
  reqCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', overflow: 'hidden' },
  reqInfo: { padding: 16, backgroundColor: colors.surfaceContainerHigh, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reqId: { fontSize: 10, fontWeight: '700', color: colors.onSurfaceVariant, width: 100 },
  reqStatusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9999, borderWidth: 1 },
  badgePending: { backgroundColor: 'rgba(255,126,95,0.2)', borderColor: 'rgba(255,126,95,0.3)' },
  badgeApproved: { backgroundColor: 'rgba(74,222,128,0.2)', borderColor: 'rgba(74,222,128,0.3)' },
  badgeRejected: { backgroundColor: 'rgba(255,100,100,0.2)', borderColor: 'rgba(255,100,100,0.3)' },
  reqStatusText: { fontSize: 9, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase' },
  badgeTextPending: { color: colors.primary },
  badgeTextApproved: { color: colors.success },
  badgeTextRejected: { color: colors.error },
  reqDate: { fontSize: 9, color: 'rgba(160,160,160,0.7)' },
  reqImagesRow: { flexDirection: 'row', padding: 16, gap: 12, backgroundColor: 'rgba(34,34,37,0.5)' },
  imgBoxWrap: { flex: 1 },
  imgBoxLabel: { fontSize: 10, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 1, marginBottom: 8 },
  imgBox: { backgroundColor: colors.surfaceContainer, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  reqActions: { padding: 16, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', backgroundColor: colors.surfaceContainerHigh, flexDirection: 'row', gap: 12 },
  btnApprove: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(74,222,128,0.1)', borderWidth: 1, borderColor: 'rgba(74,222,128,0.3)', paddingVertical: 12, borderRadius: 12 },
  btnTextApprove: { color: colors.success, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  btnReject: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,100,100,0.1)', borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)', paddingVertical: 12, borderRadius: 12 },
  btnTextReject: { color: colors.error, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  btnBan: { paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', borderRadius: 12 },
  btnTextBan: { color: colors.onSurfaceVariant, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
});
