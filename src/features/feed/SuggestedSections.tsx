import { PostImage } from '../../components/PostImage';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { radii, useTheme } from '../../theme';
import type { SignalPost, User } from '../../types/domain';

interface SuggestedSectionsProps {
  signals: SignalPost[];
  accounts: User[];
  onPressSignal: (signal: SignalPost) => void;
  onSeeAllSignals: () => void;
  onPressAccount: (userId: string) => void;
  onToggleFollow: (userId: string) => void;
}

export function SuggestedSections({
  signals,
  accounts,
  onPressSignal,
  onSeeAllSignals,
  onPressAccount,
  onToggleFollow,
}: SuggestedSectionsProps) {
  const t = useTheme();

  if (signals.length === 0 && accounts.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {signals.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.headingRow}>
            <View>
              <Text style={[styles.heading, { color: t.text }]}>Suggested Signals</Text>
              <Text style={[styles.sub, { color: t.textMuted }]}>
                Posts matching your selected area and interests
              </Text>
            </View>
            <Pressable onPress={onSeeAllSignals}>
              <Text style={[styles.seeAll, { color: t.emerald }]}>SEE ALL ↗</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.track}
          >
            {signals.slice(0, 6).map((sig) => (
              <Pressable
                key={sig.id}
                onPress={() => onPressSignal(sig)}
                style={[styles.sigCard, { borderColor: t.border }]}
              >
                {sig.imageUrls[0] ? (
                  <PostImage
                    uri={sig.imageUrls[0]}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                ) : (
                  <LinearGradient colors={['#172554', '#4F46E5']} style={StyleSheet.absoluteFill} />
                )}
                <LinearGradient
                  colors={['transparent', 'rgba(2,6,23,0.88)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.catBadge}>
                  <Text style={styles.catText}>{sig.category}</Text>
                </View>
                <View style={styles.sigCopy}>
                  <Text numberOfLines={2} style={styles.sigTitle}>
                    {sig.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.sigMeta}>
                    📍 {sig.zone} · {sig.author?.name || 'Neighbor'}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {accounts.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.headingRow}>
            <View>
              <Text style={[styles.heading, { color: t.text }]}>Suggested Popular Accounts</Text>
              <Text style={[styles.sub, { color: t.textMuted }]}>
                Active Hyderabad neighbors on GivNpass
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.track}
          >
            {accounts.map((acc) => (
              <View
                key={acc.id}
                style={[styles.accCard, { backgroundColor: t.panelSolid, borderColor: t.border }]}
              >
                <Pressable onPress={() => onPressAccount(acc.id)} style={styles.accCenter}>
                  <Avatar uri={acc.avatar} name={acc.name} size={46} online={acc.online} />
                  <Text numberOfLines={1} style={[styles.accName, { color: t.text }]}>
                    {acc.name}
                  </Text>
                  <Text numberOfLines={1} style={[styles.accZone, { color: t.textMuted }]}>
                    {acc.zone}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onToggleFollow(acc.id)}
                  style={[
                    styles.followBtn,
                    {
                      backgroundColor: acc.isFollowing ? 'rgba(16, 185, 129, 0.14)' : t.indigoSoft,
                      borderColor: acc.isFollowing ? 'rgba(16, 185, 129, 0.35)' : t.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={[styles.followText, { color: acc.isFollowing ? t.emerald : t.accent }]}
                  >
                    {acc.isFollowing ? 'Following' : '+ Follow'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18, marginTop: 6, marginBottom: 24 },
  section: { gap: 10 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 11.5, marginTop: 2 },
  seeAll: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  track: { gap: 10 },
  sigCard: {
    width: 158,
    height: 176,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'space-between',
    padding: 10,
  },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
  },
  catText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  sigCopy: { gap: 3 },
  sigTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', lineHeight: 16 },
  sigMeta: { color: 'rgba(255,255,255,0.82)', fontSize: 10 },
  accCard: {
    width: 142,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  accCenter: { alignItems: 'center', gap: 5 },
  accName: { fontSize: 12.5, fontWeight: '700' },
  accZone: { fontSize: 11 },
  followBtn: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  followText: { fontSize: 11, fontWeight: '700' },
});
