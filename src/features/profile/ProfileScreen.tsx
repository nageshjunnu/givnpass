import { feedRepository } from '../feed/feedRepository';
import { Reveal } from '../../components/SocialMotion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Scenery, SocialIcon } from '../../components/SocialDesign';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { GlassCard } from '../../components/GlassCard';
import { HYDERABAD_LOCALITIES } from '../../constants/localities';
import { useTranslation } from '../../localization/i18n';
import type { MainStackParamList } from '../../navigation/types';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import type { AppLanguage } from '../../types/domain';
import { authRepository } from '../auth/authRepository';
import { profileRepository } from './profileRepository';

export function ProfileScreen({
  route,
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Profile'>) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const glass = t.isDark ? '#18233ddd' : '#ffffffa8';
  const shortcuts = [
    { label: 'Chats', icon: 'chat', route: 'Messages' },
    { label: 'Alerts', icon: 'bell', route: 'Notifications' },
    { label: 'Drafts', icon: 'drafts', route: 'Drafts' },
    { label: 'Radar', icon: 'radar', route: 'Radar' },
  ] as const;
  const { t: tr, language, setLanguage } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const signOut = useAuthStore((s) => s.signOut);
  const biometricEnabled = useAuthStore((s) => s.biometricEnabled);
  const setBiometricEnabled = useAuthStore((s) => s.setBiometricEnabled);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const showToast = useAppStore((s) => s.showToast);

  const [openSection, setOpenSection] = useState<'account' | 'analytics' | 'personal' | null>(null);
  const [editName, setEditName] = useState(user?.name || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editZone, setEditZone] = useState(user?.zone || 'Jubilee Hills');

  const neighborId = route.params?.neighborId;
  const neighbor = useQuery({
    queryKey: ['neighbor-profile', neighborId],
    queryFn: () => profileRepository.getUserById(neighborId!),
    enabled: !!neighborId,
  });
  const meQuery = useQuery({
    queryKey: ['profile-me'],
    queryFn: profileRepository.getMe,
    enabled: !neighborId,
  });

  const activeUser = neighborId ? neighbor.data?.user : meQuery.data?.user || user;
  const analytics = meQuery.data?.analytics;

  const handleSavePersonal = async () => {
    try {
      const res = await profileRepository.updateMe({
        name: editName.trim(),
        bio: editBio.trim(),
        zone: editZone,
      });
      updateUser(res.user);
      setOpenSection(null);
      void queryClient.invalidateQueries({ queryKey: ['profile-me'] });
      showToast('Personal information updated', 'success');
    } catch {
      showToast('Could not update profile', 'error');
    }
  };

  const handleExportData = async () => {
    try {
      const data = await profileRepository.exportMyData();
      Alert.alert(
        'DPDP 2023 Data Export Ready',
        `Exported ${Array.isArray(data.signals) ? data.signals.length : 0} signals and profile metadata.`,
      );
    } catch {
      showToast('Could not export data', 'error');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This permanently erases your GivNpass profile and signals. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await profileRepository.deleteAccount();
            await signOut();
          },
        },
      ],
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <Scenery profile />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['top']} style={styles.heroTop}>
          <Pressable
            accessibilityLabel="Back"
            onPress={() => navigation.goBack()}
            style={styles.heroBtn}
          >
            <SocialIcon name="back" color={t.text} />
          </Pressable>
          <Pressable
            accessibilityLabel={tr('backToMain')}
            onPress={() => navigation.navigate('Home')}
            style={styles.heroBtn}
          >
            <SocialIcon name="radar" color={t.text} />
          </Pressable>
        </SafeAreaView>
        <Reveal
          reduced={reduced}
          zoom
          style={[styles.medallion, { backgroundColor: t.panelSolid }]}
        >
          <Avatar uri={activeUser?.avatar} name={activeUser?.name || 'Neighbor'} size={120} />
        </Reveal>

        <Reveal reduced={reduced} delay={60} style={styles.identity}>
          <Text style={[styles.name, { color: t.text }]}>
            {activeUser?.name || (neighbor.isError ? 'Profile unavailable' : 'Loading…')}
            {activeUser?.role === 'trusted' && (
              <Text accessibilityLabel="Trusted neighbor" style={{ color: '#1575ee' }}>
                {' '}
                ✓
              </Text>
            )}
          </Text>
          <Text style={{ color: t.textSecondary, fontSize: 13 }}>
            @{activeUser?.username} · {activeUser?.zone}
          </Text>
          <Text style={{ color: t.textSecondary, fontSize: 13 }}>
            {activeUser?.followerCount ?? 0} followers · {activeUser?.followingCount ?? 0} following
          </Text>
        </Reveal>
        {neighborId ? (
          <>
            <Reveal reduced={reduced} delay={125} style={{ margin: 16 }}>
              <LinearGradient
                colors={['#25334b', '#101b32', '#554697']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.banner}
              >
                <Text style={{ color: '#ffcf65', fontSize: 32 }}>★</Text>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={{ color: '#ffda83', fontWeight: '700', fontSize: 16 }}>
                    {activeUser?.zone || 'Hyderabad'}
                  </Text>
                  <Text style={{ color: 'white', lineHeight: 19 }}>
                    {activeUser?.bio || 'GivNpass neighbor'}
                  </Text>
                </View>
                <Reveal zoom delay={320} reduced={reduced}>
                  <Text style={{ fontSize: 42, color: '#bda6ff' }}>✦</Text>
                </Reveal>
              </LinearGradient>
            </Reveal>
            <Reveal
              reduced={reduced}
              delay={215}
              style={{ flexDirection: 'row', marginHorizontal: 16, gap: 8 }}
            >
              <Pressable
                style={[styles.tile, { backgroundColor: glass }]}
                onPress={() => navigation.goBack()}
              >
                <SocialIcon name="chat" />
                <Text style={{ color: t.text }}>Message</Text>
              </Pressable>
              {activeUser && (
                <Pressable
                  style={[styles.tile, { backgroundColor: glass }]}
                  onPress={async () => {
                    try {
                      await feedRepository.toggleFollow(neighborId);
                      await queryClient.invalidateQueries({
                        queryKey: ['neighbor-profile', neighborId],
                      });
                      void queryClient.invalidateQueries({ queryKey: ['feed'] });
                    } catch {
                      showToast('Could not update follow status', 'error');
                    }
                  }}
                >
                  <SocialIcon name="user" />
                  <Text style={{ color: t.text }}>
                    {activeUser.isFollowing ? 'Following ✓' : 'Follow'}
                  </Text>
                </Pressable>
              )}
              <Pressable
                style={[styles.tile, { backgroundColor: glass }]}
                onPress={() => navigation.navigate('Radar')}
              >
                <SocialIcon name="radar" />
                <Text style={{ color: t.text }}>Radar</Text>
              </Pressable>
            </Reveal>
            <Reveal
              reduced={reduced}
              delay={315}
              style={[styles.stack, { backgroundColor: glass, padding: 16 }]}
            >
              <Text style={{ color: t.text, fontWeight: '700' }}>Recent posts</Text>
              {!neighbor.isLoading && !neighbor.data?.signals.length && (
                <Text style={{ color: t.textSecondary, marginTop: 8 }}>No visible posts</Text>
              )}
              {neighbor.data?.signals
                .filter((post) => !post.scheduledAt || post.scheduledAt <= Date.now())
                .map((post) => (
                  <View
                    key={post.id}
                    style={{
                      paddingVertical: 12,
                      borderTopColor: t.border,
                      borderTopWidth: 1,
                      gap: 4,
                    }}
                  >
                    <Text style={{ fontWeight: '700', fontSize: 16, color: t.text }}>
                      {post.title}
                    </Text>
                    <Text style={{ color: t.textSecondary }}>{post.body}</Text>
                  </View>
                ))}
            </Reveal>
          </>
        ) : (
          <>
            <Reveal reduced={reduced} delay={115}>
              <Pressable style={{ margin: 16 }} onPress={() => navigation.navigate('Wallet')}>
                <LinearGradient
                  colors={['#25334b', '#101b32', '#554697']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.banner}
                >
                  <Text style={{ color: '#ffcf65', fontSize: 35 }}>★</Text>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ color: '#ffda83', fontSize: 17, fontWeight: '800' }}>
                      GivNpass Wallet
                    </Text>
                    <Text style={{ color: '#f0f1fc', fontSize: 13 }}>
                      {activeUser?.walletCredits ?? 0} credits · View perks
                    </Text>
                  </View>
                  <Reveal reduced={reduced} zoom delay={340}>
                    <Text
                      style={{
                        color: '#bcaaff',
                        fontSize: 58,
                        transform: [{ rotate: '14deg' }],
                        textShadowRadius: 17,
                        textShadowColor: '#9374ff',
                      }}
                    >
                      ★
                    </Text>
                  </Reveal>
                  <Text style={{ fontSize: 24, color: 'white' }}>›</Text>
                </LinearGradient>
              </Pressable>
            </Reveal>
            <Reveal
              reduced={reduced}
              delay={205}
              style={{ flexDirection: 'row', marginHorizontal: 16, gap: 8 }}
            >
              {shortcuts.map((item) => (
                <Pressable
                  key={item.route}
                  style={[styles.tile, { backgroundColor: glass }]}
                  onPress={() => navigation.navigate(item.route)}
                >
                  <SocialIcon name={item.icon} size={25} />
                  <Text style={{ color: t.text, fontSize: 13, fontWeight: '500' }}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </Reveal>
            <Reveal
              reduced={reduced}
              delay={300}
              style={[styles.stack, { backgroundColor: glass }]}
            >
              {/* Theme Switch */}
              <View style={[styles.optionRow, { borderBottomColor: t.border }]}>
                <View style={styles.optLeft}>
                  <SocialIcon name="moon" color={t.text} />
                  <View>
                    <Text style={[styles.optTitle, { color: t.text }]}>Appearance</Text>
                    <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
                      {t.isDark ? 'Dark' : 'Light'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={t.isDark}
                  onValueChange={toggleTheme}
                  trackColor={{ true: t.accent }}
                />
              </View>

              {/* Language Switcher */}
              <View style={[styles.optionRow, { borderBottomColor: t.border }]}>
                <View style={styles.optLeft}>
                  <SocialIcon name="globe" color={t.text} />
                  <Text style={[styles.optTitle, { color: t.text }]}>Language</Text>
                </View>
                <View style={styles.langRow}>
                  {(['en', 'te', 'hi'] as AppLanguage[]).map((lang) => (
                    <Pressable
                      key={lang}
                      onPress={() => setLanguage(lang)}
                      style={[
                        styles.langChip,
                        {
                          backgroundColor: language === lang ? t.accent : t.cardInner,
                          borderColor: t.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: language === lang ? '#FFFFFF' : t.text,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        {lang.toUpperCase()}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Account Settings */}
              <Pressable
                onPress={() => setOpenSection((s) => (s === 'account' ? null : 'account'))}
                style={[styles.optionPill, { borderBottomColor: t.border }]}
              >
                <View style={styles.optLeft}>
                  <SocialIcon name="lock" color={t.text} />
                  <Text style={[styles.optTitle, { color: t.text }]}>Account & Privacy</Text>
                </View>
                <Text style={{ color: t.textMuted, fontSize: 16 }}>›</Text>
              </Pressable>

              {openSection === 'account' ? (
                <GlassCard style={styles.subDrawer}>
                  <View style={styles.drawerRow}>
                    <Text style={{ color: t.text, fontWeight: '600' }}>
                      Private Neighborhood Profile
                    </Text>
                    <Switch
                      value={Boolean(activeUser?.privateAccount)}
                      onValueChange={async (val) => {
                        const res = await profileRepository.updateMe({ privateAccount: val });
                        updateUser(res.user);
                      }}
                      trackColor={{ true: t.accent }}
                    />
                  </View>
                  <View style={styles.drawerRow}>
                    <Text style={{ color: t.text, fontWeight: '600' }}>Visible on Live Radar</Text>
                    <Switch
                      value={Boolean(activeUser?.presenceOptIn)}
                      onValueChange={async (val) => {
                        const res = await profileRepository.updateMe({ presenceOptIn: val });
                        updateUser(res.user);
                      }}
                      trackColor={{ true: t.accent }}
                    />
                  </View>
                  <Button
                    label="Log out of all devices"
                    variant="soft"
                    onPress={async () => {
                      await authRepository.logoutAll();
                      await signOut();
                    }}
                  />
                </GlassCard>
              ) : null}

              {/* Creator Analytics & Bookmarks */}
              <Pressable
                onPress={() => setOpenSection((s) => (s === 'analytics' ? null : 'analytics'))}
                style={[styles.optionPill, { borderBottomColor: t.border }]}
              >
                <View style={styles.optLeft}>
                  <SocialIcon name="chart" color={t.text} />
                  <Text style={[styles.optTitle, { color: t.text }]}>
                    Creator Analytics & Bookmarks
                  </Text>
                </View>
                <Text style={{ color: t.accent, fontWeight: '700' }}>
                  {analytics?.signalsCount ?? 0}
                </Text>
              </Pressable>

              {openSection === 'analytics' && analytics ? (
                <GlassCard style={styles.subDrawer}>
                  <Text style={{ color: t.text, fontSize: 13 }}>
                    • Signals Published:{' '}
                    <Text style={{ fontWeight: '800' }}>{analytics.signalsCount}</Text>
                  </Text>
                  <Text style={{ color: t.text, fontSize: 13 }}>
                    • Total Likes: <Text style={{ fontWeight: '800' }}>{analytics.totalLikes}</Text>
                  </Text>
                  <Text style={{ color: t.text, fontSize: 13 }}>
                    • Neighbor Confirmations:{' '}
                    <Text style={{ fontWeight: '800' }}>{analytics.totalConfirmations}</Text>
                  </Text>
                  <Text style={{ color: t.text, fontSize: 13 }}>
                    • Estimated Local Reach:{' '}
                    <Text style={{ fontWeight: '800' }}>{analytics.estimatedReach}</Text>
                  </Text>
                  <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                    Saved Bookmarks: {meQuery.data?.bookmarkedSignals.length ?? 0}
                  </Text>
                </GlassCard>
              ) : null}

              {/* Personal Information */}
              <Pressable
                onPress={() => setOpenSection((s) => (s === 'personal' ? null : 'personal'))}
                style={[styles.optionPill, { borderBottomColor: t.border }]}
              >
                <View style={styles.optLeft}>
                  <SocialIcon name="user" color={t.text} />
                  <Text style={[styles.optTitle, { color: t.text }]}>Personal Information</Text>
                </View>
                <Text style={{ color: t.textMuted, fontSize: 16 }}>›</Text>
              </Pressable>

              {openSection === 'personal' ? (
                <GlassCard style={styles.subDrawer}>
                  <TextInput
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Display Name"
                    placeholderTextColor={t.textMuted}
                    style={[
                      styles.editInput,
                      { color: t.text, borderColor: t.border, backgroundColor: t.cardInner },
                    ]}
                  />
                  <TextInput
                    value={editBio}
                    onChangeText={setEditBio}
                    placeholder="Bio"
                    placeholderTextColor={t.textMuted}
                    style={[
                      styles.editInput,
                      { color: t.text, borderColor: t.border, backgroundColor: t.cardInner },
                    ]}
                  />
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {HYDERABAD_LOCALITIES.map((loc) => (
                      <Pressable
                        key={loc.id}
                        onPress={() => setEditZone(loc.name)}
                        style={[
                          styles.langChip,
                          {
                            backgroundColor: editZone === loc.name ? t.accent : t.cardInner,
                            borderColor: t.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: editZone === loc.name ? '#FFFFFF' : t.text,
                            fontSize: 11.5,
                          }}
                        >
                          {loc.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  <Button label="Save Personal Info" onPress={handleSavePersonal} />
                </GlassCard>
              ) : null}

              {/* Biometric Lock */}
              <View style={[styles.optionRow, { borderBottomColor: t.border }]}>
                <View style={styles.optLeft}>
                  <SocialIcon name="lock" color={t.text} />
                  <View>
                    <Text style={[styles.optTitle, { color: t.text }]}>Fingerprint / Face ID</Text>
                    <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
                      Protect wallet & app unlock
                    </Text>
                  </View>
                </View>
                <Switch
                  value={biometricEnabled}
                  onValueChange={setBiometricEnabled}
                  trackColor={{ true: t.accent }}
                />
              </View>

              {/* Safety */}
              <Pressable
                onPress={() => navigation.navigate('AdminConsole')}
                style={[styles.optionPill, { borderBottomColor: t.border }]}
              >
                <View style={styles.optLeft}>
                  <SocialIcon name="shield" color={t.text} />
                  <Text style={[styles.optTitle, { color: t.text }]}>Trust, Safety & Admin</Text>
                </View>
                <Text style={{ color: t.textMuted, fontSize: 16 }}>›</Text>
              </Pressable>
            </Reveal>
            <Reveal reduced={reduced} delay={405} style={{ paddingHorizontal: 16, gap: 14 }}>
              <Pressable
                onPress={signOut}
                style={{
                  padding: 14,
                  alignItems: 'center',
                  borderRadius: 26,
                  backgroundColor: t.isDark ? '#572433' : '#ffc7cf',
                }}
              >
                <Text
                  style={{
                    color: t.isDark ? '#ffb2ba' : '#ab203d',
                    fontSize: 16,
                    fontWeight: '600',
                  }}
                >
                  Log out
                </Text>
              </Pressable>
              <View style={styles.dpdpRow}>
                <Button
                  label="Export My Data"
                  variant="soft"
                  onPress={handleExportData}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Delete Account"
                  variant="danger"
                  onPress={handleDeleteAccount}
                  style={{ flex: 1 }}
                />
              </View>
            </Reveal>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingBottom: 48, width: '100%', maxWidth: 520, alignSelf: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 18,
    minHeight: 100,
    borderRadius: 23,
  },
  tile: {
    flex: 1,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#ffffff66',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 82,
    gap: 8,
  },
  heroTop: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  heroBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallion: {
    width: 126,
    height: 126,
    borderRadius: 63,
    marginTop: -12,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  identity: { alignItems: 'center', gap: 2, marginTop: 8 },
  name: { fontSize: 24, fontWeight: '800' },
  stack: {
    margin: 16,
    borderRadius: 23,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ffffff55',
  },
  optionRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  optionPill: {
    minHeight: 54,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },

  optTitle: { flexShrink: 1, fontSize: 15, fontWeight: '500' },
  langRow: { flexDirection: 'row', gap: 6 },
  langChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.full, borderWidth: 1 },
  subDrawer: { gap: 10, padding: 14 },
  drawerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  dpdpRow: { flexDirection: 'row', gap: 10 },
});
