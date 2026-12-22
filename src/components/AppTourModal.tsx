import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import brandLogo from '../assets/givnpass-logo.webp';
import { fastStorage } from '../services/storage/mmkv';
import { radii, useTheme } from '../theme';
import { Button } from './Button';

const TOUR_KEY = 'givnpass.has_seen_tour';

const TOUR_STEPS = [
  {
    emoji: '🏠',
    title: 'Neighborhood Feed',
    description:
      'Browse local updates, polls, and stories from neighbors in your selected Hyderabad zone.',
  },
  {
    emoji: '📡',
    title: 'Live Radar',
    description:
      'Tap the spinning Radar icon anytime to discover nearby offers, alerts, and community signals.',
  },
  {
    emoji: '✨',
    title: 'Create Signals',
    description:
      'Share photos, videos, polls, or local tips with your neighborhood using the + button.',
  },
  {
    emoji: '💬',
    title: 'Real-Time Chat & Alerts',
    description:
      'Message neighbors directly, long-press to manage messages, and get instant bell notifications.',
  },
];

export function AppTourModal() {
  const t = useTheme();
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const seen = fastStorage.getString(TOUR_KEY);
    if (!seen) {
      setVisible(true);
    }
  }, []);

  const finish = () => {
    fastStorage.setString(TOUR_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;
  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: t.bg, borderColor: t.borderStrong }]}>
          <View style={styles.topRow}>
            <Image
              source={brandLogo}
              style={styles.logo}
              resizeMode="cover"
            />
            <Pressable onPress={finish} hitSlop={10}>
              <Text style={{ color: t.textMuted, fontSize: 14, fontWeight: '600' }}>Skip</Text>
            </Pressable>
          </View>

          <View style={[styles.emojiBox, { backgroundColor: t.pill }]}>
            <Text style={{ fontSize: 36 }}>{current.emoji}</Text>
          </View>

          <Text style={[styles.title, { color: t.text }]}>{current.title}</Text>
          <Text style={[styles.desc, { color: t.textSecondary }]}>{current.description}</Text>

          <View style={styles.dots}>
            {TOUR_STEPS.map((item, idx) => (
              <View
                key={item.title}
                style={[
                  styles.dot,
                  {
                    backgroundColor: idx === step ? t.accent : t.borderStrong,
                    width: idx === step ? 20 : 8,
                  },
                ]}
              />
            ))}
          </View>

          <Button
            label={isLast ? 'Get Started' : 'Next'}
            onPress={() => {
              if (isLast) finish();
              else setStep((s) => s + 1);
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(7, 11, 20, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 24,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  emojiBox: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 4,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 4,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
});
