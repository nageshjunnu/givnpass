import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutRectangle,
  type ViewProps,
} from 'react-native';
import { useTheme } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

const native = Platform.OS !== 'web';

export function Reveal({
  delay = 0,
  zoom = false,
  reduced,
  ...props
}: ViewProps & { delay?: number; zoom?: boolean; reduced: boolean }) {
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.spring(progress, {
      toValue: 1,
      delay,
      stiffness: 185,
      damping: 20,
      mass: 0.78,
      useNativeDriver: native,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced, delay]);
  return (
    <Animated.View
      {...props}
      style={[
        props.style,
        {
          opacity: progress.interpolate({
            inputRange: [0, 0.75],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          }),
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [zoom ? 6 : 26, 0],
              }),
            },
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [zoom ? 0.62 : 0.97, 1],
              }),
            },
          ],
        },
      ]}
    />
  );
}

export function ChatFilters({
  tab,
  lists,
  onChange,
}: {
  tab: string;
  lists: Record<string, unknown[]>;
  onChange: (value: string) => void;
}) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [frames, setFrames] = useState<Record<string, LayoutRectangle>>({});
  const left = useRef(new Animated.Value(0)).current;
  const width = useRef(new Animated.Value(0)).current;
  const ready = useRef(false);
  const target = frames[tab];
  useEffect(() => {
    if (!target) return;
    if (!ready.current || reduced) {
      left.setValue(target.x);
      width.setValue(target.width);
      ready.current = true;
      return;
    }
    const animate = (value: Animated.Value, toValue: number) =>
      Animated.spring(value, { toValue, stiffness: 225, damping: 24, useNativeDriver: false });
    const animation = Animated.parallel([animate(left, target.x), animate(width, target.width)]);
    animation.start();
    return () => animation.stop();
  }, [target, left, width, reduced]);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingVertical: 15 }}
    >
      <View style={{ flexDirection: 'row', gap: 7 }}>
        {Object.entries(lists).map(([key, list]) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
            onLayout={({ nativeEvent: { layout } }) =>
              setFrames((prev) => ({ ...prev, [key]: layout }))
            }
            onPress={() => onChange(key)}
            style={{
              borderRadius: 22,
              paddingVertical: 9,
              paddingHorizontal: 13,
              backgroundColor: t.isDark ? t.pill : '#e9e9f5',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '600', color: t.text }}>
              {key} {list.length}
            </Text>
          </Pressable>
        ))}
        {target && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left,
              width,
              borderRadius: 22,
              backgroundColor: '#1878ef',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden',
            }}
          >
            <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: 'white' }}>
              {tab} {lists[tab].length}
            </Text>
          </Animated.View>
        )}
      </View>
    </ScrollView>
  );
}
