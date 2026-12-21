import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { TextField } from '../../components/TextField';
import type { AuthStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import { OnboardingHeader } from './OnboardingHeader';

export function OnboardingProfileScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'OnboardingProfile'>) {
  const t = useTheme();
  const onboarding = useAuthStore((s) => s.onboarding);
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);

  const [photo, setPhoto] = useState(onboarding.photo);
  const [bio, setBio] = useState(onboarding.bio);

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhoto(res.assets[0].uri);
    }
  };

  const goNext = () => {
    updateOnboarding({ step: 5, photo, bio: bio.trim() });
    navigation.navigate('OnboardingArea', { password: route.params.password });
  };

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader
        step={4}
        onBack={() => navigation.goBack()}
        onSkip={goNext}
      />

      <View style={styles.avatarWrap}>
        <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Choose profile photo">
          <Avatar uri={photo} name={onboarding.name || 'Neighbor'} size={102} />
          <View style={[styles.camBadge, { backgroundColor: t.accent, borderColor: t.bg }]}>
            <Text style={styles.camText}>📷</Text>
          </View>
        </Pressable>
        <Text style={[styles.name, { color: t.text }]}>{onboarding.name || 'Neighbor'}</Text>
        <Text style={[styles.handle, { color: t.textSecondary }]}>@{onboarding.username || 'you'}</Text>
      </View>

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Make it yours</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Add a photo and a short bio so neighbors recognize you.
        </Text>
      </View>

      <TextField
        label="Bio (optional)"
        icon="✍️"
        value={bio}
        onChangeText={setBio}
        placeholder="e.g. Coffee-lover from Madhapur. Always up for a local meetup."
        multiline
        maxLength={120}
        hint={`${bio.length}/120`}
      />

      <Button label="Continue" onPress={goNext} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  avatarWrap: { alignItems: 'center', gap: 4, marginTop: 6 },
  camBadge: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  camText: { fontSize: 15 },
  name: { fontSize: 17, fontWeight: '800', marginTop: 8 },
  handle: { fontSize: 13, fontWeight: '600' },
  head: { alignItems: 'center', gap: 4 },
  title: { fontSize: 23, fontWeight: '800' },
  sub: { fontSize: 13.5, textAlign: 'center' },
});
