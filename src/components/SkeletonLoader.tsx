import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { radii, spacing, useTheme } from '../theme';
import { GlassCard } from './GlassCard';

function ShimmerBox({ width, height, radius = 10 }: { width: number | `${number}%`; height: number; radius?: number }) {
  const t = useTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.85, { duration: 650 }), withTiming(0.45, { duration: 650 })),
      -1,
      true,
    );
  }, [opacity]);

  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[
        anim,
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: t.isDark ? '#1E293B' : '#E2E8F0',
        },
      ]}
    />
  );
}

export function FeedSkeleton() {
  return (
    <View style={styles.stack}>
      {[true, false].map((withMedia, i) => (
        <GlassCard key={i} style={styles.card}>
          <View style={styles.head}>
            <ShimmerBox width={42} height={42} radius={21} />
            <View style={styles.meta}>
              <ShimmerBox width="52%" height={14} />
              <ShimmerBox width="36%" height={11} />
            </View>
            <ShimmerBox width={58} height={22} radius={9999} />
          </View>
          <ShimmerBox width="85%" height={16} />
          <ShimmerBox width="100%" height={12} />
          {withMedia ? <ShimmerBox width="100%" height={190} radius={radii.md} /> : null}
          <View style={styles.actions}>
            <ShimmerBox width={64} height={30} radius={12} />
            <ShimmerBox width={64} height={30} radius={12} />
            <ShimmerBox width={96} height={32} radius={9999} />
          </View>
        </GlassCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  card: { gap: 11 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  meta: { flex: 1, gap: 6 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6 },
});
