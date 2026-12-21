import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { haptics } from '../services/haptics/hapticService';
import { radii, useTheme } from '../theme';

export type DockTab = 'feed' | 'profile' | 'messages' | 'create' | 'explore' | 'search';

interface FloatingDockProps {
  activeTab: DockTab;
  unreadMessages: number;
  onSelect: (tab: DockTab) => void;
}

export function FloatingDock({ activeTab, unreadMessages, onSelect }: FloatingDockProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const press = (tab: DockTab) => {
    haptics.selection();
    onSelect(tab);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: Math.max(12, insets.bottom + 6) }]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: t.panelSolid,
            borderColor: t.borderStrong,
            shadowColor: t.isDark ? '#000000' : '#0F172A',
          },
        ]}
      >
        <Pressable
          onPress={() => press('profile')}
          accessibilityRole="button"
          accessibilityLabel="Profile"
          style={[styles.btn, activeTab === 'profile' && { backgroundColor: t.indigoSoft }]}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={8} r={4} stroke="#8B5CF6" strokeWidth={2.1} />
            <Path d="M4 20c1.8-4 5-6 8-6s6.2 2 8 6" stroke="#8B5CF6" strokeWidth={2.1} strokeLinecap="round" />
          </Svg>
        </Pressable>

        <Pressable
          onPress={() => press('messages')}
          accessibilityRole="button"
          accessibilityLabel="Messages"
          style={[styles.btn, activeTab === 'messages' && { backgroundColor: t.indigoSoft }]}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Rect x={3} y={5} width={18} height={14} rx={3} stroke="#0EA5E9" strokeWidth={2.1} />
            <Path d="M4 7l8 6 8-6" stroke="#0EA5E9" strokeWidth={2.1} strokeLinecap="round" />
          </Svg>
          {unreadMessages > 0 ? (
            <View style={[styles.badge, { backgroundColor: t.rose }]}>
              <Text style={styles.badgeText}>{unreadMessages > 9 ? '9+' : unreadMessages}</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => press('create')}
          accessibilityRole="button"
          accessibilityLabel="Create New Signal"
          style={styles.centerWrap}
        >
          <LinearGradient
            colors={['#6366F1', '#8B5CF6', '#06B6D4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.centerBtn, { borderColor: t.panelSolid }]}
          >
            <Text style={styles.plusText}>+</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => press('explore')}
          accessibilityRole="button"
          accessibilityLabel="Explore Signals"
          style={[styles.btn, activeTab === 'explore' && { backgroundColor: t.indigoSoft }]}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={12} r={9} stroke="#10B981" strokeWidth={2.1} />
            <Path
              d="M15.8 8.2l-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4z"
              stroke="#10B981"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>

        <Pressable
          onPress={() => press('search')}
          accessibilityRole="button"
          accessibilityLabel="Search Signals"
          style={[
            styles.btn,
            styles.searchHighlight,
            {
              borderColor: t.borderStrong,
              backgroundColor: t.isDark ? 'rgba(99, 102, 241, 0.28)' : 'rgba(99, 102, 241, 0.14)',
            },
          ]}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Circle cx={11} cy={11} r={7} stroke="#F59E0B" strokeWidth={2.3} />
            <Path d="M21 21l-4.35-4.35" stroke="#F59E0B" strokeWidth={2.3} strokeLinecap="round" />
          </Svg>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    width: '100%',
    maxWidth: 440,
    height: 62,
    borderRadius: radii.full,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  btn: {
    width: 46,
    height: 44,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchHighlight: {
    borderWidth: 1,
  },
  centerWrap: {
    marginTop: -12,
  },
  centerBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  plusText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '600',
    marginTop: -2,
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
});
