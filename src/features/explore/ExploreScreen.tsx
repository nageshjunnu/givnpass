import { PostImage } from '../../components/PostImage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { Screen } from '../../components/Screen';
import { FeedSkeleton } from '../../components/SkeletonLoader';
import { SIGNAL_CATEGORIES, SignalCategoryId } from '../../constants/categories';
import { useTranslation } from '../../localization/i18n';
import type { MainStackParamList } from '../../navigation/types';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { exploreRepository } from './exploreRepository';

export function ExploreScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Explore'>) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const selectedZone = useAppStore((s) => s.selectedZone);
  const setCategory = useAppStore((s) => s.setCategory);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const [activeTab, setActiveTab] = useState<SignalCategoryId>('All');

  const query = useQuery({
    queryKey: ['explore', selectedZone, activeTab],
    queryFn: () => exploreRepository.getExplore({ locality: selectedZone, category: activeTab }),
  });

  const grouped = query.data?.grouped ?? {};
  const categoryEntries = Object.entries(grouped);

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: t.pill, borderColor: t.border }]}
        >
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
        </Pressable>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: t.text }]}>{tr('exploreSignals')}</Text>
          <Text style={{ color: t.textMuted, fontSize: 12 }}>
            Useful updates from {selectedZone}
          </Text>
        </View>
        <View style={[styles.liveDot, { backgroundColor: t.emerald }]} />
      </View>

      {/* Trending Hashtags */}
      {(query.data?.trendingTags || []).length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {query.data!.trendingTags.map((tag) => (
            <Pressable
              key={tag.tag}
              onPress={() => {
                setSearchQuery(tag.tag.replace(/^#/, ''));
                navigation.navigate('Home');
              }}
              style={[
                styles.tagChip,
                { backgroundColor: t.indigoSoft, borderColor: t.borderStrong },
              ]}
            >
              <Text style={{ color: t.accent, fontSize: 12, fontWeight: '700' }}>
                {tag.tag} ({tag.count})
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {/* Category Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {SIGNAL_CATEGORIES.map((cat) => {
          const active = activeTab === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setActiveTab(cat.id)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? t.accent : t.panelSolid,
                  borderColor: active ? 'transparent' : t.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : t.textSecondary,
                  fontSize: 12.5,
                  fontWeight: '700',
                }}
              >
                {cat.icon} {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {query.isLoading ? (
        <FeedSkeleton />
      ) : categoryEntries.length === 0 ? (
        <EmptyState
          title="No matching signals yet"
          subtitle="Try another category or switch to All Hyderabad."
        />
      ) : (
        categoryEntries.map(([cat, items]) => (
          <View key={cat} style={styles.catGroup}>
            <View style={styles.catHeader}>
              <Text style={[styles.catTitle, { color: t.text }]}>{cat}</Text>
              <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
                {items.length} {items.length === 1 ? 'update' : 'updates'}
              </Text>
            </View>
            <View style={styles.grid}>
              {items.map((sig) => (
                <Pressable
                  key={sig.id}
                  onPress={() => {
                    setCategory(sig.category);
                    navigation.navigate('Home');
                  }}
                  style={[styles.card, { backgroundColor: t.panelSolid, borderColor: t.border }]}
                >
                  {sig.imageUrls[0] ? (
                    <PostImage uri={sig.imageUrls[0]} style={styles.cardImg} resizeMode="cover" />
                  ) : (
                    <View
                      style={[
                        styles.cardImg,
                        {
                          backgroundColor: t.indigoSoft,
                          justifyContent: 'center',
                          alignItems: 'center',
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 28 }}>📡</Text>
                    </View>
                  )}
                  <View style={styles.cardCopy}>
                    <Text numberOfLines={2} style={[styles.cardTitle, { color: t.text }]}>
                      {sig.title}
                    </Text>
                    <Text numberOfLines={1} style={{ color: t.textMuted, fontSize: 10.5 }}>
                      📍 {sig.zone} · {sig.author?.name || 'Neighbor'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1 },
  title: { fontSize: 21, fontWeight: '800' },
  liveDot: { width: 10, height: 10, borderRadius: 5 },
  row: { gap: 8, paddingVertical: 2 },
  tagChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: radii.full, borderWidth: 1 },
  tabPill: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: radii.full, borderWidth: 1 },
  catGroup: { gap: 8, marginTop: 6 },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catTitle: { fontSize: 15.5, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    width: '48.5%',
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardImg: { width: '100%', height: 132 },
  cardCopy: { padding: 10, gap: 4 },
  cardTitle: { fontSize: 12.5, fontWeight: '700', lineHeight: 17 },
});
