import { VideoPlayer } from '../../components/VideoPlayer';
import { Reveal } from '../../components/SocialMotion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Scenery, SocialIcon } from '../../components/SocialDesign';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import type { MainStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { socketService } from '../../services/socket/socketService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import { profileRepository } from '../profile/profileRepository';
import { messagingRepository } from './messagingRepository';

const stickers = ['😻', '🥰', '🤗', '🥳', '😍'];
const QUICK_REPLIES = ['On my way! 🛵', 'Meet at Road No. 36 ☕', 'Metro Gate A is clear 🚇'];

export function ChatThreadScreen({
  route,
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'ChatThread'>) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);
  const { threadId } = route.params;

  const [attachment, setAttachment] = useState<string | null>(null);
  const [tray, setTray] = useState<'replies' | 'emoji' | null>(null);
  const [sending, setSending] = useState(false);
  const glass = t.isDark ? '#152137eb' : '#faf8ffdf';
  async function pickVideo() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'] });
      if (result.canceled) return;
      const clip = result.assets[0];
      if ((clip.fileSize || 0) > 4 * 1024 * 1024) throw new Error('Choose an MP4 under 4 MB.');
      const blob = clip.file ?? (await (await fetch(clip.uri)).blob());
      if (blob.size > 4 * 1024 * 1024 || (clip.mimeType || blob.type) !== 'video/mp4')
        throw new Error('Choose an MP4 under 4 MB.');
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read video'));
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      });
      setAttachment('data:video/mp4;base64,' + url.split(',')[1]);
      setTray(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open videos', 'error');
    }
  }
  async function pickPhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.65,
        base64: true,
      });
      if (result.canceled) return;
      const data = result.assets[0].base64;
      if (!data || data.length > 3000000) {
        showToast('Please choose a smaller attachment', 'error');
        return;
      }
      setAttachment('data:image/jpeg;base64,' + data);
      setTray(null);
    } catch {
      showToast('Could not open attachments', 'error');
    }
  }
  const [text, setText] = useState('');
  const [otherTyping, setOtherTyping] = useState(false);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView> | null>(null);

  const threadQuery = useQuery({
    queryKey: ['thread', threadId],
    queryFn: () => messagingRepository.getThreadMessages(threadId),
  });

  useEffect(() => {
    socketService.joinThread(threadId);
    const socket = socketService.getSocket();
    if (!socket) return;

    const onMessage = (payload: { threadId: string }) => {
      if (payload.threadId === threadId) {
        void queryClient.invalidateQueries({ queryKey: ['thread', threadId] });
        void queryClient.invalidateQueries({ queryKey: ['threads'] });
      }
    };
    const onTyping = (payload: { threadId: string; userId: string; isTyping: boolean }) => {
      if (payload.threadId === threadId && payload.userId !== currentUser?.id) {
        setOtherTyping(payload.isTyping);
      }
    };

    socket.on('message:new', onMessage);
    socket.on('typing:update', onTyping);
    return () => {
      socket.off('message:new', onMessage);
      socket.off('typing:update', onTyping);
      socketService.leaveThread(threadId);
    };
  }, [threadId, currentUser?.id, queryClient]);

  const thread = threadQuery.data?.thread;
  const otherUser =
    thread?.participants.find((p) => p.id !== currentUser?.id) || thread?.participants[0];
  const headerTitle =
    thread?.type === 'group' ? thread.title || 'Group' : otherUser?.name || 'Chat';

  const initialMessages = useRef<Map<string, number> | null>(null);
  useEffect(() => {
    if (thread && !initialMessages.current)
      initialMessages.current = new Map(
        thread.messages.slice(-6).map((message, i) => [message.id, i]),
      );
  }, [thread]);
  const hasDraft = Boolean(attachment || text.trim());
  const handleSend = async () => {
    const content = text.trim();
    if (sending || (!content && !attachment)) return;
    setSending(true);
    socketService.emitTyping(threadId, false);
    haptics.light();
    try {
      await messagingRepository.sendMessage(threadId, { text: content, mediaUrl: attachment });
      setAttachment(null);
      setText('');
      setTray(null);
      void queryClient.invalidateQueries({ queryKey: ['thread', threadId] });
      void queryClient.invalidateQueries({ queryKey: ['threads'] });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: !reduced }), 100);
    } catch {
      showToast('Could not send message', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSafetyMenu = () => {
    if (!otherUser) return;
    Alert.alert(otherUser.name, 'Chat safety options', [
      {
        text: 'Mute neighbor',
        onPress: async () => {
          await profileRepository.muteUser(otherUser.id);
          showToast(`Muted ${otherUser.name}`);
        },
      },
      {
        text: 'Block neighbor',
        style: 'destructive',
        onPress: async () => {
          await profileRepository.blockUser(otherUser.id);
          showToast(`Blocked ${otherUser.name}`);
          navigation.goBack();
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <Scenery />
      <View style={styles.header}>
        <SafeAreaView edges={['top']} style={styles.headerInner}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <SocialIcon name="back" color={t.text} />
          </Pressable>
          <Pressable
            disabled={!otherUser || thread?.type !== 'direct'}
            accessibilityLabel="View neighbor profile"
            onPress={() => otherUser && navigation.push('Profile', { neighborId: otherUser.id })}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <Reveal reduced={reduced} zoom>
              <Avatar
                uri={otherUser?.avatar}
                name={headerTitle}
                size={50}
                online={otherUser?.online}
              />
            </Reveal>
            <View style={styles.headerMeta}>
              <Text numberOfLines={1} style={[styles.headerName, { color: t.text }]}>
                {headerTitle}
              </Text>
              <Text style={[styles.headerStatus, { color: t.isDark ? '#96ceff' : '#104d95' }]}>
                {otherTyping
                  ? 'Typing…'
                  : otherUser?.online
                    ? `Online · ${otherUser.zone}`
                    : `${otherUser?.zone || 'Hyderabad'}`}
              </Text>
            </View>
          </Pressable>
          {thread?.type === 'direct' ? (
            <Pressable onPress={handleSafetyMenu} style={styles.backBtn}>
              <Text style={[styles.backText, { color: t.text }]}>⋯</Text>
            </Pressable>
          ) : null}
        </SafeAreaView>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.stream}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {(thread?.messages || []).map((m, i) => {
            const sticker = !m.mediaUrl && stickers.includes(m.text);
            const index = initialMessages.current
              ? initialMessages.current.get(m.id)
              : i - Math.max(0, thread!.messages.length - 6);
            const day = new Date(m.createdAt);
            const first =
              i === 0 ||
              new Date(thread!.messages[i - 1].createdAt).toDateString() !== day.toDateString();
            const isMe = m.senderId === currentUser?.id;
            const sender = thread?.participants.find((p) => p.id === m.senderId);
            const readByOther = m.readBy.some((id) => id !== currentUser?.id);
            const time = new Date(m.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <React.Fragment key={m.id}>
                {first && (
                  <View
                    style={{
                      alignSelf: 'center',
                      borderRadius: 18,
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      backgroundColor: '#31395990',
                    }}
                  >
                    <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
                      {day.toDateString() === new Date().toDateString()
                        ? 'Today'
                        : day.toLocaleDateString()}
                    </Text>
                  </View>
                )}
                <Pressable
                  onLongPress={() => {
                    if (!isMe) return;
                    haptics.light();
                    Alert.alert('Delete message?', 'Remove this message from the conversation?', [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: async () => {
                          try {
                            await messagingRepository.deleteMessage(threadId, m.id);
                            await queryClient.invalidateQueries({ queryKey: ['thread', threadId] });
                            await queryClient.invalidateQueries({ queryKey: ['threads'] });
                          } catch {
                            showToast('Could not delete message', 'error');
                          }
                        },
                      },
                    ]);
                  }}
                  delayLongPress={350}
                >
                  <Reveal
                    reduced={reduced}
                    zoom={sticker}
                    delay={index != null && index >= 0 ? 100 + index * 145 : 0}
                    style={[
                      styles.bubble,
                      isMe
                        ? [styles.meBubble]
                        : [styles.themBubble, { backgroundColor: glass, borderColor: '#ffffff44' }],
                      sticker && {
                        backgroundColor: 'transparent',
                        borderWidth: 0,
                        paddingVertical: 0,
                      },
                      !!m.mediaUrl && { padding: 4, paddingHorizontal: 4, paddingVertical: 4 },
                    ]}
                  >
                  {isMe && !sticker && (
                    <LinearGradient
                      colors={['#328bfc', '#1469ec']}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  {m.mediaUrl?.startsWith('data:video/mp4;base64,') && (
                    <View style={{ borderRadius: 17, overflow: 'hidden' }}>
                      <VideoPlayer
                        uri={m.mediaUrl}
                        muted={false}
                        loop={false}
                        style={{ width: 230, height: 145 }}
                      />
                    </View>
                  )}
                  {m.mediaUrl?.startsWith('data:image/') && (
                    <Image
                      source={{ uri: m.mediaUrl }}
                      style={{ width: 195, height: 146, borderRadius: 13, marginBottom: 5 }}
                    />
                  )}
                  {thread?.type === 'group' && !isMe ? (
                    <Text
                      style={{ color: t.accent, fontSize: 11, fontWeight: '700', marginBottom: 2 }}
                    >
                      {sender?.name || 'Neighbor'}
                    </Text>
                  ) : null}
                  {sticker && (
                    <View
                      style={{
                        width: 125,
                        height: 100,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 72 }}>{m.text}</Text>
                      {[0, 1, 2].map((n) => (
                        <Reveal
                          key={n}
                          reduced={reduced}
                          zoom
                          delay={280 + n * 110}
                          style={{
                            position: 'absolute',
                            left: [0, 98, 14][n],
                            top: [13, 24, 68][n],
                          }}
                        >
                          <Text style={{ fontSize: 18 }}>💕</Text>
                        </Reveal>
                      ))}
                    </View>
                  )}
                  {!!m.text && !sticker && (
                    <Text
                      style={{ color: isMe ? '#FFFFFF' : t.text, fontSize: 16, lineHeight: 22 }}
                    >
                      {m.text}
                    </Text>
                  )}
                  <Text
                    style={{
                      color: sticker || isMe ? 'white' : t.textMuted,
                      ...(sticker
                        ? {
                            backgroundColor: '#25325790',
                            alignSelf: 'flex-end' as const,
                            borderRadius: 12,
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                          }
                        : {}),
                      fontSize: 10,
                      marginTop: 4,
                      textAlign: 'right',
                    }}
                  >
                    {time} {isMe ? (readByOther ? '✓✓' : '✓') : ''}
                  </Text>
                </Reveal>
                </Pressable>
              </React.Fragment>
            );
          })}
        </ScrollView>

        <Reveal reduced={reduced} delay={90}>
          <SafeAreaView
            edges={['bottom']}
            style={[styles.dock, { backgroundColor: t.isDark ? '#19243cdb' : '#eeedffcd' }]}
          >
            {attachment && (
              <Pressable
                disabled={sending}
                accessibilityLabel="Remove attachment"
                onPress={() => setAttachment(null)}
                style={{ alignSelf: 'flex-start' }}
              >
                {attachment.startsWith('data:video/') ? (
                  <View
                    style={{
                      width: 120,
                      height: 74,
                      backgroundColor: '#14203a',
                      borderRadius: 15,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <SocialIcon name="video" color="white" />
                    <Text style={{ color: 'white' }}>Video attached</Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: attachment }}
                    style={{ width: 80, height: 64, borderRadius: 14 }}
                  />
                )}
                <Text
                  style={{
                    position: 'absolute',
                    right: 0,
                    color: 'white',
                    backgroundColor: '#152239',
                    borderRadius: 12,
                    paddingHorizontal: 6,
                  }}
                >
                  ×
                </Text>
              </Pressable>
            )}
            {tray && (
              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                style={{ flexGrow: 0 }}
                contentContainerStyle={{ gap: 6 }}
              >
                {(tray === 'replies'
                  ? QUICK_REPLIES
                  : [...stickers, '👋', '😊', '❤️', '👍', '😂', '😍', '🙌', '🎉']
                ).map((value) => (
                  <Pressable
                    disabled={sending}
                    key={value}
                    style={{ padding: 10, borderRadius: 18, backgroundColor: glass }}
                    onPress={() => {
                      setText((old) => old + value);
                      setTray(null);
                    }}
                  >
                    <Text style={{ color: t.text, fontSize: tray === 'emoji' ? 22 : 14 }}>
                      {value}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: 'row', gap: 7 }}>
              {(
                [
                  { icon: 'photo', label: 'Photo', action: pickPhoto },
                  { icon: 'video', label: 'Video', action: pickVideo },
                  {
                    icon: 'chat',
                    label: 'Replies',
                    action: () => setTray(tray === 'replies' ? null : 'replies'),
                  },
                  {
                    icon: 'pin',
                    label: 'Area',
                    action: () =>
                      setText((old) =>
                        [old, currentUser?.zone || 'Hyderabad'].filter(Boolean).join(' '),
                      ),
                  },
                  {
                    icon: 'smile',
                    label: 'Emoji',
                    action: () => setTray(tray === 'emoji' ? null : 'emoji'),
                  },
                ] as const
              ).map((item) => (
                <Pressable
                  disabled={sending}
                  key={item.icon}
                  onPress={item.action}
                  style={[styles.quickChip, { backgroundColor: glass }]}
                >
                  <SocialIcon name={item.icon} color={item.icon === 'photo' ? '#2886fa' : t.text} />
                  <Text style={{ color: t.text, fontSize: 12 }}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={[styles.composer, { backgroundColor: glass }]}>
              <TextInput
                editable={!sending}
                value={text}
                onChangeText={(val) => {
                  setText(val);
                  socketService.emitTyping(threadId, val.trim().length > 0);
                }}
                placeholder="Message…"
                placeholderTextColor={t.textMuted}
                style={[styles.input, { color: t.text }]}
              />
              {hasDraft ? (
                <Reveal reduced={reduced} zoom>
                  <Pressable
                    onPress={() => handleSend()}
                    accessibilityLabel="Send message"
                    disabled={sending || (!attachment && !text.trim())}
                    style={[
                      styles.sendBtn,
                      {
                        backgroundColor: '#1979f3',
                        opacity: !sending && (attachment || text.trim()) ? 1 : 0.5,
                      },
                    ]}
                  >
                    <SocialIcon name="send" color="white" />
                  </Pressable>
                </Reveal>
              ) : (
                <Pressable
                  accessibilityLabel="Open stickers"
                  style={styles.sendBtn}
                  onPress={() => setTray(tray === 'emoji' ? null : 'emoji')}
                >
                  <SocialIcon name="smile" color={t.textSecondary} />
                </Pressable>
              )}
            </View>
          </SafeAreaView>
        </Reveal>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 8, paddingHorizontal: 14, paddingBottom: 14 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  headerMeta: { flex: 1 },
  headerName: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  headerStatus: { color: '#A5B4FC', fontSize: 14, fontWeight: '600' },
  stream: { padding: 18, gap: 12 },
  bubble: {
    overflow: 'hidden',
    maxWidth: '86%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 21,
  },
  meBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 10 },
  themBubble: { alignSelf: 'flex-start', borderWidth: 1, borderBottomLeftRadius: 4 },
  dock: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 10, gap: 9 },
  quickChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 18,
  },
  composer: { borderRadius: 28, padding: 5, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, height: 42, borderRadius: radii.full, paddingHorizontal: 14, fontSize: 16 },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
