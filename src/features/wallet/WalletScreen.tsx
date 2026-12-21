import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import type { MainStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { walletRepository } from './walletRepository';

export function WalletScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Wallet'>) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const walletQuery = useQuery({
    queryKey: ['wallet'],
    queryFn: walletRepository.getSummary,
  });

  const claimMutation = useMutation({
    mutationFn: (perkId: string) => walletRepository.claimPerk(perkId),
    onSuccess: (res) => {
      haptics.success();
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['profile-me'] });
      showToast(`Unlocked voucher ${res.claimed.voucherCode}!`, 'success');
    },
    onError: (err) => {
      haptics.error();
      showToast(errorMessage(err), 'error');
    },
  });

  const data = walletQuery.data;

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: t.pill }]}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: t.text }]}>GivNpass Wallet · Hyderabad</Text>
      </View>

      <LinearGradient colors={['#4F46E5', '#7C3AED', '#0891B2']} style={styles.balanceCard}>
        <View>
          <Text style={styles.balLabel}>CIVIC BALANCE</Text>
          <Text style={styles.balValue}>{data?.credits ?? 0} PTS</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.tierText}>★ Verified Neighbor</Text>
          <Text style={styles.capText}>Daily earned: {data?.dailyPointsEarned ?? 0}/200</Text>
        </View>
      </LinearGradient>

      <Text style={[styles.secTitle, { color: t.text }]}>Redeem Local Hyderabad Perks</Text>
      {(data?.perks ?? []).map((perk) => {
        const claimed = data?.claimedPerks.find((c) => c.perkId === perk.id);
        return (
          <GlassCard key={perk.id} style={styles.perkCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.perkTitle, { color: t.text }]}>{perk.title}</Text>
              <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                {perk.partner} · 📍 {perk.zone}
              </Text>
              {claimed ? (
                <Text style={{ color: t.emerald, fontSize: 12, fontWeight: '800', marginTop: 4 }}>
                  Code: {claimed.voucherCode}
                </Text>
              ) : null}
            </View>
            <Pressable
              disabled={Boolean(claimed) || claimMutation.isPending}
              onPress={() => claimMutation.mutate(perk.id)}
              style={[
                styles.claimBtn,
                {
                  backgroundColor: claimed ? 'rgba(16, 185, 129, 0.14)' : t.accent,
                },
              ]}
            >
              <Text style={{ color: claimed ? t.emerald : '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                {claimed ? '✓ Claimed' : `${perk.cost} PTS`}
              </Text>
            </Pressable>
          </GlassCard>
        );
      })}

      <Text style={[styles.secTitle, { color: t.text }]}>Recent Credit Activity</Text>
      {(data?.activity ?? []).slice(0, 6).map((act) => (
        <View
          key={act.id}
          style={[styles.actRow, { backgroundColor: t.panelSolid, borderColor: t.border }]}
        >
          <Text style={{ color: t.text, fontSize: 13, flex: 1 }}>{act.label}</Text>
          <Text
            style={{
              color: act.delta < 0 ? t.rose : t.emerald,
              fontSize: 12.5,
              fontWeight: '800',
            }}
          >
            {act.delta > 0 ? `+${act.delta}` : act.delta} PTS
          </Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontWeight: '800' },
  balanceCard: {
    borderRadius: radii.xl,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '700' },
  balValue: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 2 },
  tierText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  capText: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },
  secTitle: { fontSize: 15, fontWeight: '800', marginTop: 6 },
  perkCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  perkTitle: { fontSize: 14, fontWeight: '700' },
  claimBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.full },
  actRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
