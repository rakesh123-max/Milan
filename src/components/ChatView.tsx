import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, ChatMessage } from '../types';
import { supabase } from '../supabase';
import { useAppStore } from '../store';

interface ChatViewProps {
  onBack: () => void;
  onViewProfile: (profile: UserProfile) => void;
}

// Hinge-Style Timestamp Formatting Utility
const formatMessageTime = (date: Date | string | null): string => {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  const now = new Date();
  
  // Reset hours to compare dates strictly
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffTime = today.getTime() - msgDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[d.getDay()];
  } else {
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
};

export default function ChatView({ onBack, onViewProfile }: ChatViewProps) {
  const store = useAppStore();
  const { conversations, activeChatProfile, setActiveChatProfile, isLoadingChats } = store;
  const sUser = store.supabaseUser;
  const isVerified = store.currentUser?.verificationStatus === 'approved';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showMatchCelebration, setShowMatchCelebration] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const timer = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timer);
  }, [messages, isTyping]);

  // Load Messages & Sync Read Ticks
  useEffect(() => {
    const sUser = store.supabaseUser;
    if (!sUser || !activeChatProfile) return;

    let messageSub: any = null;

    const initChat = async () => {
      // Find the match
      const { data: matches } = await supabase.from('matches')
        .select('*')
        .or(`user_one_id.eq.${sUser.id},user_two_id.eq.${sUser.id}`);
        
      const match = matches?.find(m => m.user_one_id === activeChatProfile.id || m.user_two_id === activeChatProfile.id);
      if (!match) return;

      const { data: chat } = await supabase.from('chats').select('id').eq('match_id', match.id).single();
      if (!chat) return;

      const chatId = chat.id;

      // Mark incoming messages as read instantly upon entry
      store.markMessagesAsRead(chatId);

      const { data: msgsData } = await supabase.from('messages').select('*').eq('chat_id', chatId).order('created_at', { ascending: true });
      if (msgsData) {
        const formatted = msgsData.map(m => ({
          id: m.id,
          profilesId: match.id,
          sender: m.sender_id === sUser.id ? 'user' : m.sender_id === 'system' ? 'system' : 'match',
          text: m.message_content,
          timestamp: new Date(m.created_at),
          isRead: m.is_read,
        }));
        setMessages(formatted as any);
        
        if (formatted.length === 1 && formatted[0].sender === 'system' && !showMatchCelebration) {
          setShowMatchCelebration(true);
          setTimeout(() => setShowMatchCelebration(false), 4000);
        }
      }

      // Realtime listener for this chat room
      messageSub = supabase.channel(`public:messages:chat_id=eq.${chatId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
          if (payload.eventType === 'INSERT') {
            const m = payload.new as any;
            const newMsg = {
              id: m.id,
              profilesId: match.id,
              sender: m.sender_id === sUser.id ? 'user' : m.sender_id === 'system' ? 'system' : 'match',
              text: m.message_content,
              timestamp: new Date(m.created_at),
              isRead: m.is_read,
            };
            setMessages(prev => {
              // Avoid duplicate inserts
              if (prev.some(item => item.id === m.id)) return prev;
              return [...prev, newMsg as any];
            });

            // Mark as read immediately if chat window is open and the message is from the other user
            if (m.sender_id !== sUser.id) {
              store.markMessagesAsRead(chatId);
            }
          } else if (payload.eventType === 'UPDATE') {
            const m = payload.new as any;
            // Update read statuses in local state when read ticks arrive
            setMessages(prev => prev.map(msg => msg.id === m.id ? { ...msg, isRead: m.is_read } : msg));
          }
        }).subscribe();
    };

    initChat();

    return () => {
      if (messageSub) supabase.removeChannel(messageSub);
    };
  }, [store.supabaseUser, activeChatProfile]);

  const handleSend = async () => {
    const sUser = store.supabaseUser;
    if (!inputText.trim() || !sUser || !activeChatProfile) return;

    const newMsgText = inputText.trim();
    setInputText('');

    try {
      const { data: matches } = await supabase.from('matches')
        .select('*')
        .or(`user_one_id.eq.${sUser.id},user_two_id.eq.${sUser.id}`);
        
      const match = matches?.find(m => m.user_one_id === activeChatProfile.id || m.user_two_id === activeChatProfile.id);
      if (!match) return;

      const { data: chat } = await supabase.from('chats').select('id').eq('match_id', match.id).single();
      if (!chat) return;

      // Optimistic delivery feedback (Append locally immediately in "sending" state)
      const tempId = Math.random().toString();
      const optimisticMsg: ChatMessage = {
        id: tempId,
        profilesId: match.id,
        sender: 'user',
        text: newMsgText,
        timestamp: new Date(),
        isRead: false
      };
      setMessages(prev => [...prev, optimisticMsg]);

      const { data: newMsg } = await supabase.from('messages').insert({
        chat_id: chat.id,
        sender_id: sUser.id,
        message_content: newMsgText
      }).select().single();

      // Replace optimistic message with actual db record once inserted
      if (newMsg) {
        setMessages(prev => prev.map(msg => msg.id === tempId ? {
          id: newMsg.id,
          profilesId: match.id,
          sender: 'user',
          text: newMsg.message_content,
          timestamp: new Date(newMsg.created_at),
          isRead: newMsg.is_read
        } : msg));
      }

      await supabase.from('chats').update({ 
        last_message: newMsgText, 
        last_message_at: new Date().toISOString() 
      }).eq('id', chat.id);

    } catch (err) {
      console.error('Error sending message:', err);
      store.triggerToast('Failed to send message.');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
  };

  // Filter matches for Tinder-style "New Matches" (no messaging history) vs "Recent Chats" (already messaged)
  const newMatches = conversations.filter(c => c.lastMessage === 'Tap to start conversation');
  const recentChats = conversations.filter(c => c.lastMessage !== 'Tap to start conversation');

  return (
    <div className="w-full max-w-5xl mx-auto h-[calc(100vh-140px)] md:h-[84vh] bg-surface flex border border-outline-variant/20 rounded-2xl overflow-hidden shadow-2xl relative z-10 animate-scale-in">
      
      {!isVerified && (
        <div className="absolute inset-0 z-50 bg-[#0b141a]/95 backdrop-blur-lg flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mb-6 border border-red-500/20">
            <span className="material-symbols-outlined text-red-500 text-4xl material-icons-filled">lock</span>
          </div>
          <h2 className="text-2xl font-black text-white mb-3 tracking-tight">Messaging Locked</h2>
          <p className="text-sm text-gray-400 max-w-md leading-relaxed">
            Your profile is currently <strong className="text-white uppercase">{store.currentUser?.verificationStatus}</strong>.
            You must be fully verified by our admin team before you can view matches or send messages.
          </p>
        </div>
      )}

      {/* Left Sidebar - Chat List */}
      <div className={`w-full md:w-80 border-r border-outline-variant/20 bg-surface flex flex-col shrink-0 ${activeChatProfile ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-outline-variant/20 shrink-0 bg-surface-container/40">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-on-surface tracking-tight flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00a884] material-icons-filled">forum</span>
              Conversations
            </h2>
            <span className="bg-[#008069] text-white text-[10px] font-black px-2 py-0.5 rounded-full">
              {conversations.length}
            </span>
          </div>

          {/* New Matches Horizontal Scroll (Tinder Style) */}
          <div className="space-y-1.5">
            <h3 className="text-[10px] font-black text-[#00a884] uppercase tracking-widest pl-1 mb-1">New Matches</h3>
            {isLoadingChats ? (
              <div className="flex gap-3 py-1">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full skeleton-pulse bg-white/5 shrink-0" />
                ))}
              </div>
            ) : newMatches.length === 0 ? (
              <p className="text-[10px] text-gray-500 italic pl-1 py-1">No new matches. Keep swiping!</p>
            ) : (
              <div className="flex overflow-x-auto no-scrollbar gap-4 pb-2">
                {newMatches.map((profile) => (
                  <div 
                    key={profile.id} 
                    className="flex flex-col items-center gap-1 shrink-0 cursor-pointer hover:scale-105 transition-transform" 
                    onClick={() => setActiveChatProfile(profile)}
                  >
                    <div className={`w-12 h-12 rounded-full p-[2px] ${activeChatProfile?.id === profile.id ? 'bg-[#00a884]' : 'bg-white/10'}`}>
                      <img src={profile.imageUrl} alt={profile.name} className="w-full h-full rounded-full object-cover border border-surface" />
                    </div>
                    <span className="text-[10px] font-bold text-gray-300 truncate max-w-[50px] text-center">{profile.name.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto thin-scrollbar pt-2 bg-surface">
          <h3 className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest px-4 mb-2">Recent Chats</h3>
          {isLoadingChats ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-3">
                  <div className="w-12 h-12 rounded-full skeleton-pulse bg-white/5" />
                  <div className="flex-1 py-1 space-y-2">
                    <div className="h-3 w-1/2 skeleton-pulse bg-white/5 rounded-full" />
                    <div className="h-2 w-3/4 skeleton-pulse bg-white/5 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentChats.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center opacity-60 mt-10">
              <span className="material-symbols-outlined text-4xl mb-3 text-gray-500">chat_bubble_outline</span>
              <p className="text-sm font-semibold text-white">No active chats</p>
              <p className="text-[10px] text-gray-400 mt-1">Tap a new match above to start your companion journey.</p>
            </div>
          ) : (
            recentChats.map((profile) => {
              const isSelected = activeChatProfile?.id === profile.id;
              const unreadCount = profile.unreadCount || 0;
              const lastTime = formatMessageTime(profile.lastMessageAt);
              
              return (
                <button
                  key={profile.id}
                  onClick={() => setActiveChatProfile(profile)}
                  className={`w-full p-3.5 flex items-center gap-3 transition-colors text-left border-b border-white/5 last:border-0 ${
                    isSelected ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img src={profile.imageUrl} alt={profile.name} className="w-11 h-11 rounded-full object-cover border border-white/10" />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#25d366] rounded-full border-2 border-surface" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <h3 className="font-bold text-white text-sm truncate">{profile.name.split(' ')[0]}</h3>
                      <span className="text-[9px] text-gray-400 font-medium shrink-0">{lastTime}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <p className="text-xs text-gray-400 truncate font-normal flex-1 pr-2">
                        {profile.lastMessage || 'Tap to start conversation'}
                      </p>
                      {unreadCount > 0 && (
                        <span className="bg-[#00a884] text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Area - Active Chat */}
      <div className={`flex-1 flex flex-col bg-[#0b141a] relative ${activeChatProfile ? 'flex' : 'hidden md:flex'}`}>
        {activeChatProfile ? (
          <>
            {/* Chat Header - WhatsApp style */}
            <header className="p-3 bg-[#202c33] border-b border-white/5 flex items-center justify-between shrink-0 z-20 shadow-md">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setActiveChatProfile(null)} 
                  className="md:hidden w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 text-white transition-colors"
                >
                  <span className="material-symbols-outlined text-xl">arrow_back</span>
                </button>
                <img
                  src={activeChatProfile.imageUrl}
                  alt={activeChatProfile.name}
                  className="w-10 h-10 rounded-full object-cover border border-white/10 cursor-pointer hover:opacity-85 transition-opacity"
                  onClick={() => onViewProfile(activeChatProfile)}
                />
                <div className="cursor-pointer" onClick={() => onViewProfile(activeChatProfile)}>
                  <h3 className="font-bold text-white text-sm flex items-center gap-1">
                    {activeChatProfile.name}
                    {activeChatProfile.isVerified && <span className="material-symbols-outlined text-[#00a884] text-[14px] material-icons-filled">verified</span>}
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium">{activeChatProfile.city} • {activeChatProfile.compatibilityPct || 85}% Match</p>
                </div>
              </div>
              
              <div className="flex gap-1">
                <button className="w-9 h-9 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-300 hover:text-white transition-colors">
                  <span className="material-symbols-outlined text-lg">call</span>
                </button>
                <button className="w-9 h-9 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-300 hover:text-white transition-colors">
                  <span className="material-symbols-outlined text-lg">videocam</span>
                </button>
              </div>
            </header>

            {/* Messages Area - WhatsApp style bubble layout */}
            <div 
              className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3.5 thin-scrollbar flex flex-col"
              style={{
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.015) 1px, transparent 0)',
                backgroundSize: '16px 16px',
                backgroundColor: '#0b141a'
              }}
            >
              <AnimatePresence>
                {showMatchCelebration && (
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="self-center bg-surface-container p-4 text-center my-4 rounded-2xl shadow-xl max-w-xs w-full border border-primary/20"
                  >
                    <span className="material-symbols-outlined text-4xl text-primary material-icons-filled mb-2">favorite</span>
                    <h4 className="font-bold text-on-surface text-lg tracking-tight">It's a Match!</h4>
                    <p className="text-xs text-on-surface-variant mt-1">You and {activeChatProfile.name.split(' ')[0]} have liked each other.</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {messages.length === 0 && !showMatchCelebration ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center opacity-65 my-10">
                  <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mb-4 border border-outline-variant/20">
                    <span className="material-symbols-outlined text-primary text-3xl">waving_hand</span>
                  </div>
                  <p className="text-sm font-semibold text-on-surface">Say Namaste to {activeChatProfile.name.split(' ')[0]}</p>
                  <p className="text-xs text-on-surface-variant mt-1 max-w-[200px]">Send a message or an icebreaker to start the conversation.</p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isUser = msg.sender === 'user';
                  const isSystem = msg.sender === 'system';

                  if (isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center my-3.5 animate-fade-slide-up">
                        <div className="bg-[#182229] px-4 py-1.5 rounded-lg border border-white/5 text-[10px] font-semibold text-gray-400 text-center max-w-[80%] uppercase tracking-wide">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  const showTime = idx === 0 || (msg.timestamp.getTime() - messages[idx - 1].timestamp.getTime() > 1000 * 60 * 30);

                  return (
                    <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-fade-slide-up`}>
                      {showTime && (
                        <span className="text-[9px] font-semibold text-gray-500 self-center my-2 bg-[#182229] px-2 py-0.5 rounded border border-white/5">
                          {formatMessageTime(msg.timestamp)}
                        </span>
                      )}
                      
                      <div
                        className={`max-w-[75%] md:max-w-[65%] px-3.5 py-2.5 text-[13.5px] md:text-sm font-normal leading-relaxed relative group rounded-2xl shadow-sm ${
                          isUser
                            ? 'bg-[#005c4b] text-white rounded-tr-none self-end'
                            : 'bg-[#202c33] text-gray-100 rounded-tl-none border border-white/5 self-start'
                        }`}
                      >
                        <p className="pr-12 inline break-words whitespace-pre-wrap">{msg.text}</p>
                        
                        {/* Time & Read Status - aligned inside bubble bottom right */}
                        <div className="absolute bottom-1 right-2 flex items-center gap-1 select-none pointer-events-none opacity-60">
                          <span className="text-[9px] text-gray-300 font-sans">
                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                          </span>
                          {isUser && (
                            <span className={msg.isRead ? 'text-[#53bdeb]' : 'text-gray-300'}>
                              <span className="material-symbols-outlined text-[14px] material-icons-filled">
                                {msg.isRead ? 'done_all' : 'check'}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {isTyping && (
                <div className="flex items-start animate-fade-slide-up">
                  <div className="bg-[#202c33] rounded-2xl rounded-tl-none border border-white/5 px-4 py-3 flex gap-1 items-center h-9">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} className="h-2" />
            </div>

            {/* Input Area */}
            <div className="p-3 bg-[#202c33] shrink-0 z-20 border-t border-white/5">
              <div className="flex items-end gap-2 bg-[#2a3942] rounded-xl p-1.5 border border-transparent focus-within:border-[#00a884]/30 focus-within:shadow-[0_0_8px_rgba(0,168,132,0.15)] transition-all">
                <button className="w-9 h-9 shrink-0 flex items-center justify-center text-gray-300 hover:text-white rounded-full transition-colors mb-0.5">
                  <span className="material-symbols-outlined text-[20px]">add_circle</span>
                </button>
                <input
                  type="text"
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyPress}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent text-sm font-medium text-white placeholder-gray-400 focus:outline-none min-h-[38px] px-2 pb-0.5"
                />
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim()}
                  className="w-9 h-9 shrink-0 flex items-center justify-center bg-[#00a884] text-white rounded-full disabled:opacity-40 disabled:bg-[#202c33] disabled:text-gray-400 transition-all mb-0.5"
                >
                  <span className="material-symbols-outlined text-[18px] material-icons-filled ml-0.5">send</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400 hidden md:flex">
            <span className="material-symbols-outlined text-6xl opacity-20 mb-4 text-[#00a884] material-icons-filled animate-pulse">forum</span>
            <h3 className="text-xl font-bold text-white mb-2">Keep your roots close</h3>
            <p className="text-sm text-gray-500 max-w-xs">Select a verified companion from your sidebar list to start chatting.</p>
          </div>
        )}
      </div>
    </div>
  );
}
