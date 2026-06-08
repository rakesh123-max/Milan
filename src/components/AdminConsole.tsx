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

interface FeedbackItem {
  id: string;
  userId: string;
  userName: string;
  feedbackType: string;
  title: string;
  description: string;
  screenshotUrl: string | null;
  status: string;
  createdAt: Date;
}

interface DeletionRequest {
  id: string;
  userId: string;
  userName: string;
  reason: string;
  comment: string;
  status: string;
  createdAt: Date;
}

const FEEDBACK_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'];
const FEEDBACK_TYPE_LABELS: Record<string, string> = {
  bug_report: 'Bug Report',
  feature_request: 'Feature Request',
  general_feedback: 'General',
  account_issue: 'Account',
  payment_issue: 'Payment',
};

const { width } = Dimensions.get('window');

export default function AdminConsole({ onClose }: AdminConsoleProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'history' | 'feedback' | 'deletions'>('pending');
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  // Feedback state
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>([]);
  const [feedbackTypeFilter, setFeedbackTypeFilter] = useState<string>('all');
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<string>('all');

  // Deletions state
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);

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

    const fetchFeedback = async () => {
      const { data, error } = await supabase.from('feedback').select('*, users(full_name)').order('created_at', { ascending: false });
      if (data) {
        setFeedbackItems(data.map((d: any) => ({
          id: d.id,
          userId: d.user_id,
          userName: d.users?.full_name || 'Unknown User',
          feedbackType: d.feedback_type,
          title: d.title,
          description: d.description,
          screenshotUrl: d.screenshot_url,
          status: d.status,
          createdAt: new Date(d.created_at),
        })));
      }
    };
    fetchFeedback();

    const fetchDeletions = async () => {
      const { data } = await supabase.from('account_deletion_requests').select('*, users(full_name)').order('created_at', { ascending: false });
      if (data) {
        setDeletionRequests(data.map((d: any) => ({
          id: d.id,
          userId: d.user_id,
          userName: d.users?.full_name || 'Unknown User',
          reason: d.reason,
          comment: d.comment,
          status: d.status,
          createdAt: new Date(d.created_at),
        })));
      }
    };
    fetchDeletions();

    const sub = supabase.channel(`public:admin-dashboard-${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_documents' }, () => {
        fetchRequests();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'feedback' }, () => {
        fetchFeedback();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'account_deletion_requests' }, () => {
        fetchDeletions();
      })
      .subscribe();
      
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
    return { total, pending: p, approved: a, rejected: r, feedbackCount: feedbackItems.length, deletionCount: deletionRequests.length };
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
        <View style={{ borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabRow}>
            <TouchableOpacity onPress={() => setActiveTab('pending')} style={[s.tab, activeTab === 'pending' && s.tabActive]}>
              <Text style={[s.tabText, activeTab === 'pending' && s.tabTextActive]}>PENDING REVIEWS</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab('history')} style={[s.tab, activeTab === 'history' && s.tabActive]}>
              <Text style={[s.tabText, activeTab === 'history' && s.tabTextActive]}>HISTORY LOG</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab('feedback')} style={[s.tab, activeTab === 'feedback' && s.tabActive]}>
              <Text style={[s.tabText, activeTab === 'feedback' && s.tabTextActive]}>FEEDBACK ({stats.feedbackCount})</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab('deletions')} style={[s.tab, activeTab === 'deletions' && s.tabActive]}>
              <Text style={[s.tabText, activeTab === 'deletions' && s.tabTextActive]}>DELETIONS ({stats.deletionCount})</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* List */}
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
          {activeTab === 'deletions' ? (
            <View>
              {deletionRequests.length === 0 ? (
                <View style={s.emptyState}>
                  <Ionicons name="trash" size={48} color={colors.onSurfaceVariant} style={{ opacity: 0.5, marginBottom: 8 }} />
                  <Text style={s.emptyText}>NO DELETION REQUESTS</Text>
                </View>
              ) : (
                deletionRequests.map(req => (
                  <View key={req.id} style={s.feedbackCard}>
                    <View style={s.feedbackHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, justifyContent: 'space-between' }}>
                          <View style={[s.fbTypeBadge, { backgroundColor: 'rgba(255,100,100,0.2)' }]}>
                            <Text style={[s.fbTypeBadgeText, { color: colors.error }]}>
                              {req.reason}
                            </Text>
                          </View>
                          <View style={[s.fbStatusBadge, { backgroundColor: getStatusColor(req.status === 'pending' ? 'open' : req.status === 'approved' ? 'resolved' : 'closed') + '20' }]}>
                            <Text style={[s.fbStatusBadgeText, { color: getStatusColor(req.status === 'pending' ? 'open' : req.status === 'approved' ? 'resolved' : 'closed') }]}>
                              {req.status.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text style={s.fbTitle}>Delete Account Request</Text>
                      </View>
                    </View>

                    {req.comment ? <Text style={s.fbDescription}>"{req.comment}"</Text> : <Text style={[s.fbDescription, { fontStyle: 'italic', opacity: 0.5 }]}>No additional comment provided.</Text>}

                    <View style={s.fbMeta}>
                      <Text style={s.fbMetaText}>User: {req.userName}</Text>
                      <Text style={s.fbMetaText}>{req.createdAt.toLocaleDateString()} · {req.createdAt.toLocaleTimeString()}</Text>
                    </View>

                    {req.status === 'pending' && (
                      <View style={s.reqActions}>
                        <TouchableOpacity 
                          onPress={async () => {
                            try {
                              const { error } = await supabase.rpc('delete_user_account', { target_user_id: req.userId });
                              if (error) throw error;
                              store.triggerToast("User account and all associated data permanently deleted.");
                              // Also update the request status so it removes from pending list if you want to keep history
                              await supabase.from('account_deletion_requests').update({ status: 'approved' }).eq('id', req.id);
                            } catch (err: any) {
                              store.triggerToast("Deletion failed: " + err.message);
                            }
                          }} 
                          style={s.btnApprove}
                        >
                          <Ionicons name="trash" size={16} color={colors.success} style={{ marginRight: 6 }} />
                          <Text style={s.btnTextApprove}>APPROVE & DELETE</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          onPress={async () => {
                            try {
                              const rejectionReason = "Account activity pending review. Deletion temporarily suspended.";
                              await supabase.from('account_deletion_requests').update({ 
                                status: 'rejected',
                                rejection_reason: rejectionReason
                              }).eq('id', req.id);
                              
                              await supabase.from('notifications').insert({
                                user_id: req.userId,
                                type: 'system',
                                title: 'Deletion Request Rejected',
                                body: `Your deletion request was rejected. Reason: ${rejectionReason}`
                              });
                              store.triggerToast("Request rejected and user notified.");
                            } catch (err: any) {
                              store.triggerToast("Action failed: " + err.message);
                            }
                          }} 
                          style={s.btnReject}
                        >
                          <Ionicons name="close-circle" size={16} color={colors.error} style={{ marginRight: 6 }} />
                          <Text style={s.btnTextReject}>REJECT</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          ) : activeTab === 'feedback' ? (
            /* Feedback Management Tab */
            <View>
              {/* Type Filter */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase' }}>BY TYPE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity onPress={() => setFeedbackTypeFilter('all')} style={[s.filterChip, feedbackTypeFilter === 'all' && s.filterChipActive]}>
                    <Text style={[s.filterChipText, feedbackTypeFilter === 'all' && s.filterChipTextActive]}>All</Text>
                  </TouchableOpacity>
                  {Object.entries(FEEDBACK_TYPE_LABELS).map(([key, label]) => (
                    <TouchableOpacity key={key} onPress={() => setFeedbackTypeFilter(key)} style={[s.filterChip, feedbackTypeFilter === key && s.filterChipActive]}>
                      <Text style={[s.filterChipText, feedbackTypeFilter === key && s.filterChipTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              {/* Status Filter */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase' }}>BY STATUS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity onPress={() => setFeedbackStatusFilter('all')} style={[s.filterChip, feedbackStatusFilter === 'all' && s.filterChipActive]}>
                    <Text style={[s.filterChipText, feedbackStatusFilter === 'all' && s.filterChipTextActive]}>All</Text>
                  </TouchableOpacity>
                  {FEEDBACK_STATUS_OPTIONS.map(status => (
                    <TouchableOpacity key={status} onPress={() => setFeedbackStatusFilter(status)} style={[s.filterChip, feedbackStatusFilter === status && s.filterChipActive]}>
                      <Text style={[s.filterChipText, feedbackStatusFilter === status && s.filterChipTextActive]}>{status.replace('_', ' ').toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              {feedbackItems
                .filter(fb => (feedbackTypeFilter === 'all' || fb.feedbackType === feedbackTypeFilter) && (feedbackStatusFilter === 'all' || fb.status === feedbackStatusFilter))
                .map(fb => (
                  <View key={fb.id} style={s.feedbackCard}>
                    <View style={s.feedbackHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                          <View style={[s.fbTypeBadge, { backgroundColor: getTypeColor(fb.feedbackType) + '20' }]}>
                            <Text style={[s.fbTypeBadgeText, { color: getTypeColor(fb.feedbackType) }]}>
                              {FEEDBACK_TYPE_LABELS[fb.feedbackType] || fb.feedbackType}
                            </Text>
                          </View>
                          <View style={[s.fbStatusBadge, { backgroundColor: getStatusColor(fb.status) + '20' }]}>
                            <Text style={[s.fbStatusBadgeText, { color: getStatusColor(fb.status) }]}>
                              {fb.status.replace('_', ' ').toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text style={s.fbTitle}>{fb.title}</Text>
                      </View>
                    </View>

                    <Text style={s.fbDescription}>{fb.description}</Text>

                    {fb.screenshotUrl && (
                      <TouchableOpacity onPress={() => setLightboxImg(fb.screenshotUrl)}>
                        <Image source={{ uri: fb.screenshotUrl }} style={s.fbScreenshot} resizeMode="cover" />
                      </TouchableOpacity>
                    )}

                    <View style={s.fbMeta}>
                      <Text style={s.fbMetaText}>User: {fb.userName}</Text>
                      <Text style={s.fbMetaText}>{fb.createdAt.toLocaleDateString()} · {fb.createdAt.toLocaleTimeString()}</Text>
                    </View>

                    {/* Status actions */}
                    <View style={s.fbActions}>
                      {FEEDBACK_STATUS_OPTIONS.map(status => (
                        <TouchableOpacity
                          key={status}
                          disabled={fb.status === status}
                          onPress={async () => {
                            const { error } = await supabase.from('feedback').update({ status }).eq('id', fb.id);
                            if (error) {
                              store.triggerToast(`Error updating feedback: ${error.message}`);
                            } else {
                              store.triggerToast(`Feedback marked as ${status.replace('_', ' ')}`);
                              // Refetch feedback to update UI
                              const { data } = await supabase.from('feedback').select('*, users(full_name)').order('created_at', { ascending: false });
                              if (data) {
                                setFeedbackItems(data.map((d: any) => ({
                                  id: d.id,
                                  userId: d.user_id,
                                  userName: d.users?.full_name || 'Unknown User',
                                  feedbackType: d.feedback_type,
                                  title: d.title,
                                  description: d.description,
                                  screenshotUrl: d.screenshot_url,
                                  status: d.status,
                                  createdAt: new Date(d.created_at),
                                })));
                              }
                            }
                          }}
                          style={[
                            s.fbStatusBtn,
                            fb.status === status && { backgroundColor: getStatusColor(status) + '20', borderColor: getStatusColor(status) },
                          ]}
                        >
                          <Text style={[
                            s.fbStatusBtnText,
                            fb.status === status && { color: getStatusColor(status) },
                          ]}>
                            {status.replace('_', ' ').toUpperCase()}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ))}

              {feedbackItems.filter(fb => (feedbackTypeFilter === 'all' || fb.feedbackType === feedbackTypeFilter) && (feedbackStatusFilter === 'all' || fb.status === feedbackStatusFilter)).length === 0 && (
                <View style={s.emptyState}>
                  <Ionicons name="chatbubble-ellipses" size={48} color={colors.onSurfaceVariant} style={{ opacity: 0.5, marginBottom: 8 }} />
                  <Text style={s.emptyText}>NO FEEDBACK FOUND</Text>
                </View>
              )}
            </View>
          ) : activeTab === 'deletions' ? (
            <View>
              {deletionRequests.length === 0 ? (
                <View style={s.emptyState}>
                  <Ionicons name="trash" size={48} color={colors.onSurfaceVariant} style={{ opacity: 0.5, marginBottom: 8 }} />
                  <Text style={s.emptyText}>NO DELETION REQUESTS</Text>
                </View>
              ) : (
                deletionRequests.map(req => (
                  <View key={req.id} style={s.feedbackCard}>
                    <View style={s.feedbackHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, justifyContent: 'space-between' }}>
                          <View style={[s.fbTypeBadge, { backgroundColor: 'rgba(255,100,100,0.2)' }]}>
                            <Text style={[s.fbTypeBadgeText, { color: colors.error }]}>
                              {req.reason}
                            </Text>
                          </View>
                          <View style={[s.fbStatusBadge, { backgroundColor: getStatusColor(req.status === 'pending' ? 'open' : req.status === 'approved' ? 'resolved' : 'closed') + '20' }]}>
                            <Text style={[s.fbStatusBadgeText, { color: getStatusColor(req.status === 'pending' ? 'open' : req.status === 'approved' ? 'resolved' : 'closed') }]}>
                              {req.status.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text style={s.fbTitle}>Delete Account Request</Text>
                      </View>
                    </View>

                    {req.comment ? <Text style={s.fbDescription}>"{req.comment}"</Text> : <Text style={[s.fbDescription, { fontStyle: 'italic', opacity: 0.5 }]}>No additional comment provided.</Text>}

                    <View style={s.fbMeta}>
                      <Text style={s.fbMetaText}>User: {req.userName}</Text>
                      <Text style={s.fbMetaText}>{req.createdAt.toLocaleDateString()} · {req.createdAt.toLocaleTimeString()}</Text>
                    </View>

                    {req.status === 'pending' && (
                      <View style={s.reqActions}>
                        <TouchableOpacity 
                          onPress={async () => {
                            try {
                              const { error } = await supabase.rpc('delete_user_account', { target_user_id: req.userId });
                              if (error) throw error;
                              store.triggerToast("User account and all associated data permanently deleted.");
                              await supabase.from('account_deletion_requests').update({ status: 'approved' }).eq('id', req.id);
                            } catch (err: any) {
                              store.triggerToast("Deletion failed: " + err.message);
                            }
                          }} 
                          style={s.btnApprove}
                        >
                          <Ionicons name="trash" size={16} color={colors.success} style={{ marginRight: 6 }} />
                          <Text style={s.btnTextApprove}>APPROVE & DELETE</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          onPress={async () => {
                            try {
                              const rejectionReason = "Account activity pending review. Deletion temporarily suspended.";
                              await supabase.from('account_deletion_requests').update({ 
                                status: 'rejected',
                                rejection_reason: rejectionReason
                              }).eq('id', req.id);
                              
                              await supabase.from('notifications').insert({
                                user_id: req.userId,
                                type: 'system',
                                title: 'Deletion Request Rejected',
                                body: `Your deletion request was rejected. Reason: ${rejectionReason}`
                              });
                              store.triggerToast("Request rejected and user notified.");
                            } catch (err: any) {
                              store.triggerToast("Action failed: " + err.message);
                            }
                          }} 
                          style={s.btnReject}
                        >
                          <Ionicons name="close-circle" size={16} color={colors.error} style={{ marginRight: 6 }} />
                          <Text style={s.btnTextReject}>REJECT</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          ) : (
            /* Verification Tab (existing) */
            displayList.length === 0 ? (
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
            )
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function getTypeColor(type: string): string {
  switch (type) {
    case 'bug_report': return '#FF6464';
    case 'feature_request': return '#FBBF24';
    case 'general_feedback': return '#60A5FA';
    case 'account_issue': return '#A78BFA';
    case 'payment_issue': return '#34D399';
    default: return '#999';
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'open': return '#FBBF24';
    case 'in_progress': return '#60A5FA';
    case 'resolved': return '#4ADE80';
    case 'closed': return '#999';
    default: return '#999';
  }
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
  tabRow: { flexDirection: 'row', paddingHorizontal: 24, paddingTop: 16 },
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
  // Feedback styles
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 9999, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)', backgroundColor: colors.surface },
  filterChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryContainer },
  filterChipText: { fontSize: 11, fontWeight: '700', color: colors.onSurfaceVariant },
  filterChipTextActive: { color: colors.primary },
  feedbackCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', overflow: 'hidden', marginBottom: 16 },
  feedbackHeader: { padding: 16, flexDirection: 'row', alignItems: 'flex-start' },
  fbTypeBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999, marginRight: 8 },
  fbTypeBadgeText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  fbStatusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999 },
  fbStatusBadgeText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' },
  fbTitle: { fontSize: 15, fontWeight: '700', color: colors.white, marginTop: 8 },
  fbDescription: { fontSize: 12, color: colors.onSurfaceVariant, lineHeight: 18, paddingHorizontal: 16, paddingBottom: 12, fontWeight: '500' },
  fbScreenshot: { width: '100%', height: 160, backgroundColor: colors.surfaceContainer },
  fbMeta: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', backgroundColor: colors.surfaceContainerHigh },
  fbMetaText: { fontSize: 9, color: 'rgba(160,160,160,0.7)', fontWeight: '600' },
  fbActions: { flexDirection: 'row', gap: 6, padding: 12, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', backgroundColor: colors.surfaceContainerHigh },
  fbStatusBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', alignItems: 'center' },
  fbStatusBtnText: { fontSize: 8, fontWeight: '900', letterSpacing: 0.5, color: colors.onSurfaceVariant },
});
