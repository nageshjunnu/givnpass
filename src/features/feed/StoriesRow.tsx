import { PostImage } from '../../components/PostImage';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import type { StoryGroup } from '../../types/domain';

interface StoriesRowProps {
  stories: StoryGroup[];
  onCreateStory: () => void;
  onOpenStory: (index: number) => void;
}

const CARD_GRADIENTS: Array<[string, string, string]> = [
  ['#172554', '#4F46E5', '#0891B2'],
  ['#064E3B', '#0F766E', '#0891B2'],
  ['#7C2D12', '#BE185D', '#7C3AED'],
];

export function StoriesRow({ stories, onCreateStory, onOpenStory }: StoriesRowProps) {
  const t = useTheme();
  const user = useAuthStore((s) => s.user);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const [autoScrolling, setAutoScrolling] = useState(false);

  const offset = useRef(0);
  const viewport = useRef(0);
  const content = useRef(0);
  useEffect(() => {
    if (!autoScrolling) return;
    const timer = setInterval(() => {
      const last = Math.max(0, content.current - viewport.current);
      const next = offset.current >= last - 1 ? 0 : Math.min(last, offset.current + 140);
      scrollRef.current?.scrollTo({ x: next, animated: true });
    }, 2800);
    return () => clearInterval(timer);
  }, [autoScrolling]);
  return (
    <View style={styles.wrap}>
      <ScrollView
        ref={scrollRef}
        onLayout={(e) => {
          viewport.current = e.nativeEvent.layout.width;
        }}
        onContentSizeChange={(width) => {
          content.current = width;
        }}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={32}
        onScrollBeginDrag={() => setAutoScrolling(false)}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.track}
      >
        <Pressable
          onPress={onCreateStory}
          accessibilityRole="button"
          accessibilityLabel="Share a local update"
          style={styles.cardWrap}
        >
          <LinearGradient
            colors={['#312E81', '#6366F1', '#06B6D4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}
          >
            <View style={styles.avatarRow}>
              <Avatar uri={user?.avatar} name={user?.name || 'You'} size={28} />
              <View style={styles.plusDot}>
                <Text style={styles.plusText}>+</Text>
              </View>
            </View>
            <Text numberOfLines={1} style={styles.cardZone}>
              Your neighborhood
            </Text>
            <Text numberOfLines={1} style={styles.cardSub}>
              Share a local update
            </Text>
          </LinearGradient>
        </Pressable>

        {stories.map((st, idx) => {
          const colors = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
          const slideTag = st.slides[0]?.tag || 'COMMUNITY UPDATE';
          return (
            <Pressable
              key={st.id}
              onPress={() => onOpenStory(idx)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${st.zone} story`}
              style={styles.cardWrap}
            >
              <LinearGradient
                colors={colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.card, st.seen && styles.seenCard]}
              >
                {st.slides[0]?.imageUrl && (
                  <>
                    <PostImage
                      uri={st.slides[0].imageUrl}
                      style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
                    />
                    <LinearGradient
                      colors={['#08102211', '#081022ed']}
                      style={StyleSheet.absoluteFill}
                    />
                  </>
                )}
                <View style={styles.avatarRow}>
                  <Avatar uri={st.author?.avatar} name={st.author?.name || st.zone} size={26} />
                  {!st.seen ? (
                    <View style={[styles.unseenPill, { backgroundColor: t.emerald }]} />
                  ) : null}
                </View>
                <Text numberOfLines={1} style={styles.cardZone}>
                  {st.zone} · <Text style={styles.nearbyTag}>NEARBY</Text>
                </Text>
                <Text numberOfLines={1} style={styles.cardSub}>
                  {st.slides[0]?.videoUrl ? '▶ ' : ''}
                  {slideTag}
                </Text>
              </LinearGradient>
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable
        onPress={() => setAutoScrolling((current) => !current)}
        accessibilityRole="button"
        accessibilityLabel={autoScrolling ? 'Pause story auto-scroll' : 'Start story auto-scroll'}
        style={styles.stopBtn}
      >
        <Text style={styles.stopText}>{autoScrolling ? 'Ⅱ' : '▶'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', paddingVertical: 4 },
  track: { gap: 8, paddingRight: 32 },
  cardWrap: { width: 132, height: 86 },
  card: {
    overflow: 'hidden',
    flex: 1,
    borderRadius: radii.md,
    padding: 10,
    justifyContent: 'flex-end',
    gap: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  seenCard: { opacity: 0.78 },
  avatarRow: {
    position: 'absolute',
    top: 8,
    left: 9,
    right: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  plusDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#111827',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', marginTop: -1 },
  unseenPill: { width: 8, height: 8, borderRadius: 4 },
  cardZone: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  nearbyTag: { color: '#A7F3D0', fontSize: 8.5, fontWeight: '800' },
  cardSub: { color: 'rgba(255,255,255,0.85)', fontSize: 9.5, fontWeight: '600' },
  stopBtn: {
    position: 'absolute',
    top: 4,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
});
