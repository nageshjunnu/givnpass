import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

interface AvatarProps {
  uri?: string | null;
  name: string;
  size?: number;
  radius?: number;
  online?: boolean;
  storyRing?: 'unseen' | 'seen' | 'none';
}

export function Avatar({
  uri,
  name,
  size = 44,
  radius = size / 2,
  online,
  storyRing = 'none',
}: AvatarProps) {
  const t = useTheme();
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'G';

  const core = uri ? (
    <Image
      source={{ uri }}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: t.cardInner,
      }}
    />
  ) : (
    <LinearGradient
      colors={['#4F46E5', '#06B6D4']}
      style={[styles.fallback, { width: size, height: size, borderRadius: radius }]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.36) }]}>{initials}</Text>
    </LinearGradient>
  );

  if (storyRing === 'none') {
    return (
      <View style={{ width: size, height: size }}>
        {core}
        {online ? (
          <View
            style={[styles.onlineDot, { borderColor: t.panelSolid, backgroundColor: t.emerald }]}
          />
        ) : null}
      </View>
    );
  }

  const ringColors: [string, string, ...string[]] =
    storyRing === 'unseen'
      ? ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5']
      : ['#CBD5E1', '#94A3B8'];

  const outerSize = size + 8;
  return (
    <LinearGradient
      colors={ringColors}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={[styles.ring, { width: outerSize, height: outerSize, borderRadius: outerSize / 2 }]}
    >
      <View style={[styles.ringInner, { backgroundColor: t.bg, borderRadius: (size + 4) / 2 }]}>
        {core}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 9999,
    borderWidth: 2,
  },
  ring: {
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
