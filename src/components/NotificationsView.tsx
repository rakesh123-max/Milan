import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useAppStore } from '../store';
import { AppNotification } from '../types';
import { useTranslation } from 'react-i18next';

export default function NotificationsView() {
  const { t } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    store.fetchNotifications().finally(() => setLoading(false));
  }, []);

  const handleNotificationPress = (notif: AppNotification) => {
    if (!notif.is_read) {
      store.markNotificationAsRead(notif.id);
    }
    
    if (notif.type === 'super_like' && notif.senderProfile) {
      // You could navigate to their profile or highlight them in discover
      const firstName = (notif.senderProfile.name || t('common.someone', 'Someone')).split(' ')[0];
      store.triggerToast(t('notifications.toast.reviewProfile', { name: firstName, defaultValue: `Review ${firstName}'s profile in Discover!` }));
    } else if (notif.type === 'match' || notif.type === 'super_match') {
      store.setActiveView('chat');
    }
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => store.setActiveView('discover')} style={s.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.onSurfaceVariant} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t('notifications.title', 'Notifications')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {(store.notifications || []).length === 0 ? (
          <View style={s.emptyState}>
            <Ionicons name="notifications-off-outline" size={64} color={colors.border} />
            <Text style={s.emptyText}>{t('notifications.empty.title', 'No new notifications')}</Text>
            <Text style={s.emptySubText}>{t('notifications.empty.subtitle', "When you get matches or Priority Stars, they'll show up here.")}</Text>
          </View>
        ) : (
          store.notifications.map(notif => (
            <TouchableOpacity 
              key={notif.id} 
              style={[s.notifCard, !notif.is_read && s.unreadCard]}
              onPress={() => handleNotificationPress(notif)}
            >
              <View style={s.iconWrapper}>
                {notif.type === 'super_like' ? (
                  <View style={[s.iconCircle, { backgroundColor: 'rgba(255, 160, 0, 0.2)' }]}>
                    <Ionicons name="star" size={24} color={colors.warning} />
                  </View>
                ) : notif.type === 'super_match' ? (
                  <View style={[s.iconCircle, { backgroundColor: 'rgba(255, 160, 0, 0.2)' }]}>
                    <Ionicons name="sparkles" size={24} color={colors.warning} />
                  </View>
                ) : notif.type === 'match' ? (
                  <View style={[s.iconCircle, { backgroundColor: 'rgba(255, 100, 100, 0.2)' }]}>
                    <Ionicons name="heart" size={24} color={colors.primary} />
                  </View>
                ) : (
                  <View style={[s.iconCircle, { backgroundColor: colors.surfaceContainer }]}>
                    <Ionicons name="notifications" size={24} color={colors.white} />
                  </View>
                )}
                {notif.senderProfile?.imageUrl && (
                  <Image source={{ uri: notif.senderProfile.imageUrl }} style={s.avatar} />
                )}
              </View>

              <View style={s.textContainer}>
                <Text style={[s.title, !notif.is_read && s.unreadTitle]}>{notif.title}</Text>
                <Text style={s.message} numberOfLines={2}>{notif.message}</Text>
                <Text style={s.time}>{new Date(notif.created_at).toLocaleDateString()} {t('common.at', 'at')} {new Date(notif.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
              </View>
              
              {!notif.is_read && <View style={s.unreadDot} />}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.white },
  content: { padding: 16, flexGrow: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
  emptyText: { color: colors.white, fontSize: 18, fontWeight: '700', marginTop: 16 },
  emptySubText: { color: colors.onSurfaceVariant, fontSize: 14, textAlign: 'center', marginTop: 8, paddingHorizontal: 32 },
  notifCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.borderLight },
  unreadCard: { backgroundColor: colors.surfaceContainer, borderColor: 'rgba(255, 255, 255, 0.2)' },
  iconWrapper: { position: 'relative', marginRight: 16 },
  iconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avatar: { position: 'absolute', bottom: -4, right: -4, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.surface },
  textContainer: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: colors.white, marginBottom: 4 },
  unreadTitle: { fontWeight: '800' },
  message: { fontSize: 14, color: colors.onSurfaceVariant, marginBottom: 6 },
  time: { fontSize: 12, color: colors.onSurfaceVariant, opacity: 0.7 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, marginLeft: 12 },
});
