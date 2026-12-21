import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SIGNAL_CATEGORIES } from '../../constants/categories';
import { ALL_LOCALITIES_OPTION } from '../../constants/localities';
import { useTranslation } from '../../localization/i18n';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import type { FeedMode, FeedSort } from '../../types/domain';

const SORT_LABELS: Record<FeedSort, string> = {
  latest: 'Sort: Latest',
  popular: 'Sort: Liked',
  expiring: 'Sort: Expiring',
};

export function FeedFilters() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const {
    selectedZone,
    feedMode,
    sortBy,
    category,
    searchQuery,
    setFeedMode,
    setSortBy,
    setCategory,
    resetFeedFilters,
    showToast,
  } = useAppStore();

  const hasFilter =
    selectedZone !== ALL_LOCALITIES_OPTION ||
    category !== 'All' ||
    feedMode !== 'for-you' ||
    sortBy !== 'latest' ||
    searchQuery.trim().length > 0;

  const cycleSort = () => {
    haptics.selection();
    const order: FeedSort[] = ['latest', 'popular', 'expiring'];
    setSortBy(order[(order.indexOf(sortBy) + 1) % order.length]);
  };

  const modes: Array<{ id: FeedMode; label: string }> = [
    { id: 'for-you', label: tr('forYou') },
    { id: 'following', label: tr('following') },
    { id: 'nearby', label: tr('nearby') },
  ];

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {modes.map((m) => {
          const active = feedMode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                haptics.selection();
                setFeedMode(m.id);
              }}
              style={[
                styles.modePill,
                {
                  backgroundColor: active ? t.accent : t.panelSolid,
                  borderColor: active ? 'transparent' : t.border,
                },
              ]}
            >
              <Text style={[styles.modeText, { color: active ? '#FFFFFF' : t.text }]}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={cycleSort}
          style={[
            styles.modePill,
            {
              backgroundColor: sortBy !== 'latest' ? t.violet : t.panelSolid,
              borderColor: sortBy !== 'latest' ? 'transparent' : t.border,
            },
          ]}
        >
          <Text style={[styles.modeText, { color: sortBy !== 'latest' ? '#FFFFFF' : t.text }]}>
            {SORT_LABELS[sortBy]} ▾
          </Text>
        </Pressable>
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {SIGNAL_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => {
                haptics.selection();
                setCategory(cat.id);
              }}
              style={[
                styles.catPill,
                {
                  backgroundColor: active ? t.accent : t.pill,
                  borderColor: active ? 'transparent' : t.border,
                },
              ]}
            >
              <Text style={[styles.catText, { color: active ? '#FFFFFF' : t.text }]}>
                {cat.icon} {cat.label}
              </Text>
            </Pressable>
          );
        })}

        {hasFilter ? (
          <Pressable
            onPress={() => {
              haptics.light();
              resetFeedFilters();
              showToast('Filters reset');
            }}
            accessibilityRole="button"
            accessibilityLabel="Reset active filters"
            style={[styles.resetBtn, { borderColor: 'rgba(225, 29, 72, 0.35)' }]}
          >
            <Text style={{ color: t.rose, fontSize: 13, fontWeight: '800' }}>↺</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { gap: 6, paddingVertical: 2 },
  modePill: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: { fontSize: 11.5, fontWeight: '700' },
  catPill: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catText: { fontSize: 11.5, fontWeight: '700' },
  resetBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
