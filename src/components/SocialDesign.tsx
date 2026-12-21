import skyline from '../assets/skyline.jpg';
import lake from '../assets/lake.jpg';
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme';

const paths = {
  edit: 'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',
  video: 'M2 5h13v14H2zM15 10l7-4v12l-7-4',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6',
  plus: 'M12 4v16M4 12h16',
  back: 'M15 4l-8 8 8 8',
  chat: 'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',
  bell: 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
  drafts: 'M5 2h10l4 4v16H5zM9 11h6M9 15h5',
  radar: 'M21 12a9 9 0 1 1-9-9M12 12l8-9M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0z',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  moon: 'M21 15A10 10 0 0 1 9 3a10 10 0 1 0 12 12z',
  chart: 'M4 19V9M11 19V4M18 19v-6',
  shield: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
  send: 'M12 19V5M5 12l7-7 7 7',
  photo: 'M2 6h5l2-3h6l2 3h5v14H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  pin: 'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 6 8 0M9 9v1M15 9v1',
};
export function SocialIcon({
  name,
  color = '#2486f5',
  size = 22,
}: {
  name: keyof typeof paths;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
export function Scenery({ profile = false }: { profile?: boolean }) {
  const { isDark } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={profile ? lake : skyline}
        style={[StyleSheet.absoluteFill, { width: '100%', height: profile ? '65%' : '100%' }]}
      />
      <LinearGradient
        style={StyleSheet.absoluteFill}
        locations={[0, 0.32, 0.62, 1]}
        colors={
          profile
            ? ['#bdd8ff88', '#fff0ffb0', '#d8dcf6', '#f3ecfa']
            : ['#88baffed', '#f7d8efe6', '#ffceb89a', '#76679833']
        }
      />
      {isDark && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#08152ac9' }]} />}
    </View>
  );
}
