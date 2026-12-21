import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { HYDERABAD_LOCALITIES, RADIUS_OPTIONS_KM } from '../../constants/localities';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import { haversineKm } from '../../utils/geo';
import { OnboardingHeader } from './OnboardingHeader';
import { HeroTile } from '../../components/HeroTile';

export function OnboardingAreaScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'OnboardingArea'>) {
  const t = useTheme();
  const showToast = useAppStore((s) => s.showToast);
  const onboarding = useAuthStore((s) => s.onboarding);
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);

  const [areas, setAreas] = useState<string[]>(onboarding.areas);
  const [radiusKm, setRadiusKm] = useState<number>(onboarding.radiusKm || 3);
  const [locating, setLocating] = useState(false);

  const toggleArea = (name: string) => {
    haptics.selection();
    if (areas.includes(name)) {
      setAreas((prev) => prev.filter((a) => a !== name));
    } else if (areas.length >= 3) {
      showToast('You can pick up to 3 areas', 'error');
    } else {
      setAreas((prev) => [...prev, name]);
    }
  };

  const detectLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast('Location permission declined — pick an area above', 'error');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let best = HYDERABAD_LOCALITIES[0];
      let bestDist = Infinity;
      for (const loc of HYDERABAD_LOCALITIES) {
        const d = haversineKm(pos.coords.latitude, pos.coords.longitude, loc.lat, loc.lng);
        if (d < bestDist) {
          bestDist = d;
          best = loc;
        }
      }
      if (bestDist < 30) {
        setAreas((prev) => {
          const without = prev.filter((a) => a !== best.name);
          return [best.name, ...without].slice(0, 3);
        });
        showToast(`You are near ${best.name}`, 'success');
      } else {
        showToast('Outside Hyderabad launch zones — pick a locality above');
      }
    } catch {
      showToast('Could not detect location — choose manually', 'error');
    } finally {
      setLocating(false);
    }
  };

  const handleNext = () => {
    updateOnboarding({ step: 6, areas, radiusKm });
    navigation.navigate('OnboardingInterests', { password: route.params.password });
  };

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader step={5} onBack={() => navigation.goBack()} />
      <HeroTile icon="📍" hue="sky" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Where’s your neighborhood?</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Pick up to 3 areas. Your feed will focus on what’s happening there.
        </Text>
      </View>

      <View style={styles.grid}>
        {HYDERABAD_LOCALITIES.map((loc) => {
          const selected = areas.includes(loc.name);
          return (
            <Pressable
              key={loc.id}
              onPress={() => toggleArea(loc.name)}
              style={[
                styles.areaPill,
                {
                  backgroundColor: selected ? t.panelSolid : t.pill,
                  borderColor: selected ? t.accent : t.border,
                },
              ]}
            >
              <Text style={[styles.areaName, { color: t.text }]}>📍 {loc.name}</Text>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: selected ? t.accent : 'transparent',
                    borderColor: selected ? t.accent : t.border,
                  },
                ]}
              >
                {selected ? <Text style={styles.tick}>✓</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Button
        label={locating ? 'Finding your area…' : '🎯 Use my current location'}
        variant="soft"
        loading={locating}
        onPress={detectLocation}
      />

      <View style={styles.radiusSection}>
        <View style={styles.radiusHeader}>
          <Text style={[styles.radiusTitle, { color: t.text }]}>Signal radius</Text>
          <Text style={[styles.radiusSub, { color: t.textMuted }]}>around your first area</Text>
        </View>
        <View style={[styles.segWrap, { backgroundColor: t.cardInner, borderColor: t.border }]}>
          {RADIUS_OPTIONS_KM.map((km) => {
            const active = radiusKm === km;
            return (
              <Pressable
                key={km}
                onPress={() => {
                  haptics.selection();
                  setRadiusKm(km);
                }}
                style={[
                  styles.segBtn,
                  active && { backgroundColor: t.panelSolid, shadowOpacity: 0.1 },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? t.text : t.textSecondary, fontWeight: active ? '800' : '600' },
                  ]}
                >
                  {km} km
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Button label="Continue" disabled={areas.length === 0} onPress={handleNext} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  head: { alignItems: 'center', gap: 4 },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 13.5, textAlign: 'center', lineHeight: 19 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  areaPill: {
    width: '48.2%',
    minHeight: 54,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  areaName: { fontSize: 13.5, fontWeight: '700', flex: 1 },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  radiusSection: { gap: 8 },
  radiusHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  radiusTitle: { fontSize: 13.5, fontWeight: '700' },
  radiusSub: { fontSize: 12 },
  segWrap: {
    flexDirection: 'row',
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  segText: { fontSize: 13 },
});
