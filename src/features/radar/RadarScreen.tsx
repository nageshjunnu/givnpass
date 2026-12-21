import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import { SIGNAL_CATEGORIES, SignalCategoryId } from '../../constants/categories';
import { RADAR_RANGE_OPTIONS_KM } from '../../constants/localities';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { MainStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { socketService } from '../../services/socket/socketService';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import type { RadarBlip } from '../../types/domain';
import { formatExpiryCountdown } from '../../utils/countdown';
import { formatDistance } from '../../utils/geo';
import { radarRepository } from './radarRepository';

export function RadarScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Radar'>) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const selectedZone = useAppStore((s) => s.selectedZone);
  const setCategoryOnFeed = useAppStore((s) => s.setCategory);
  const showToast = useAppStore((s) => s.showToast);

  const [rangeKm, setRangeKm] = useState<number>(10);
  const [catFilter, setCatFilter] = useState<SignalCategoryId>('All');
  const [includeNeighbors, setIncludeNeighbors] = useState(true);
  const [selectedBlip, setSelectedBlip] = useState<RadarBlip | null>(null);

  const radarSize = Math.min(width - 36, 360);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      rotation.value = 0;
      return;
    }
    rotation.value = withRepeat(
      withTiming(360, { duration: 4200, easing: Easing.linear }),
      -1,
      false,
    );
  }, [reducedMotion, rotation]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const scanQuery = useQuery({
    queryKey: ['radar-scan', selectedZone, rangeKm, catFilter, includeNeighbors],
    queryFn: () =>
      radarRepository.scan({
        locality: selectedZone === 'Hyderabad' ? 'Jubilee Hills' : selectedZone,
        rangeKm,
        category: catFilter,
        includeNeighbors,
      }),
    refetchInterval: 15000,
  });

  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;
    const onRadarUpdate = () => {
      void queryClient.invalidateQueries({ queryKey: ['radar-scan'] });
    };
    socket.on('radar:update', onRadarUpdate);
    return () => {
      socket.off('radar:update', onRadarUpdate);
    };
  }, [queryClient]);

  const blips = scanQuery.data?.blips ?? [];
  const signalsCount = scanQuery.data?.signalsCount ?? 0;
  const neighborsCount = scanQuery.data?.neighborsCount ?? 0;
  const centerName = scanQuery.data?.center.locality ?? 'Jubilee Hills';

  const getCategoryMeta = (cat: string) =>
    SIGNAL_CATEGORIES.find((c) => c.id === cat) || SIGNAL_CATEGORIES[0];

  return (
    <Screen contentStyle={styles.container}>
      {/* Top Bar */}
      <View style={styles.topRow}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: t.pill, borderColor: t.border }]}
        >
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
        </Pressable>
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: t.text }]}>Neighborhood Radar</Text>
          <Text style={[styles.sub, { color: t.textMuted }]}>Live signals around {centerName}</Text>
        </View>
        <View style={[styles.liveDot, { backgroundColor: t.emerald }]} />
      </View>

      {/* Range Selector + Neighbors Toggle */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {RADAR_RANGE_OPTIONS_KM.map((km) => {
          const active = rangeKm === km;
          return (
            <Pressable
              key={km}
              onPress={() => {
                haptics.selection();
                setRangeKm(km);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? t.cyan : t.panelSolid,
                  borderColor: active ? 'transparent' : t.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : t.textSecondary }]}>
                {km} km
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => {
            haptics.selection();
            setIncludeNeighbors((v) => !v);
          }}
          style={[
            styles.chip,
            {
              backgroundColor: includeNeighbors ? t.emerald : t.panelSolid,
              borderColor: includeNeighbors ? 'transparent' : t.border,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: includeNeighbors ? '#FFFFFF' : t.textSecondary }]}>
            👥 Neighbors {includeNeighbors ? 'ON' : 'OFF'}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Concentric Radar Stage */}
      <View
        style={[
          styles.stage,
          {
            width: radarSize,
            height: radarSize,
            borderRadius: radarSize / 2,
            borderColor: t.borderStrong,
            backgroundColor: t.isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.09)',
          },
        ]}
      >
        {/* Crosshairs */}
        <View style={[styles.crossH, { backgroundColor: t.border }]} />
        <View style={[styles.crossV, { backgroundColor: t.border }]} />

        {/* Range Rings */}
        {[0.25, 0.5, 0.75, 1].map((frac, i) => {
          const d = radarSize * frac;
          const ringKm = (rangeKm * frac).toFixed(frac === 0.25 ? 1 : 0);
          return (
            <View
              key={i}
              pointerEvents="none"
              style={[
                styles.ring,
                {
                  width: d,
                  height: d,
                  borderRadius: d / 2,
                  left: (radarSize - d) / 2,
                  top: (radarSize - d) / 2,
                },
              ]}
            >
              <Text style={[styles.ringLabel, { color: t.textMuted, backgroundColor: t.bg }]}>
                {ringKm}km
              </Text>
            </View>
          );
        })}

        {/* Rotating Sweep Wedge */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, sweepStyle]}
        >
          <Svg width={radarSize} height={radarSize} viewBox={`0 0 ${radarSize} ${radarSize}`}>
            <Defs>
              <RadialGradient id="sweepGrad" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                <Stop offset="100%" stopColor="#06B6D4" stopOpacity={0.12} />
              </RadialGradient>
            </Defs>
            <Path
              d={`M ${radarSize / 2} ${radarSize / 2} L ${radarSize / 2} 0 A ${radarSize / 2} ${radarSize / 2} 0 0 1 ${radarSize * 0.85} ${radarSize * 0.15} Z`}
              fill="url(#sweepGrad)"
            />
            <Line
              x1={radarSize / 2}
              y1={radarSize / 2}
              x2={radarSize / 2}
              y2={0}
              stroke="#34D399"
              strokeWidth={2}
            />
          </Svg>
        </Animated.View>

        {/* Center You Pin */}
        <View style={styles.meWrap}>
          <LinearGradient colors={['#4F46E5', '#06B6D4']} style={styles.meDot} />
          <Text style={[styles.meText, { color: t.textSecondary }]}>You</Text>
        </View>

        {/* Blips */}
        {blips.map((blip) => {
          const radiusRatio = Math.min(1, blip.distanceKm / Math.max(1, rangeKm)) * 0.44;
          const rad = (blip.bearingDeg * Math.PI) / 180;
          const cx = radarSize / 2 + radarSize * radiusRatio * Math.sin(rad);
          const cy = radarSize / 2 - radarSize * radiusRatio * Math.cos(rad);
          const isSelected = selectedBlip?.id === blip.id;

          if (blip.kind === 'signal') {
            const meta = getCategoryMeta(blip.category);
            return (
              <Pressable
                key={blip.id}
                onPress={() => {
                  haptics.selection();
                  setSelectedBlip(blip);
                }}
                style={[
                  styles.blip,
                  {
                    left: cx - 16,
                    top: cy - 16,
                    borderColor: meta.color,
                    backgroundColor: t.panelSolid,
                    transform: [{ scale: isSelected ? 1.24 : 1 }],
                  },
                ]}
              >
                <Text style={{ fontSize: 15 }}>{meta.icon}</Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={blip.id}
              onPress={() => {
                haptics.selection();
                setSelectedBlip(blip);
              }}
              style={[
                styles.neighborBlip,
                {
                  left: cx - 13,
                  top: cy - 13,
                  borderColor: t.emerald,
                  transform: [{ scale: isSelected ? 1.24 : 1 }],
                },
              ]}
            >
              <Avatar uri={blip.user.avatar} name={blip.user.name} size={22} />
            </Pressable>
          );
        })}
      </View>

      {/* Category Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {SIGNAL_CATEGORIES.map((c) => {
          const active = catFilter === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => setCatFilter(c.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? t.accent : t.panelSolid,
                  borderColor: active ? 'transparent' : t.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : t.textSecondary }]}>
                {c.icon} {c.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Live Counters */}
      <View style={styles.statsRow}>
        <GlassCard style={styles.statBox}>
          <Text style={[styles.statNum, { color: t.text }]}>{signalsCount}</Text>
          <Text style={[styles.statLabel, { color: t.textSecondary }]}>
            signals within {rangeKm} km
          </Text>
        </GlassCard>
        <GlassCard style={styles.statBox}>
          <Text style={[styles.statNum, { color: t.text }]}>{neighborsCount}</Text>
          <Text style={[styles.statLabel, { color: t.textSecondary }]}>
            neighbors nearby (≥250m)
          </Text>
        </GlassCard>
      </View>

      {/* Selected Blip Detail Card */}
      {selectedBlip ? (
        <GlassCard strongBorder style={styles.detailCard}>
          {selectedBlip.kind === 'signal' ? (
            <>
              <View style={styles.detailHead}>
                <Text style={[styles.detailTag, { color: t.accent }]}>
                  {getCategoryMeta(selectedBlip.category).icon} {selectedBlip.category}
                </Text>
                <Text style={[styles.detailDist, { color: t.cyan }]}>
                  {formatDistance(selectedBlip.distanceKm)} away
                </Text>
              </View>
              <Text style={[styles.detailTitle, { color: t.text }]}>{selectedBlip.title}</Text>
              <Text numberOfLines={3} style={{ color: t.textSecondary, fontSize: 13 }}>
                {selectedBlip.body}
              </Text>
              <View style={styles.detailFoot}>
                <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
                  📍 {selectedBlip.zone} · {formatExpiryCountdown(selectedBlip.expiresAt).label}
                </Text>
                <Pressable
                  onPress={() => {
                    setCategoryOnFeed(selectedBlip.category);
                    showToast(`Filtered feed to ${selectedBlip.category}`);
                    navigation.navigate('Home');
                  }}
                  style={[styles.goBtn, { backgroundColor: t.accent }]}
                >
                  <Text style={styles.goText}>View in feed ›</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.detailHead}>
                <Text style={[styles.detailTag, { color: t.emerald }]}>● Online Neighbor</Text>
                <Text style={[styles.detailDist, { color: t.cyan }]}>
                  ~{formatDistance(selectedBlip.distanceKm)} away (fuzzed)
                </Text>
              </View>
              <Text style={[styles.detailTitle, { color: t.text }]}>{selectedBlip.user.name}</Text>
              <Text style={{ color: t.textSecondary, fontSize: 13 }}>{selectedBlip.user.bio}</Text>
              <View style={styles.detailFoot}>
                <Text style={{ color: t.textMuted, fontSize: 11.5 }}>📍 {selectedBlip.zone}</Text>
                <Pressable
                  onPress={() => navigation.navigate('Messages', { openUserId: selectedBlip.user.id })}
                  style={[styles.goBtn, { backgroundColor: t.accent }]}
                >
                  <Text style={styles.goText}>Message ›</Text>
                </Pressable>
              </View>
            </>
          )}
        </GlassCard>
      ) : (
        <GlassCard style={styles.emptyDetail}>
          <Text style={{ color: t.textMuted, fontSize: 13, textAlign: 'center' }}>
            Tap a blip on the radar to inspect nearby signals or neighbors.
          </Text>
        </GlassCard>
      )}

      {/* Nearby Now List */}
      <Text style={[styles.listTitle, { color: t.text }]}>Nearby now</Text>
      {blips.length === 0 ? (
        <EmptyState
          icon="📡"
          title="Nothing in range"
          subtitle="Try widening the radar radius or choosing All Signals."
        />
      ) : (
        blips.map((blip) => (
          <Pressable
            key={blip.id}
            onPress={() => setSelectedBlip(blip)}
            style={[
              styles.rowCard,
              { backgroundColor: t.panelSolid, borderColor: t.border },
            ]}
          >
            {blip.kind === 'signal' ? (
              <View style={[styles.rowIcon, { backgroundColor: t.indigoSoft }]}>
                <Text style={{ fontSize: 18 }}>{getCategoryMeta(blip.category).icon}</Text>
              </View>
            ) : (
              <Avatar uri={blip.user.avatar} name={blip.user.name} size={36} online />
            )}
            <View style={styles.rowMeta}>
              <Text numberOfLines={1} style={[styles.rowTitle, { color: t.text }]}>
                {blip.kind === 'signal' ? blip.title : blip.user.name}
              </Text>
              <Text numberOfLines={1} style={{ color: t.textMuted, fontSize: 11.5 }}>
                {blip.kind === 'signal'
                  ? `${blip.category} · ${blip.zone}`
                  : `Neighbor · ${blip.zone}`}
              </Text>
            </View>
            <Text style={[styles.rowDist, { color: t.cyan }]}>
              {formatDistance(blip.distanceKm)}
            </Text>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: { flex: 1 },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 12 },
  liveDot: { width: 10, height: 10, borderRadius: 5 },
  chipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  stage: {
    alignSelf: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  crossH: { position: 'absolute', left: 0, right: 0, top: '50%', height: 1 },
  crossV: { position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1 },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(16, 185, 129, 0.4)',
    alignItems: 'center',
  },
  ringLabel: { fontSize: 9, fontWeight: '700', paddingHorizontal: 4, marginTop: 2 },
  meWrap: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -10,
    marginTop: -10,
    alignItems: 'center',
  },
  meDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  meText: { fontSize: 9.5, fontWeight: '800', marginTop: 2 },
  blip: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  neighborBlip: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBox: { flex: 1, padding: 12, gap: 2 },
  statNum: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11.5 },
  detailCard: { gap: 8 },
  emptyDetail: { paddingVertical: 14 },
  detailHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailTag: { fontSize: 12, fontWeight: '800' },
  detailDist: { fontSize: 12, fontWeight: '700' },
  detailTitle: { fontSize: 15.5, fontWeight: '800' },
  detailFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  goBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.full },
  goText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  listTitle: { fontSize: 15.5, fontWeight: '800', marginTop: 4 },
  rowCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowMeta: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  rowDist: { fontSize: 12, fontWeight: '800' },
});
