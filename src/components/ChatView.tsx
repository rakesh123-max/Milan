import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  Image, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  FlatList,
  KeyboardAvoidingView, 
  Platform,
  Keyboard,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { UserProfile, ChatMessage } from '../types';
import { supabase } from '../supabase';
import { useAppStore } from '../store';
import { useTheme } from '../theme';
import { trackFirstMessageSent } from '../analytics';
import { useTranslation } from 'react-i18next';

interface ChatViewProps {
  onBack: () => void;
  onViewProfile: (profile: UserProfile) => void;
}

const formatMessageTime = (date: Date | string | null): string => {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffTime = today.getTime() - msgDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()];
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export default function ChatView({ onBack, onViewProfile }: ChatViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const { conversations, activeChatProfile, setActiveChatProfile, isLoadingChats, activeMessages } = store;
  const isVerified = store.currentUser?.verificationStatus === 'approved';

  const [inputText, setInputText] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[] | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      if (activeMessages && activeMessages.length > 0) {
        flatListRef.current?.scrollToEnd({ animated: true });
      }
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeMessages?.length]);

  useEffect(() => {
    if (activeChatProfile) {
      const conv = conversations.find(c => c.id === activeChatProfile.id);
      if (conv?.chatId) {
        store.fetchMessages(conv.chatId);
        store.markMessagesAsRead(conv.chatId);
      }
    } else {
      useAppStore.setState({ activeMessages: [] });
    }
  }, [activeChatProfile]);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', scrollToBottom);
    return () => showSub.remove();
  }, []);

  const handleSend = async () => {
    if (!inputText.trim() || !activeChatProfile) return;
    const msg = inputText.trim();
    setInputText('');
    
    if (editingMessageId) {
      await store.editMessage(editingMessageId, msg);
      setEditingMessageId(null);
      return;
    }

    // Find chatId
    const conv = conversations.find(c => c.id === activeChatProfile.id);
    if (conv?.chatId) {
      if (conv.lastMessage === 'Tap to start conversation') {
        trackFirstMessageSent(activeChatProfile.id);
      }
      await store.sendMessage(conv.chatId, msg);
    }
  };

  const handleImagePick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        uploadImage(result.assets[0].uri);
      }
    } catch (err) {
      console.error('Image pick error:', err);
      store.triggerToast('Only images are allowed.');
    }
  };

  const uploadImage = async (uri: string) => {
    if (!activeChatProfile) return;
    setIsUploading(true);
    try {
      const ext = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const conv = conversations.find(c => c.id === activeChatProfile.id);
      if (!conv?.chatId) throw new Error('Chat not found');

      const formData = new FormData();
      formData.append('file', {
        uri: uri,
        name: `upload.${ext}`,
        type: `image/${ext === 'png' ? 'png' : 'jpeg'}`,
      } as any);

      const path = `${conv.chatId}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage.from('chat-media').upload(path, formData, {
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const publicUrl = supabase.storage.from('chat-media').getPublicUrl(path).data.publicUrl;
      
      if (conv.lastMessage === 'Tap to start conversation') {
        trackFirstMessageSent(activeChatProfile.id);
      }
      
      await store.sendMessage(conv.chatId, publicUrl, 'image');

    } catch (err) {
      console.error('Upload error:', err);
      store.triggerToast('Failed to send image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAIAssist = async (type: 'starter' | 'reply_suggestion') => {
    if (store.currentUser?.premiumPlanType === 'free') {
      store.triggerToast('AI Assistant is a Premium feature.');
      store.setActiveView('premium');
      return;
    }

    setIsGeneratingAI(true);
    try {
      const context = type === 'starter' 
        ? { name: activeChatProfile?.name, interests: activeChatProfile?.interests, about: activeChatProfile?.about }
        : activeMessages.slice(-5).map(m => `${m.sender}: ${m.text}`);

      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: { feature_type: type, context }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      
      if (data?.result) {
        if (type === 'reply_suggestion') {
          const suggestions = data.result.split('\n').map((s: string) => s.trim().replace(/^-\s*/, '')).filter(Boolean);
          if (suggestions.length > 0) {
            setAiSuggestions(suggestions);
          } else {
            setInputText(data.result);
          }
        } else {
          setInputText(data.result);
        }
      }
    } catch (err) {
      console.error('AI Error:', err);
      store.triggerToast('Failed to generate AI response.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const newMatches = conversations.filter(c => c.lastMessage === 'Tap to start conversation');
  const recentChats = conversations.filter(c => c.lastMessage !== 'Tap to start conversation');

  if (!isVerified) {
    return (
      <View style={s.lockedContainer}>
        <View style={s.lockedIcon}>
          <Ionicons name="lock-closed" size={32} color={colors.error} />
        </View>
        <Text style={s.lockedTitle}>{t('chat.locked.title', 'Messaging Locked')}</Text>
        <Text style={s.lockedSubtitle}>
          {t('chat.locked.subtitle1', 'Your profile is currently ')}<Text style={{ fontWeight: '700', color: colors.white, textTransform: 'uppercase' }}>{String(t(`discover.kycModal.status.${store.currentUser?.verificationStatus}`, store.currentUser?.verificationStatus || ''))}</Text>.
          {t('chat.locked.subtitle2', ' You must be fully verified by our admin team before you can view matches or send messages.')}
        </Text>
      </View>
    );
  }

  if (activeChatProfile) {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.chatContainer}>
        {/* Chat Header */}
        <View style={s.chatHeader}>
          <TouchableOpacity onPress={() => setActiveChatProfile(null)} style={{ padding: 8, marginRight: 4 }}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onViewProfile(activeChatProfile)} style={s.chatHeaderProfile}>
            <View style={s.chatHeaderAvatarContainer}>
              <Image 
                source={{ uri: (activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) ? 'https://ui-avatars.com/api/?name=Blocked&background=333&color=fff' : activeChatProfile.imageUrl }} 
                style={s.chatHeaderAvatar} 
              />
              {activeChatProfile.isOnline && !(activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) && <View style={s.onlineIndicator} />}
            </View>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={s.chatHeaderName}>
                  {(activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) ? t('chat.blockedUser', 'Blocked User') : activeChatProfile.name}
                </Text>
                {activeChatProfile.isVerified && !(activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) && <Ionicons name="checkmark-circle" size={14} color={colors.success} />}
              </View>
              <Text style={s.chatHeaderSub}>{activeChatProfile.isOnline && !(activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) ? t('chat.online', 'Online') : t('chat.offline', 'Offline')}</Text>
              <Text style={s.chatHeaderLocation}>{(activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) ? t('chat.unknownLocation', 'Unknown') : activeChatProfile.city}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowMoreMenu(!showMoreMenu)} style={{ padding: 8 }}>
            <Ionicons name="ellipsis-vertical" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* More Menu */}
        {showMoreMenu && (
          <View style={s.moreMenu}>
            <TouchableOpacity 
              style={s.moreMenuItem}
              onPress={() => {
                if (activeChatProfile.isBlockedByMe) {
                  store.unblockUser(activeChatProfile.id);
                } else {
                  store.blockUser(activeChatProfile.id);
                }
                setShowMoreMenu(false);
              }}
            >
              <Ionicons name={activeChatProfile.isBlockedByMe ? "checkmark-circle" : "ban"} size={16} color={activeChatProfile.isBlockedByMe ? colors.success : colors.error} />
              <Text style={[s.moreMenuText, { color: activeChatProfile.isBlockedByMe ? colors.success : colors.error }]}>
                {activeChatProfile.isBlockedByMe ? t('chat.menu.unblock', 'Unblock User') : t('chat.menu.block', 'Block User')}
              </Text>
            </TouchableOpacity>
            <View style={s.moreMenuDivider} />
            <TouchableOpacity 
              style={s.moreMenuItem}
              onPress={() => {
                store.deleteConversation(activeChatProfile.id);
                setShowMoreMenu(false);
              }}
            >
              <Ionicons name="trash" size={16} color={colors.error} />
              <Text style={[s.moreMenuText, { color: colors.error }]}>{t('chat.menu.deleteChat', 'Delete Chat')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={activeMessages}
          keyExtractor={(msg) => msg.id}
          style={s.messagesArea}
          contentContainerStyle={{ paddingVertical: 16 }}
          ListEmptyComponent={
            <View style={s.emptyChat}>
              <View style={s.emptyChatIcon}>
                <Ionicons name="hand-right" size={24} color={colors.primary} />
              </View>
              <Text style={s.emptyChatTitle}>{t('chat.empty.title', 'Say Namaste to')} {(activeChatProfile.name || '').split(' ')[0]}</Text>
              <Text style={s.emptyChatSub}>{t('chat.empty.subtitle', 'Send a message or an icebreaker to start the conversation.')}</Text>
            </View>
          }
          renderItem={({ item: msg, index: idx }) => {
            const isUser = msg.sender === 'user';
            const isSystem = msg.sender === 'system';

            if (isSystem) {
              return (
                <View style={s.systemMsgWrap}>
                  <View style={s.systemMsgBubble}>
                    <Text style={s.systemMsgText}>{msg.text}</Text>
                  </View>
                </View>
              );
            }

            const showTime = idx === 0 || (activeMessages && activeMessages[idx - 1] && (msg.timestamp.getTime() - activeMessages[idx - 1].timestamp.getTime() > 1000 * 60 * 30));

            return (
              <View style={[s.msgRow, isUser ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                {showTime && (
                  <View style={s.timeChip}>
                    <Text style={s.timeChipText}>{formatMessageTime(msg.timestamp)}</Text>
                  </View>
                )}
                <TouchableOpacity 
                  activeOpacity={0.8}
                  delayLongPress={250}
                  onLongPress={() => {
                    console.log('Long press triggered on message:', msg.id, 'isUser:', isUser, 'isDeleted:', msg.isDeleted);
                    if (!isUser || msg.isDeleted) return;
                    Alert.alert(
                      'Message Options',
                      'What would you like to do?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Edit', onPress: () => { setEditingMessageId(msg.id); setInputText(msg.text); } },
                        { text: 'Delete', onPress: () => store.deleteMessage(msg.id), style: 'destructive' }
                      ]
                    );
                  }}
                  style={[s.msgBubble, isUser ? s.msgBubbleUser : s.msgBubbleMatch, msg.isDeleted && { opacity: 0.7, backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}
                >
                  {msg.isDeleted ? (
                    <Text style={[isUser ? s.msgTextUser : s.msgTextMatch, { fontStyle: 'italic', color: colors.onSurfaceVariant }]}>{msg.text}</Text>
                  ) : msg.imageUrl ? (
                    <Image source={{ uri: msg.imageUrl }} style={{ width: 200, height: 200, borderRadius: 8, marginBottom: 4 }} />
                  ) : (
                    <Text style={isUser ? s.msgTextUser : s.msgTextMatch}>{msg.text}</Text>
                  )}
                  <View style={s.msgMeta}>
                    <Text style={isUser ? s.msgTimeUser : s.msgTimeMatch}>
                      {msg.isEdited && !msg.isDeleted ? '(edited) ' : ''}{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                    </Text>
                    {isUser && !msg.isDeleted && (
                      <Ionicons name={msg.isRead ? "checkmark-done" : "checkmark"} size={12} color={msg.isRead ? colors.white : colors.onSurfaceVariant} />
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            );
          }}
        />

        {/* AI Suggestions Drawer */}
        {aiSuggestions && (
          <View style={s.aiSuggestionsDrawer}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.tertiary, textTransform: 'uppercase' }}>✨ {t('chat.ai.title', 'AI Suggestions')}</Text>
              <TouchableOpacity onPress={() => setAiSuggestions(null)}>
                <Ionicons name="close" size={20} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 150 }} showsVerticalScrollIndicator={false}>
              {aiSuggestions.map((suggestion, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  style={s.aiSuggestionItem}
                  onPress={() => {
                    setInputText(suggestion);
                    setAiSuggestions(null);
                  }}
                >
                  <Text style={s.aiSuggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Chat Input */}
        {(activeChatProfile.isBlockedByMe || activeChatProfile.hasBlockedMe) ? (
          <View style={[s.inputBar, { alignItems: 'center', paddingVertical: 24 }]}>
             <Ionicons name="ban" size={24} color={colors.error} style={{ marginBottom: 8 }} />
             <Text style={{ color: colors.error, fontWeight: '700', marginBottom: activeChatProfile.isBlockedByMe ? 16 : 0 }}>
               {activeChatProfile.isBlockedByMe ? t('chat.blocked.byMe', 'You have blocked this user.') : t('chat.blocked.byThem', 'You are blocked.')}
             </Text>
             {activeChatProfile.isBlockedByMe && (
               <TouchableOpacity 
                 style={{ backgroundColor: colors.surfaceContainerHigh, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 9999, borderWidth: 1, borderColor: colors.borderLight }}
                 onPress={() => store.unblockUser(activeChatProfile.id)}
               >
                 <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>{t('chat.menu.unblock', 'Unblock User')}</Text>
               </TouchableOpacity>
             )}
          </View>
        ) : (
          <View style={s.inputBar}>
            {editingMessageId && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surfaceContainerHigh, padding: 12, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: colors.borderLight }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="pencil" size={16} color={colors.primary} />
                  <Text style={{ color: colors.white, fontSize: 13, marginLeft: 8, fontWeight: '700' }}>Editing Message</Text>
                </View>
                <TouchableOpacity onPress={() => { setEditingMessageId(null); setInputText(''); }} style={{ padding: 4 }}>
                  <Ionicons name="close" size={20} color={colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            )}
            <View style={{ flexDirection: 'row', marginBottom: 8, gap: 8 }}>
              {activeMessages.length === 0 ? (
                <TouchableOpacity onPress={() => handleAIAssist('starter')} disabled={isGeneratingAI} style={s.aiBtn}>
                  <Ionicons name="sparkles" size={14} color={colors.tertiary} />
                  <Text style={s.aiBtnText}>{isGeneratingAI ? t('chat.ai.thinking', 'Thinking...') : t('chat.ai.starter', 'AI Starter')}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => handleAIAssist('reply_suggestion')} disabled={isGeneratingAI} style={s.aiBtn}>
                  <Ionicons name="sparkles" size={14} color={colors.tertiary} />
                  <Text style={s.aiBtnText}>{isGeneratingAI ? t('chat.ai.thinking', 'Thinking...') : t('chat.ai.reply', 'AI Reply Suggestion')}</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={s.inputWrap}>
              <TouchableOpacity onPress={handleImagePick} disabled={isUploading} style={{ padding: 8 }}>
                {isUploading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons name="image" size={24} color={colors.onSurfaceVariant} />
                )}
              </TouchableOpacity>
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder={t('chat.inputPlaceholder', 'Message...')}
                placeholderTextColor={colors.onSurfaceVariant}
                multiline
                style={s.textInput}
              />
              <TouchableOpacity 
                onPress={handleSend}
                disabled={!inputText.trim()}
                style={[s.sendBtn, inputText.trim() ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceContainer }]}
              >
                <Ionicons name="send" size={16} color={inputText.trim() ? colors.white : colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    );
  }

  const renderChatItem = ({ item: profile }: { item: any }) => {
    const unreadCount = profile.unreadCount || 0;
    const lastTime = formatMessageTime(profile.lastMessageAt);
    const isBlocked = profile.isBlockedByMe || profile.hasBlockedMe;
    
    return (
      <TouchableOpacity onPress={() => setActiveChatProfile(profile)} style={s.chatRow}>
        <View style={s.chatRowAvatarWrap}>
          <Image 
            source={{ uri: isBlocked ? 'https://ui-avatars.com/api/?name=Blocked&background=333&color=fff' : profile.imageUrl }} 
            style={s.chatRowAvatar} 
          />
          {profile.isOnline && !isBlocked && <View style={s.onlineDot} />}
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.chatRowTopLine}>
            <Text style={s.chatRowName} numberOfLines={1}>{isBlocked ? t('chat.blockedUser', 'Blocked User') : profile.name}</Text>
            <Text style={s.chatRowTime}>{lastTime}</Text>
          </View>
          <View style={s.chatRowBottomLine}>
            <Text style={s.chatRowLastMsg} numberOfLines={1}>{profile.lastMessage}</Text>
            {unreadCount > 0 && (
              <View style={s.unreadBadge}>
                <Text style={s.unreadBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={s.listHeader}>
      <View style={s.listHeaderTop}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="chatbubbles" size={20} color={colors.success} />
          <Text style={s.listTitle}>{t('chat.list.title', 'Conversations')}</Text>
        </View>
        <View style={s.countBadge}>
          <Text style={s.countBadgeText}>{conversations.length}</Text>
        </View>
      </View>

      {/* New Matches */}
      <View>
        <Text style={s.sectionLabel}>{t('chat.list.newMatches', 'NEW MATCHES')}</Text>
        {isLoadingChats ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {[1, 2, 3].map(i => <View key={i} style={s.skelCircle} />)}
          </View>
        ) : newMatches.length === 0 ? (
          <Text style={s.emptyMatchText}>{t('chat.list.noNewMatches', 'No new matches. Keep swiping!')}</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {newMatches.map((profile) => (
              <TouchableOpacity key={profile.id} style={s.matchItem} onPress={() => setActiveChatProfile(profile)}>
                <View style={s.matchAvatarWrap}>
                  <Image source={{ uri: profile.imageUrl }} style={s.matchAvatar} />
                </View>
                <Text style={s.matchName} numberOfLines={1}>{(profile.name || '').split(' ')[0]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
      <Text style={[s.recentLabel, { marginTop: 16, marginBottom: 8 }]}>{t('chat.list.recentChats', 'RECENT CHATS')}</Text>
    </View>
  );

  const renderEmpty = () => {
    if (isLoadingChats) {
      return (
        <View style={{ padding: 16 }}>
          {[1, 2, 3].map(i => (
            <View key={i} style={s.skelRow}>
              <View style={s.skelCircle} />
              <View style={{ flex: 1 }}>
                <View style={[s.skelBar, { width: '50%', marginBottom: 8 }]} />
                <View style={[s.skelBar, { width: '75%' }]} />
              </View>
            </View>
          ))}
        </View>
      );
    }
    return (
      <View style={s.emptyRecent}>
        <Ionicons name="chatbubble-outline" size={48} color={colors.onSurfaceVariant} />
        <Text style={s.emptyRecentTitle}>{t('chat.list.emptyRecentTitle', 'No active chats')}</Text>
        <Text style={s.emptyRecentSub}>{t('chat.list.emptyRecentSub', 'Tap a new match above to start your companion journey.')}</Text>
      </View>
    );
  };

  // RENDER LIST OF CONVERSATIONS
  return (
    <View style={s.listContainer}>
      <FlatList
        data={recentChats}
        keyExtractor={item => item.id}
        renderItem={renderChatItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{ paddingBottom: 24 }}
        style={s.recentList}
      />
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  lockedContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  lockedIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,100,100,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 24, borderWidth: 1, borderColor: 'rgba(255,100,100,0.2)' },
  lockedTitle: { fontSize: 24, fontWeight: '900', color: colors.white, marginBottom: 12, letterSpacing: -0.5 },
  lockedSubtitle: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22 },
  chatContainer: { flex: 1, backgroundColor: colors.background },
  chatHeader: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, zIndex: 20 },
  chatHeaderProfile: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  chatHeaderAvatarContainer: { position: 'relative', marginRight: 12 },
  chatHeaderAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  onlineIndicator: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: '#00D084', borderWidth: 2, borderColor: colors.surface },
  chatHeaderName: { fontWeight: '700', color: colors.onSurface, fontSize: 14, marginRight: 4 },
  chatHeaderSub: { fontSize: 10, color: colors.onSurfaceVariant, fontWeight: '500' },
  chatHeaderLocation: { fontSize: 9, color: colors.onSurfaceVariant, fontWeight: '400', marginTop: 2 },
  moreMenu: { position: 'absolute', top: 56, right: 8, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, zIndex: 25, minWidth: 160, overflow: 'hidden' },
  moreMenuItem: { paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  moreMenuText: { fontSize: 13, fontWeight: '500' },
  moreMenuDivider: { height: 1, backgroundColor: colors.border },
  messagesArea: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
  celebrationCard: { alignSelf: 'center', backgroundColor: colors.surfaceContainer, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)', alignItems: 'center', marginBottom: 24, width: '80%' },
  celebrationTitle: { fontWeight: '700', color: colors.white, fontSize: 18, letterSpacing: -0.5, marginTop: 8 },
  celebrationSub: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 4, textAlign: 'center' },
  emptyChat: { alignItems: 'center', justifyContent: 'center', marginTop: 40, opacity: 0.6 },
  emptyChatIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  emptyChatTitle: { fontSize: 14, fontWeight: '600', color: colors.white },
  emptyChatSub: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 4, textAlign: 'center', width: '66%' },
  systemMsgWrap: { alignItems: 'center', marginVertical: 12 },
  systemMsgBubble: { backgroundColor: colors.surfaceContainer, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  systemMsgText: { fontSize: 10, fontWeight: '600', color: colors.onSurfaceVariant, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1 },
  msgRow: { marginBottom: 12 },
  timeChip: { backgroundColor: 'rgba(175, 175, 202, 0.5)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: colors.borderLight, marginBottom: 8, alignSelf: 'center' },
  timeChipText: { fontSize: 9, fontWeight: '600', color: 'rgba(160,160,160,0.8)' },
  msgBubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, elevation: 1 },
  msgBubbleUser: { backgroundColor: colors.primary, borderTopRightRadius: 0 },
  msgBubbleMatch: { backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.borderLight, borderTopLeftRadius: 0 },
  msgTextUser: { fontSize: 13.5, lineHeight: 20, color: '#FFFFFF', marginRight: 48 },
  msgTextMatch: { fontSize: 13.5, lineHeight: 20, color: colors.onSurface, marginRight: 48 },
  msgMeta: { position: 'absolute', bottom: 4, right: 8, flexDirection: 'row', alignItems: 'center', gap: 4, opacity: 0.7 },
  msgTimeUser: { fontSize: 8, color: 'rgba(255,255,255,0.7)' },
  msgTimeMatch: { fontSize: 8, color: colors.onSurfaceVariant },
  inputBar: { padding: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'column', paddingBottom: 32 },
  aiBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.tertiaryContainer, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.tertiary },
  aiBtnText: { fontSize: 10, fontWeight: '700', color: colors.tertiary, marginLeft: 6 },
  inputWrap: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)', padding: 4, paddingLeft: 12, paddingRight: 4 },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    color: colors.onSurface,
    paddingHorizontal: 8,
    paddingTop: 12,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  aiSuggestionsDrawer: {
    backgroundColor: colors.surfaceContainer,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  aiSuggestionItem: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  aiSuggestionText: {
    color: colors.onSurface,
    fontSize: 14,
    lineHeight: 20,
  },
  listContainer: { flex: 1, backgroundColor: colors.background },
  listHeader: { padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surfaceContainer },
  listHeaderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  listTitle: { fontSize: 18, fontWeight: '700', color: colors.white, letterSpacing: -0.5, marginLeft: 8 },
  countBadge: { backgroundColor: '#008069', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 },
  countBadgeText: { color: colors.white, fontSize: 10, fontWeight: '900' },
  sectionLabel: { fontSize: 10, fontWeight: '900', color: colors.success, letterSpacing: 2, marginBottom: 8 },
  skelCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.1)' },
  emptyMatchText: { fontSize: 10, color: colors.onSurfaceVariant, fontStyle: 'italic', paddingVertical: 8 },
  matchItem: { alignItems: 'center', marginRight: 16 },
  matchAvatarWrap: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(255,126,95,0.5)', padding: 2 },
  matchAvatar: { width: '100%', height: '100%', borderRadius: 24 },
  matchName: { fontSize: 10, fontWeight: '700', color: colors.white, marginTop: 4, width: 48, textAlign: 'center' },
  recentList: { flex: 1, backgroundColor: colors.surface, paddingTop: 16 },
  recentLabel: { fontSize: 10, fontWeight: '900', color: colors.onSurfaceVariant, letterSpacing: 2, paddingHorizontal: 16, marginBottom: 8 },
  skelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  skelBar: { height: 12, backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 6 },
  emptyRecent: { alignItems: 'center', justifyContent: 'center', marginTop: 80, opacity: 0.6 },
  emptyRecentTitle: { fontSize: 14, fontWeight: '600', color: colors.white, marginTop: 16 },
  emptyRecentSub: { fontSize: 10, color: colors.onSurfaceVariant, marginTop: 4, textAlign: 'center', width: '66%' },
  chatRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  chatRowAvatarWrap: { position: 'relative', marginRight: 16 },
  chatRowAvatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.border },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, backgroundColor: colors.success, borderRadius: 6, borderWidth: 2, borderColor: colors.surface },
  chatRowTopLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  chatRowName: { fontWeight: '700', color: colors.white, fontSize: 14 },
  chatRowTime: { fontSize: 9, color: colors.onSurfaceVariant, fontWeight: '500' },
  chatRowBottomLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatRowLastMsg: { fontSize: 12, color: colors.onSurfaceVariant, flex: 1, paddingRight: 16 },
  unreadBadge: { backgroundColor: colors.primary, borderRadius: 9999, paddingHorizontal: 6, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  unreadBadgeText: { color: colors.white, fontSize: 9, fontWeight: '900' },
});
