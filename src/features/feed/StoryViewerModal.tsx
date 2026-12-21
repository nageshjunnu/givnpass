import { PostImage } from '../../components/PostImage';
import { VideoPlayer } from '../../components/VideoPlayer';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import type { StoryGroup } from '../../types/domain';
import { feedRepository } from './feedRepository';

interface StoryViewerModalProps {
  visible: boolean;
  stories: StoryGroup[];
  initialIndex: number;
  onClose: () => void;
  onStorySeen: (storyId: string) => void;
}

export function StoryViewerModal({
  visible,
  stories,
  initialIndex,
  onClose,
  onStorySeen,
}: StoryViewerModalProps) {
  const showToast = useAppStore((s) => s.showToast);
  const [groupIdx, setGroupIdx] = useState(initialIndex);
  const [slideIdx, setSlideIdx] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (visible) {
      setGroupIdx(initialIndex);
      setSlideIdx(0);
      setPaused(false);
    }
  }, [visible, initialIndex]);

  const group = stories[groupIdx];
  const slide = group?.slides[slideIdx] || group?.slides[0];

  useEffect(() => {
    if (!visible || !group) return;
    if (!group.seen) {
      onStorySeen(group.id);
      if (!group.preview) feedRepository.markStorySeen(group.id).catch(() => {});
    }
  }, [visible, group, onStorySeen]);

  useEffect(() => {
    if (!visible || !group || paused) return;
    const id = setTimeout(() => {
      if (slideIdx + 1 < group.slides.length) {
        setSlideIdx((s) => s + 1);
      } else if (groupIdx + 1 < stories.length) {
        setGroupIdx((g) => g + 1);
        setSlideIdx(0);
      } else {
        onClose();
      }
    }, 4500);
    return () => clearTimeout(id);
  }, [visible, group, groupIdx, slideIdx, paused, stories.length, onClose]);

  if (!group || !slide) return null;

  const goPrev = () => {
    if (slideIdx > 0) setSlideIdx((s) => s - 1);
    else if (groupIdx > 0) {
      const prevGroup = stories[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setSlideIdx(Math.max(0, prevGroup.slides.length - 1));
    }
  };

  const goNext = () => {
    if (slideIdx + 1 < group.slides.length) setSlideIdx((s) => s + 1);
    else if (groupIdx + 1 < stories.length) {
      setGroupIdx((g) => g + 1);
      setSlideIdx(0);
    } else {
      onClose();
    }
  };

  const handleReact = async (emoji: string) => {
    haptics.light();
    try {
      await feedRepository.reactToStory(group.id, emoji);
      showToast(`Sent ${emoji} to ${group.author?.name || 'neighbor'}!`, 'success');
    } catch {
      showToast(`Reacted ${emoji}`, 'success');
    }
  };

  const handleSendReply = async () => {
    const clean = replyText.trim();
    if (!clean) return;
    setReplyText('');
    try {
      await feedRepository.reactToStory(group.id, '💬', clean);
      showToast('Story reply delivered as DM!', 'success');
    } catch {
      showToast('Could not send reply', 'error');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <LinearGradient
        colors={slide.palette || ['#1E1B4B', '#6D28D9', '#06B6D4']}
        style={styles.root}
      >
        {visible && (slide.imageUrl || slide.videoUrl) && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {slide.videoUrl ? (
              <VideoPlayer
                controls="none"
                uri={slide.videoUrl}
                shouldPlay={!paused}
                style={StyleSheet.absoluteFill}
              />
            ) : slide.imageUrl ? (
              <PostImage
                uri={slide.imageUrl}
                style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
              />
            ) : null}
            <LinearGradient
              colors={['#04091bbd', '#04091b05', '#04091be8']}
              style={StyleSheet.absoluteFill}
            />
          </View>
        )}
        <SafeAreaView style={styles.safe}>
          <View style={styles.top}>
            <View style={styles.progressRow}>
              {group.slides.map((s, idx) => (
                <View key={s.id} style={styles.progressBg}>
                  <View style={[styles.progressFill, { width: idx <= slideIdx ? '100%' : '0%' }]} />
                </View>
              ))}
            </View>

            <View style={styles.authorRow}>
              <View style={styles.authorLeft}>
                <Avatar
                  uri={group.author?.avatar}
                  name={group.author?.name || group.zone}
                  size={36}
                />
                <View>
                  <Text style={styles.authorName}>
                    {group.author?.username || group.zone} · {slide.timeLabel}
                  </Text>
                  <Text style={styles.zoneText}>📍 {group.zone} · Hyderabad</Text>
                </View>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close story">
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.tapZones}>
            <Pressable
              onPress={goPrev}
              onLongPress={() => setPaused(true)}
              onPressOut={() => setPaused(false)}
              style={styles.tapHalf}
              accessibilityLabel="Previous story"
            />
            <Pressable
              onPress={goNext}
              onLongPress={() => setPaused(true)}
              onPressOut={() => setPaused(false)}
              style={styles.tapHalf}
              accessibilityLabel="Next story"
            />
          </View>

          <View style={styles.bottom}>
            <View style={styles.tagBadge}>
              <Text style={styles.tagText}>{slide.tag}</Text>
            </View>
            <Text style={styles.caption}>{slide.caption}</Text>

            {group.preview ? (
              <Text style={{ color: 'white', fontSize: 13 }}>Sample story · {group.zone}</Text>
            ) : (
              <View style={styles.replyRow}>
                {['🔥', '❤️', '☕'].map((emoji) => (
                  <Pressable key={emoji} onPress={() => handleReact(emoji)} style={styles.reactBtn}>
                    <Text style={styles.reactEmoji}>{emoji}</Text>
                  </Pressable>
                ))}
                <TextInput
                  value={replyText}
                  onChangeText={setReplyText}
                  placeholder="Reply to story…"
                  placeholderTextColor="rgba(255,255,255,0.65)"
                  style={styles.input}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                />
                <Pressable onPress={handleSendReply} style={styles.sendBtn}>
                  <Text style={styles.sendText}>Send</Text>
                </Pressable>
              </View>
            )}
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, justifyContent: 'space-between', padding: 14 },
  top: { gap: 10 },
  progressRow: { flexDirection: 'row', gap: 4 },
  progressBg: {
    flex: 1,
    height: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#FFFFFF' },
  authorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  authorLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  authorName: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
  zoneText: { color: '#67E8F9', fontSize: 11.5, fontWeight: '600' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  tapZones: { flex: 1, flexDirection: 'row' },
  tapHalf: { flex: 1 },
  bottom: { gap: 10 },
  tagBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(99, 102, 241, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  caption: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', lineHeight: 22 },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reactBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactEmoji: { fontSize: 16 },
  input: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    backgroundColor: 'rgba(15,23,42,0.55)',
    color: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 13,
  },
  sendBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
});
