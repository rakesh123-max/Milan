import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  Image, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform,
  Keyboard,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserProfile, ChatMessage } from '../types';
import { supabase } from '../supabase';
import { useAppStore } from '../store';
import { useTheme } from '../theme';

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
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const { conversations, activeChatProfile, setActiveChatProfile, isLoadingChats } = store;
  const sUser = store.supabaseUser;
  const isVerified = store.currentUser?.verificationStatus === 'approved';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [showMatchCelebration, setShowMatchCelebration] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const scrollToBottom = () => scrollViewRef.current?.scrollToEnd({ animated: true });

  useEffect(() => {
    const timer = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timer);
  }, [messages]);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', scrollToBottom);
    return () => showSub.remove();
  }, []);

  useEffect(() => {
    if (!sUser || !activeChatProfile) return;
    let messageSub: any = null;

    const initChat = async () => {
      const { data: matches } = await supabase.from('matches').select('*').or(`user_one_id.eq.${sUser.id},user_two_id.eq.${sUser.id}`);
      const match = matches?.find(m => m.user_one_id === activeChatProfile.id || m.user_two_id === activeChatProfile.id);
      if (!match) return;
      const { data: chat } = await supabase.from('chats').select('id').eq('match_id', match.id).single();
      if (!chat) return;
      const chatId = chat.id;
      store.markMessagesAsRead(chatId);
      const { data: msgsData } = await supabase.from('messages').select('*').eq('chat_id', chatId).order('created_at', { ascending: true });
      if (msgsData) {
        const formatted = msgsData.map(m => ({
          id: m.id, profilesId: match.id,
          sender: m.sender_id === sUser.id ? 'user' : m.sender_id === 'system' ? 'system' : 'match',
          text: m.message_content, timestamp: new Date(m.created_at), isRead: m.is_read,
        }));
        setMessages(formatted as any);
        if (formatted.length === 1 && formatted[0].sender === 'system' && !showMatchCelebration) {
          setShowMatchCelebration(true);
          setTimeout(() => setShowMatchCelebration(false), 4000);
        }
      }
      messageSub = supabase.channel(`public:messages:chat_id=eq.${chatId}-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
          if (payload.eventType === 'INSERT') {
            const m = payload.new as any;
            const newMsg = { id: m.id, profilesId: match.id, sender: m.sender_id === sUser.id ? 'user' : m.sender_id === 'system' ? 'system' : 'match', text: m.message_content, timestamp: new Date(m.created_at), isRead: m.is_read };
            setMessages(prev => { if (prev.some(item => item.id === m.id)) return prev; return [...prev, newMsg as any]; });
            if (m.sender_id !== sUser.id) store.markMessagesAsRead(chatId);
          } else if (payload.eventType === 'UPDATE') {
            const m = payload.new as any;
            setMessages(prev => prev.map(msg => msg.id === m.id ? { ...msg, isRead: m.is_read } : msg));
          }
        }).subscribe();
    };
    initChat();
    return () => { if (messageSub) supabase.removeChannel(messageSub); };
  }, [store.supabaseUser, activeChatProfile]);

  const handleSend = async () => {
    if (!inputText.trim() || !sUser || !activeChatProfile) return;
    const newMsgText = inputText.trim();
    setInputText('');
    try {
      const { data: matches } = await supabase.from('matches').select('*').or(`user_one_id.eq.${sUser.id},user_two_id.eq.${sUser.id}`);
      const match = matches?.find(m => m.user_one_id === activeChatProfile.id || m.user_two_id === activeChatProfile.id);
      if (!match) return;
      const { data: chat } = await supabase.from('chats').select('id').eq('match_id', match.id).single();
      if (!chat) return;
      const tempId = Math.random().toString();
      const optimisticMsg: ChatMessage = { id: tempId, profilesId: match.id, sender: 'user', text: newMsgText, timestamp: new Date(), isRead: false };
      setMessages(prev => [...prev, optimisticMsg]);
      const { data: newMsg } = await supabase.from('messages').insert({ chat_id: chat.id, sender_id: sUser.id, message_content: newMsgText }).select().single();
      if (newMsg) {
        setMessages(prev => prev.map(msg => msg.id === tempId ? { id: newMsg.id, profilesId: match.id, sender: 'user', text: newMsg.message_content, timestamp: new Date(newMsg.created_at), isRead: newMsg.is_read } : msg));
      }
      await supabase.from('chats').update({ last_message: newMsgText, last_message_at: new Date().toISOString() }).eq('id', chat.id);
    } catch (err) {
      console.error('Error sending message:', err);
      store.triggerToast('Failed to send message.');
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
        <Text style={s.lockedTitle}>Messaging Locked</Text>
        <Text style={s.lockedSubtitle}>
          Your profile is currently <Text style={{ fontWeight: '700', color: colors.white, textTransform: 'uppercase' }}>{store.currentUser?.verificationStatus}</Text>.
          You must be fully verified by our admin team before you can view matches or send messages.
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
            <Image source={{ uri: activeChatProfile.imageUrl }} style={s.chatHeaderAvatar} />
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={s.chatHeaderName}>{activeChatProfile.name}</Text>
                {activeChatProfile.isVerified && <Ionicons name="checkmark-circle" size={14} color={colors.success} />}
              </View>
              <Text style={s.chatHeaderSub}>{activeChatProfile.city} • {activeChatProfile.compatibilityPct || 85}% Match</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <ScrollView ref={scrollViewRef} style={s.messagesArea} contentContainerStyle={{ paddingVertical: 16 }}>
          {showMatchCelebration && (
            <View style={s.celebrationCard}>
              <Ionicons name="heart" size={32} color={colors.primary} />
              <Text style={s.celebrationTitle}>It's a Match!</Text>
              <Text style={s.celebrationSub}>You and {activeChatProfile.name.split(' ')[0]} have liked each other.</Text>
            </View>
          )}

          {messages.length === 0 && !showMatchCelebration && (
            <View style={s.emptyChat}>
              <View style={s.emptyChatIcon}>
                <Ionicons name="hand-right" size={24} color={colors.primary} />
              </View>
              <Text style={s.emptyChatTitle}>Say Namaste to {activeChatProfile.name.split(' ')[0]}</Text>
              <Text style={s.emptyChatSub}>Send a message or an icebreaker to start the conversation.</Text>
            </View>
          )}

          {messages.map((msg, idx) => {
            const isUser = msg.sender === 'user';
            const isSystem = msg.sender === 'system';

            if (isSystem) {
              return (
                <View key={msg.id} style={s.systemMsgWrap}>
                  <View style={s.systemMsgBubble}>
                    <Text style={s.systemMsgText}>{msg.text}</Text>
                  </View>
                </View>
              );
            }

            const showTime = idx === 0 || (msg.timestamp.getTime() - messages[idx - 1].timestamp.getTime() > 1000 * 60 * 30);

            return (
              <View key={msg.id} style={[s.msgRow, isUser ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                {showTime && (
                  <View style={s.timeChip}>
                    <Text style={s.timeChipText}>{formatMessageTime(msg.timestamp)}</Text>
                  </View>
                )}
                <View style={[s.msgBubble, isUser ? s.msgBubbleUser : s.msgBubbleMatch]}>
                  <Text style={s.msgText}>{msg.text}</Text>
                  <View style={s.msgMeta}>
                    <Text style={[s.msgTime, isUser ? { color: 'rgba(0,0,0,0.8)' } : { color: colors.onSurfaceVariant }]}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                    </Text>
                    {isUser && (
                      <Ionicons name={msg.isRead ? "checkmark-done" : "checkmark"} size={12} color={msg.isRead ? "#fff" : "rgba(0,0,0,0.6)"} />
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Chat Input */}
        <View style={s.inputBar}>
          <View style={s.inputWrap}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Message..."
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
      </KeyboardAvoidingView>
    );
  }

  // RENDER LIST OF CONVERSATIONS
  return (
    <View style={s.listContainer}>
      <View style={s.listHeader}>
        <View style={s.listHeaderTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="chatbubbles" size={20} color={colors.success} />
            <Text style={s.listTitle}>Conversations</Text>
          </View>
          <View style={s.countBadge}>
            <Text style={s.countBadgeText}>{conversations.length}</Text>
          </View>
        </View>

        {/* New Matches */}
        <View>
          <Text style={s.sectionLabel}>NEW MATCHES</Text>
          {isLoadingChats ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[1, 2, 3].map(i => <View key={i} style={s.skelCircle} />)}
            </View>
          ) : newMatches.length === 0 ? (
            <Text style={s.emptyMatchText}>No new matches. Keep swiping!</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {newMatches.map((profile) => (
                <TouchableOpacity key={profile.id} style={s.matchItem} onPress={() => setActiveChatProfile(profile)}>
                  <View style={s.matchAvatarWrap}>
                    <Image source={{ uri: profile.imageUrl }} style={s.matchAvatar} />
                  </View>
                  <Text style={s.matchName} numberOfLines={1}>{profile.name.split(' ')[0]}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Recent Chats */}
      <ScrollView style={s.recentList}>
        <Text style={s.recentLabel}>RECENT CHATS</Text>
        
        {isLoadingChats ? (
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
        ) : recentChats.length === 0 ? (
          <View style={s.emptyRecent}>
            <Ionicons name="chatbubble-outline" size={48} color={colors.onSurfaceVariant} />
            <Text style={s.emptyRecentTitle}>No active chats</Text>
            <Text style={s.emptyRecentSub}>Tap a new match above to start your companion journey.</Text>
          </View>
        ) : (
          recentChats.map((profile) => {
            const unreadCount = profile.unreadCount || 0;
            const lastTime = formatMessageTime(profile.lastMessageAt);
            return (
              <TouchableOpacity key={profile.id} onPress={() => setActiveChatProfile(profile)} style={s.chatRow}>
                <View style={s.chatRowAvatarWrap}>
                  <Image source={{ uri: profile.imageUrl }} style={s.chatRowAvatar} />
                  <View style={s.onlineDot} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={s.chatRowTopLine}>
                    <Text style={s.chatRowName} numberOfLines={1}>{profile.name}</Text>
                    <Text style={s.chatRowTime}>{lastTime}</Text>
                  </View>
                  <View style={s.chatRowBottomLine}>
                    <Text style={s.chatRowLastMsg} numberOfLines={1}>{profile.lastMessage || 'Tap to start conversation'}</Text>
                    {unreadCount > 0 && (
                      <View style={s.unreadBadge}>
                        <Text style={s.unreadBadgeText}>{unreadCount}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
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
  chatHeaderAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: 12 },
  chatHeaderName: { fontWeight: '700', color: colors.white, fontSize: 14, marginRight: 4 },
  chatHeaderSub: { fontSize: 10, color: colors.onSurfaceVariant, fontWeight: '500' },
  messagesArea: { flex: 1, backgroundColor: '#0b141a', paddingHorizontal: 16 },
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
  timeChip: { backgroundColor: 'rgba(34,34,37,0.5)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: colors.borderLight, marginBottom: 8, alignSelf: 'center' },
  timeChipText: { fontSize: 9, fontWeight: '600', color: 'rgba(160,160,160,0.8)' },
  msgBubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, elevation: 1 },
  msgBubbleUser: { backgroundColor: colors.primary, borderTopRightRadius: 0 },
  msgBubbleMatch: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderTopLeftRadius: 0 },
  msgText: { fontSize: 13.5, lineHeight: 20, color: colors.white, marginRight: 48 },
  msgMeta: { position: 'absolute', bottom: 4, right: 8, flexDirection: 'row', alignItems: 'center', gap: 4, opacity: 0.7 },
  msgTime: { fontSize: 8 },
  inputBar: { padding: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 32 },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)', padding: 4, paddingLeft: 12, paddingRight: 4 },
  textInput: { flex: 1, color: colors.white, fontSize: 14, maxHeight: 96, minHeight: 36, paddingTop: 10, paddingBottom: 10 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: 8, marginBottom: 4 },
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
