import { VideoPlayer } from './VideoPlayer';
import type { PostMedia } from '../types/domain';
import { PostImage } from './PostImage';
import React, { useState, useRef } from 'react';
import {
  Pressable,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../theme';

interface MediaCarouselProps {
  items: PostMedia[];
  shouldPlay: boolean;
  muted: boolean;
  onToggleMute: () => void;
  desktop: boolean;
}

export function MediaCarousel({
  items,
  desktop,
  shouldPlay,
  muted,
  onToggleMute,
}: MediaCarouselProps) {
  const t = useTheme();
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [cardWidth, setCardWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const height = Math.min(
    Math.round((cardWidth * 23) / 20),
    items.length === 1 && items[0].type === 'video'
      ? 480
      : desktop
        ? items.length > 1
          ? 520
          : 320
        : Infinity,
  );
  if (!items || items.length === 0) return null;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / Math.max(1, cardWidth));
    if (idx !== activeIndex && idx >= 0 && idx < items.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <View
      testID="post-media"
      onLayout={(e) => {
        const w = Math.max(0, e.nativeEvent.layout.width - (desktop ? 2 : 0));
        if (w !== cardWidth) {
          setCardWidth(w);
          setActiveIndex(0);
        }
      }}
      style={[
        styles.wrap,
        {
          backgroundColor: t.cardInner,
          borderColor: t.border,
          borderRadius: desktop ? 16 : 0,
          borderWidth: desktop ? 1 : 0,
          borderTopWidth: 1,
          borderBottomWidth: 1,
        },
      ]}
    >
      <ScrollView
        ref={scroll}
        key={cardWidth}
        scrollEnabled={items.length > 1}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {items.map(({ uri, type }, idx) => (
          <View key={uri + '-' + idx} style={{ width: cardWidth, height }}>
            {type === 'video' ? (
              idx === activeIndex && cardWidth > 0 ? (
                <VideoPlayer
                  uri={uri}
                  controls="post"
                  shouldPlay={shouldPlay}
                  muted={muted}
                  onToggleMute={onToggleMute}
                  style={StyleSheet.absoluteFill}
                />
              ) : null
            ) : (
              <PostImage
                uri={uri}
                style={{ width: cardWidth, height }}
                resizeMode={type === 'gif' ? 'contain' : 'cover'}
              />
            )}
            {type === 'gif' && (
              <View pointerEvents="none" style={[styles.counter, { right: undefined, left: 10 }]}>
                <Text style={styles.counterText}>GIF</Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {items.length > 1 ? (
        <>
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {activeIndex + 1} / {items.length}
            </Text>
          </View>
          <View style={styles.dots}>
            {items.map((_, i) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Show media ${i + 1}`}
                hitSlop={5}
                onPress={() => scroll.current?.scrollTo({ x: i * cardWidth, animated: true })}
                key={i}
                style={[
                  styles.dot,
                  {
                    width: i === activeIndex ? 7 : 5,
                    height: i === activeIndex ? 7 : 5,
                    backgroundColor: i === activeIndex ? t.accent : t.textMuted,
                    opacity: i === activeIndex ? 1 : 0.45,
                  },
                ]}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  counter: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    paddingTop: 8,
    paddingBottom: 2,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});
