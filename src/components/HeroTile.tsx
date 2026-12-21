import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export type HeroHue = 'indigo' | 'teal' | 'violet' | 'sky' | 'pink' | 'amber' | 'green' | 'red' | 'orange';

const HUE_GRADIENTS: Record<HeroHue, [string, string]> = {
  indigo: ['#8F90F9', '#4F46E5'],
  teal: ['#5EE0D6', '#0E9AA7'],
  violet: ['#C4A6FF', '#7C3AED'],
  sky: ['#7CC4FF', '#2D7CF0'],
  pink: ['#FFA3C8', '#EC4899'],
  amber: ['#FFD45E', '#F0A10A'],
  green: ['#6BE59A', '#1FB85A'],
  red: ['#FF8A80', '#EF3B2D'],
  orange: ['#FFB27A', '#F2681A'],
};

interface HeroTileProps {
  icon: string;
  hue?: HeroHue;
}

export function HeroTile({ icon, hue = 'indigo' }: HeroTileProps) {
  const colors = HUE_GRADIENTS[hue];

  return (
    <View style={styles.wrap}>
      <View style={[styles.glow, { backgroundColor: colors[1] }]} />
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.tile, { shadowColor: colors[1] }]}
      >
        <View style={styles.gloss} />
        <Text style={styles.icon}>{icon}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  glow: {
    position: 'absolute',
    bottom: -4,
    width: 56,
    height: 14,
    borderRadius: 99,
    opacity: 0.35,
  },
  tile: {
    width: 78,
    height: 78,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.38,
    shadowRadius: 18,
    elevation: 8,
    overflow: 'hidden',
  },
  gloss: {
    position: 'absolute',
    top: 4,
    left: 10,
    right: 10,
    height: 22,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  icon: {
    fontSize: 34,
  },
});
