import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { feedRepository } from '../feed/feedRepository';
import { profileRepository } from './profileRepository';

interface NeighborProfileModalProps {
  userId: string | null;
  onClose: () => void;
  onMessageUser: (userId: string) => void;
}

export function NeighborProfileModal({
  userId,
  onClose,
  onMessageUser,
}: NeighborProfileModalProps) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const query = useQuery({
    queryKey: ['neighbor-profile', userId],
    queryFn: () => profileRepository.getUserById(userId!),
    enabled: Boolean(userId),
  });

  const person = query.data?.user;

  return (
    <Modal visible={Boolean(userId)} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: t.panelSolid, borderColor: t.borderStrong }]}>
          <LinearGradient colors={['#4F46E5', '#8B5CF6', '#06B6D4']} style={styles.banner}>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>✕</Text>
            </Pressable>
          </LinearGradient>

          {person ? (
            <View style={styles.body}>
              <View style={styles.avatarRow}>
                <Avatar uri={person.avatar} name={person.name} size={70} online={person.online} />
                <View style={styles.actions}>
                  <Button
                    label={person.isFollowing ? 'Following ✓' : '+ Follow'}
                    variant={person.isFollowing ? 'soft' : 'primary'}
                    onPress={async () => {
                      await feedRepository.toggleFollow(person.id);
                      void queryClient.invalidateQueries({ queryKey: ['neighbor-profile', userId] });
                      void queryClient.invalidateQueries({ queryKey: ['feed'] });
                    }}
                    style={styles.smallBtn}
                  />
                  <Button
                    label="Message"
                    variant="soft"
                    onPress={() => onMessageUser(person.id)}
                    style={styles.smallBtn}
                  />
                </View>
              </View>

              <Text style={[styles.name, { color: t.text }]}>{person.name}</Text>
              <Text style={{ color: t.textSecondary, fontSize: 12.5 }}>
                @{person.username} · 📍 {person.zone}
              </Text>
              <Text style={{ color: t.text, fontSize: 13.5, lineHeight: 19, marginTop: 4 }}>
                {person.bio || 'Active Hyderabad neighbor on GivNpass.'}
              </Text>

              <View style={styles.stats}>
                <View style={[styles.statBox, { backgroundColor: t.cardInner }]}>
                  <Text style={[styles.statNum, { color: t.text }]}>{person.followerCount}</Text>
                  <Text style={{ color: t.textMuted, fontSize: 11 }}>Followers</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: t.cardInner }]}>
                  <Text style={[styles.statNum, { color: t.text }]}>{person.followingCount}</Text>
                  <Text style={{ color: t.textMuted, fontSize: 11 }}>Following</Text>
                </View>
              </View>

              <Pressable
                onPress={async () => {
                  await profileRepository.blockUser(person.id);
                  showToast(`Blocked ${person.name}`);
                  onClose();
                }}
              >
                <Text style={{ color: t.rose, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                  Block Neighbor
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ padding: 28, alignItems: 'center' }}>
              <Text style={{ color: t.textSecondary }}>Loading neighbor profile…</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  card: { borderRadius: radii.xl, borderWidth: 1, overflow: 'hidden' },
  banner: { height: 90, padding: 12, alignItems: 'flex-end' },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(2,6,23,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 16, gap: 8 },
  avatarRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: -44 },
  actions: { flexDirection: 'row', gap: 8 },
  smallBtn: { minHeight: 36, paddingHorizontal: 14 },
  name: { fontSize: 18, fontWeight: '800', marginTop: 4 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 8 },
  statBox: { flex: 1, borderRadius: radii.md, padding: 10, alignItems: 'center' },
  statNum: { fontSize: 16, fontWeight: '800' },
});
