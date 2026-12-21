import Svg, { Path } from 'react-native-svg';
import { Reveal, ChatFilters } from '../../components/SocialMotion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import mountains from '../../assets/mountains.jpg';
import brandLogo from '../../assets/givnpass-logo.webp';
import { SocialIcon } from '../../components/SocialDesign';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useTranslation } from '../../localization/i18n';
import type { MainStackParamList } from '../../navigation/types';
import { socketService } from '../../services/socket/socketService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import type { Thread } from '../../types/domain';
import { messagingRepository } from './messagingRepository';

export function MessagesScreen({
  route,
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Messages'>) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const { t: tr } = useTranslation();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);

  const [searchOpen, setSearchOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState('All');
  const showRequests = tab === 'Requests';
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [direct, setDirect] = useState(false);
  const openDirect = () => {
    setDirect(true);
    setGroupModalOpen(true);
  };
  const closeSheet = () => {
    setGroupModalOpen(false);
    setDirect(false);
  };
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const threadsQuery = useQuery({
    queryKey: ['threads'],
    queryFn: messagingRepository.getThreads,
  });

  useEffect(() => {
    const openUserId = route.params?.openUserId;
    if (!openUserId) return;
    messagingRepository
      .createThread({ participantIds: [openUserId], type: 'direct' })
      .then((res) => {
        navigation.replace('ChatThread', { threadId: res.thread.id });
      })
      .catch(() => showToast('Could not open conversation', 'error'));
  }, [route.params?.openUserId, navigation, showToast]);

  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['threads'] });
    socket.on('thread:updated', refresh);
    socket.on('presence:changed', refresh);
    return () => {
      socket.off('thread:updated', refresh);
      socket.off('presence:changed', refresh);
    };
  }, [queryClient]);

  const threads = threadsQuery.data?.threads ?? [];
  const activeNeighbors = threadsQuery.data?.activeNeighbors ?? [];

  const contacts = Array.from(
    new Map(
      [...activeNeighbors, ...threads.flatMap((thread) => thread.participants)]
        .filter((n) => n.id !== currentUser?.id)
        .map((n) => [n.id, n]),
    ).values(),
  );
  const getThreadTitle = (th: Thread) => {
    if (th.type === 'group') return th.title || 'Hyderabad Group';
    const other = th.participants.find((p) => p.id !== currentUser?.id) || th.participants[0];
    return other?.name || 'Neighbor';
  };

  const getThreadAvatar = (th: Thread) => {
    const other = th.participants.find((p) => p.id !== currentUser?.id) || th.participants[0];
    return other?.avatar;
  };

  const getThreadOnline = (th: Thread) => {
    if (th.type === 'group') return true;
    const other = th.participants.find((p) => p.id !== currentUser?.id);
    return Boolean(other?.online);
  };

  const inbox = threads.filter((th) => !th.isRequest);
  const lists: Record<string, Thread[]> = {
    All: inbox,
    Unread: inbox.filter((th) => th.unreadCount > 0),
    Groups: inbox.filter((th) => th.type === 'group'),
    Requests: threads.filter((th) => th.isRequest),
  };
  const visibleThreads = lists[tab].filter((th) => {
    if (!filter.trim()) return true;
    const q = filter.trim().toLowerCase();
    return (
      getThreadTitle(th).toLowerCase().includes(q) ||
      (th.lastMessage?.text || '').toLowerCase().includes(q)
    );
  });

  const handleStartDirect = async (userId: string) => {
    try {
      const res = await messagingRepository.createThread({
        participantIds: [userId],
        type: 'direct',
      });
      navigation.navigate('ChatThread', { threadId: res.thread.id });
    } catch {
      showToast('Could not start chat', 'error');
    }
  };

  const handleCreateGroup = async () => {
    if (selectedIds.length < 2) {
      showToast('Select at least 2 neighbors for a group', 'error');
      return;
    }
    try {
      const res = await messagingRepository.createThread({
        participantIds: selectedIds,
        title: groupTitle.trim() || 'Hyderabad Community Group',
        type: 'group',
      });
      setGroupModalOpen(false);
      setGroupTitle('');
      setSelectedIds([]);
      navigation.navigate('ChatThread', { threadId: res.thread.id });
    } catch {
      showToast('Could not create group', 'error');
    }
  };

  return (
    <LinearGradient
      colors={t.isDark ? ['#142746', '#080f20'] : ['#e2ebff', '#faf7ff', '#f0effb']}
      style={styles.root}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          {' '}
          <ScrollView contentContainerStyle={styles.threadList} keyboardShouldPersistTaps="handled">
            <View style={styles.topBar}>
              <Pressable
                accessibilityLabel="Back"
                onPress={() => navigation.goBack()}
                style={styles.topIconBtn}
              >
                <SocialIcon name="back" color={t.text} />
              </Pressable>
              <Image source={brandLogo} style={{ width: 34, height: 34, borderRadius: 11 }} />
              <Text numberOfLines={1} style={[styles.topTitle, { color: t.text }]}>
                {tr('messagesTitle')}
              </Text>
              <Pressable
                accessibilityLabel="Search chats"
                style={styles.topIconBtn}
                onPress={() => {
                  setSearchOpen(!searchOpen);
                  setFilter('');
                }}
              >
                <SocialIcon name="search" color={t.text} />
              </Pressable>
              <Pressable
                accessibilityLabel="New group"
                style={styles.topIconBtn}
                onPress={() => setGroupModalOpen(true)}
              >
                <SocialIcon name="plus" color={t.text} />
              </Pressable>
            </View>
            {searchOpen && (
              <TextInput
                autoFocus
                value={filter}
                onChangeText={setFilter}
                placeholder="Search chats"
                placeholderTextColor={t.textMuted}
                style={[styles.searchInput, { color: t.text, backgroundColor: t.pill }]}
              />
            )}
            {!searchOpen && (
              <View style={{ borderRadius: 24, overflow: 'hidden', marginBottom: 16 }}>
                <Image
                  source={mountains}
                  style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
                />
                <LinearGradient
                  colors={['#082956ef', '#14396b88', '#28498913']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    padding: 21,
                    paddingBottom: 32,
                    minHeight: 180,
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '800', fontSize: 24, lineHeight: 27 }}>
                    Connect with{'\n'}your neighbors
                  </Text>
                  <Text style={{ color: '#e6eeff', marginVertical: 9 }}>
                    Local chats · Hyderabad
                  </Text>
                  <Pressable
                    onPress={() => setGroupModalOpen(true)}
                    style={{
                      backgroundColor: 'white',
                      alignSelf: 'flex-start',
                      borderRadius: 24,
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      marginTop: 9,
                    }}
                  >
                    <Text style={{ fontWeight: '700', color: '#152847' }}>Start a group →</Text>
                  </Pressable>
                </LinearGradient>
                <View pointerEvents="none" style={{ position: 'absolute', right: 18, top: 16 }}>
                  <Svg width={52} height={43} viewBox="0 0 52 43">
                    <Path fill="#ffffffc9" d="M1 20L51 1 41 42 24 30 16 38 15 25 42 8 12 23Z" />
                  </Svg>
                </View>
                <View
                  pointerEvents="none"
                  style={{ position: 'absolute', left: 0, right: 0, bottom: -1 }}
                >
                  <Svg width="100%" height={22} preserveAspectRatio="none" viewBox="0 0 360 22">
                    <Path
                      fill={t.isDark ? '#142441' : '#eeeefe'}
                      d="M0 18Q105 -9 200 9T360 12V22H0Z"
                    />
                  </Svg>
                </View>
              </View>
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.activeStrip}
            >
              <Pressable
                style={styles.activeUser}
                onPress={() => navigation.navigate('CreateSignal', { shareToStory: true })}
              >
                <View
                  style={{
                    width: 62,
                    height: 62,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 31,
                    backgroundColor: t.panelSolid,
                  }}
                >
                  <SocialIcon name="plus" size={32} />
                </View>
                <Text style={[styles.activeName, { color: t.text }]}>Your story</Text>
              </Pressable>
              {activeNeighbors.map((n, i) => (
                <Pressable
                  key={n.id}
                  onPress={() => handleStartDirect(n.id)}
                  style={styles.activeUser}
                >
                  <LinearGradient
                    colors={i % 2 ? ['#7763df', '#ff9e93'] : ['#22cbd7', '#7055ee']}
                    style={{ padding: 3, borderRadius: 33 }}
                  >
                    <View style={{ padding: 2, borderRadius: 30, backgroundColor: t.panelSolid }}>
                      <Avatar uri={n.avatar} name={n.name} size={52} online />
                    </View>
                  </LinearGradient>
                  <Text numberOfLines={1} style={[styles.activeName, { color: t.text }]}>
                    {n.name.split(' ')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <ChatFilters tab={tab} lists={lists} onChange={setTab} />
            <Reveal reduced={reduced} key={tab}>
              {visibleThreads.length === 0 ? (
                <EmptyState
                  icon="💬"
                  title={showRequests ? 'No message requests' : 'No conversations yet'}
                  subtitle="Tap any active neighbor above to start a real-time chat."
                />
              ) : (
                visibleThreads.map((th) => {
                  const title = getThreadTitle(th);
                  const timeStr = th.lastMessage
                    ? new Date(th.lastMessage.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';
                  return (
                    <Pressable
                      key={th.id}
                      onPress={() => navigation.navigate('ChatThread', { threadId: th.id })}
                      style={[styles.threadRow, { borderBottomColor: t.border }]}
                    >
                      <Avatar
                        uri={getThreadAvatar(th)}
                        name={title}
                        size={56}
                        online={getThreadOnline(th)}
                      />
                      <View style={styles.threadBody}>
                        <View style={styles.threadTop}>
                          <Text numberOfLines={1} style={[styles.threadTitle, { color: t.text }]}>
                            {th.type === 'group' ? `👥 ${title}` : title}
                          </Text>
                          <Text style={{ color: t.textMuted, fontSize: 11 }}>{timeStr}</Text>
                        </View>
                        <View style={styles.threadBottom}>
                          <Text
                            numberOfLines={1}
                            style={{
                              flex: 1,
                              fontSize: 14,
                              color: th.unreadCount > 0 ? t.text : t.textSecondary,
                              fontWeight: th.unreadCount > 0 ? '700' : '400',
                            }}
                          >
                            {th.lastMessage?.text ||
                              (th.lastMessage?.mediaUrl?.startsWith('data:video/')
                                ? 'Video'
                                : th.lastMessage?.mediaUrl
                                  ? 'Photo'
                                  : 'Start the conversation…')}
                          </Text>
                          {th.unreadCount > 0 ? (
                            <View style={[styles.unreadPill, { backgroundColor: '#197cf5' }]}>
                              <Text style={styles.unreadText}>{th.unreadCount}</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              )}
            </Reveal>
          </ScrollView>{' '}
          <Pressable
            accessibilityLabel="New message"
            onPress={openDirect}
            style={{
              position: 'absolute',
              bottom: 0,
              right: 16,
              marginBottom: 10,
              width: 46,
              height: 46,
              borderRadius: 23,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#197df6',
              boxShadow: '0 5px 15px #126de945',
            }}
          >
            <SocialIcon name="edit" color="white" />
          </Pressable>
        </View>
        <View
          style={{
            backgroundColor: t.isDark ? '#141e33' : '#faf9ff',
            borderTopWidth: 1,
            borderColor: t.border,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              paddingVertical: 10,
              maxWidth: 620,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            {(
              [
                {
                  icon: 'chat',
                  label: 'Chats',
                  action: () => {
                    setTab('All');
                    setSearchOpen(false);
                    setFilter('');
                  },
                },
                {
                  icon: 'bell',
                  label: 'Alerts',
                  action: () => navigation.navigate('Notifications'),
                },
                { icon: 'user', label: 'Contacts', action: openDirect },
                { icon: 'moon', label: 'Settings', action: () => navigation.navigate('Profile') },
              ] as const
            ).map((item, i) => (
              <Pressable
                key={item.label}
                onPress={item.action}
                style={{ alignItems: 'center', gap: 4, flex: 1 }}
              >
                <SocialIcon name={item.icon} color={i ? t.textSecondary : '#177bed'} />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: i ? t.textSecondary : '#177bed',
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </SafeAreaView>

      {/* Group Conversation Modal */}
      <Modal visible={groupModalOpen} animationType="slide" transparent onRequestClose={closeSheet}>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.panelSolid, borderColor: t.borderStrong },
            ]}
          >
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: t.text }]}>
                {direct ? 'New message' : 'New Group Conversation'}
              </Text>
              <Pressable onPress={closeSheet}>
                <Text style={{ color: t.textSecondary, fontWeight: '800' }}>✕</Text>
              </Pressable>
            </View>
            {!direct && (
              <TextInput
                value={groupTitle}
                onChangeText={setGroupTitle}
                placeholder="Group name (e.g. Jubilee Hills Runners)"
                placeholderTextColor={t.textMuted}
                style={[
                  styles.groupInput,
                  { backgroundColor: t.cardInner, color: t.text, borderColor: t.border },
                ]}
              />
            )}
            <ScrollView style={{ maxHeight: 280 }}>
              {!contacts.length && (
                <Text style={{ color: t.textSecondary }}>
                  No contacts yet. Start a conversation from a neighbor’s profile.
                </Text>
              )}
              {contacts.map((n) => {
                const picked = selectedIds.includes(n.id);
                return (
                  <Pressable
                    key={n.id}
                    onPress={
                      direct
                        ? () => {
                            closeSheet();
                            void handleStartDirect(n.id);
                          }
                        : () =>
                            setSelectedIds((prev) =>
                              picked ? prev.filter((id) => id !== n.id) : [...prev, n.id],
                            )
                    }
                    style={[styles.pickRow, { borderBottomColor: t.border }]}
                  >
                    <Avatar uri={n.avatar} name={n.name} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>
                        {n.name}
                      </Text>
                      <Text style={{ color: t.textMuted, fontSize: 11.5 }}>📍 {n.zone}</Text>
                    </View>
                    <Text style={{ color: picked ? t.accent : t.textMuted, fontWeight: '800' }}>
                      {direct ? '›' : picked ? '✓' : '+'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {!direct && <Button label="Create Group" onPress={handleCreateGroup} />}
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 12 },
  topIconBtn: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, fontSize: 24, fontWeight: '800' },
  searchInput: { height: 44, paddingHorizontal: 16, borderRadius: 22, marginBottom: 12 },
  activeStrip: { gap: 14 },
  activeUser: { alignItems: 'center', width: 62, gap: 5 },
  activeName: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },

  threadList: {
    width: '100%',
    maxWidth: 650,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingBottom: 76,
  },
  threadRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  threadBody: { flex: 1, gap: 3 },
  threadTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  threadTitle: { fontSize: 17, fontWeight: '800', flex: 1 },
  threadBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unreadPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { borderRadius: radii.xl, borderWidth: 1, padding: 16, gap: 12 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  groupInput: { height: 44, borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 12 },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
});
