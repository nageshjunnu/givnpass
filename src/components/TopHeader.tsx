import { useQuery, useQueryClient } from '@tanstack/react-query';
import brandLogo from '../assets/givnpass-logo.webp';
import { Image } from 'react-native';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { notificationsRepository } from '../features/notifications/notificationsRepository';
import { socketService } from '../services/socket/socketService';
import { useAppStore } from '../store/appStore';
import { radii, spacing, useTheme } from '../theme';

interface TopHeaderProps {
  onBrandPress: () => void;
  onRadarPress: () => void;
  onNotificationsPress: () => void;
  onLocationPress: () => void;
  unreadNotifications?: number;
}

export function TopHeader({
  onBrandPress,
  onRadarPress,
  onNotificationsPress,
  onLocationPress,
  unreadNotifications,
}: TopHeaderProps) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const selectedZone = useAppStore((s) => s.selectedZone);
  const radarAngle = useSharedValue(0);
  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsRepository.list(),
    staleTime: 15_000,
  });
  const badgeCount = unreadNotifications ?? notificationsQuery.data?.unreadCount ?? 0;

  useEffect(() => {
    const off = socketService.on('notification:new', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    return off;
  }, [queryClient]);

  useEffect(() => {
    radarAngle.value = withRepeat(
      withTiming(360, { duration: 2400, easing: Easing.linear }),
      -1,
      false,
    );
  }, [radarAngle]);

  const radarSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${radarAngle.value}deg` }],
  }));

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: t.panelSolid,
          borderBottomColor: t.border,
        },
      ]}
    >
      <Pressable
        onPress={onBrandPress}
        accessibilityRole="button"
        accessibilityLabel="GivNpass Home"
        style={styles.brandBtn}
      >
        <Image source={brandLogo} style={styles.logoBox} resizeMode="cover" />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[styles.wordmark, { color: t.isDark ? '#F8FAFC' : '#1E1B4B' }]}>GivN</Text>
          <Svg width={49} height={28} viewBox="0 0 49 28">
            <Defs>
              <LinearGradient id="passGradient" x1="0%" y1="0%" x2="100%" y2="9%">
                <Stop offset="0%" stopColor={t.isDark ? '#818CF8' : '#4F46E5'} />
                <Stop offset="48%" stopColor={t.isDark ? '#C084FC' : '#7C3AED'} />
                <Stop offset="100%" stopColor={t.isDark ? '#22D3EE' : '#06B6D4'} />
              </LinearGradient>
            </Defs>
            <SvgText
              x={0}
              y={21}
              fontSize={20.5}
              fontWeight="800"
              letterSpacing={-0.8}
              fill="url(#passGradient)"
            >
              pass
            </SvgText>
          </Svg>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          onPress={onNotificationsPress}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={[styles.iconCircle, { backgroundColor: t.pill, borderColor: t.border }]}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path
              d="M15 17H5.5C4.67 17 4.2 16.05 4.71 15.4L5.6 14.27C5.86 13.94 6 13.53 6 13.11V10C6 6.69 8.69 4 12 4C15.31 4 18 6.69 18 10V13.11C18 13.53 18.14 13.94 18.4 14.27L19.29 15.4C19.8 16.05 19.33 17 18.5 17H15ZM15 17C15 18.66 13.66 20 12 20C10.34 20 9 18.66 9 17"
              stroke={badgeCount > 0 ? t.accent : t.text}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          {badgeCount > 0 ? (
            <View style={[styles.badge, { backgroundColor: t.rose }]}>
              <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={onRadarPress}
          accessibilityRole="button"
          accessibilityLabel="Open Neighborhood Radar"
          style={[styles.iconCircle, { backgroundColor: t.pill, borderColor: t.borderStrong }]}
        >
          <Animated.View style={radarSpinStyle}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Circle cx={12} cy={12} r={9} stroke={t.emerald} strokeWidth={2} />
              <Circle cx={12} cy={12} r={4.5} stroke={t.cyan} strokeWidth={1.6} />
              <Path d="M12 12L18 6" stroke={t.emerald} strokeWidth={2.2} strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </Pressable>

        <Pressable
          onPress={onLocationPress}
          accessibilityRole="button"
          accessibilityLabel={`Selected locality ${selectedZone}`}
          style={[styles.locationPill, { backgroundColor: t.pill, borderColor: t.borderStrong }]}
        >
          <View style={[styles.liveDot, { backgroundColor: t.emerald }]} />
          <Text numberOfLines={1} style={[styles.locLabel, { color: t.text }]}>
            {selectedZone}
          </Text>
          <Text style={{ color: t.textMuted, fontSize: 10 }}>▾</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 58,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoBox: {
    width: 35,
    height: 35,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 20.5,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 9999,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  locationPill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: radii.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 140,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  locLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
});
