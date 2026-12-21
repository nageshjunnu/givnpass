import * as Location from 'expo-location';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ALL_LOCALITIES_OPTION, HYDERABAD_LOCALITIES } from '../../constants/localities';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { haversineKm } from '../../utils/geo';
import { radarRepository } from '../radar/radarRepository';

interface LocationModalProps {
  visible: boolean;
  onClose: () => void;
}

export function LocationModal({ visible, onClose }: LocationModalProps) {
  const t = useTheme();
  const selectedZone = useAppStore((s) => s.selectedZone);
  const setSelectedZone = useAppStore((s) => s.setSelectedZone);
  const showToast = useAppStore((s) => s.showToast);
  const [permStatus, setPermStatus] = useState(
    'Your location is requested only after you tap Allow access.',
  );

  const zones = [ALL_LOCALITIES_OPTION, ...HYDERABAD_LOCALITIES.map((l) => l.name)];

  const handleAllowLocation = async () => {
    setPermStatus('Checking device location permission…');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermStatus('Location permission declined. Feed continues using your selected locality.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let nearest = HYDERABAD_LOCALITIES[0];
      let minDist = Infinity;
      for (const loc of HYDERABAD_LOCALITIES) {
        const d = haversineKm(pos.coords.latitude, pos.coords.longitude, loc.lat, loc.lng);
        if (d < minDist) {
          minDist = d;
          nearest = loc;
        }
      }
      await radarRepository
        .updatePresence({ lat: pos.coords.latitude, lng: pos.coords.longitude, zone: nearest.name })
        .catch(() => {});
      setSelectedZone(nearest.name);
      setPermStatus(`Live location enabled · Near ${nearest.name}`);
      showToast(`Pinned to ${nearest.name}`, 'success');
    } catch {
      setPermStatus('Could not fetch GPS coordinates. Using selected locality.');
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: t.panelSolid, borderColor: t.borderStrong }]}>
          <View style={[styles.head, { borderBottomColor: t.border }]}>
            <View>
              <Text style={[styles.title, { color: t.text }]}>Select Hyderabad Zone</Text>
              <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                Focus live neighborhood signals around your pin
              </Text>
            </View>
            <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: t.pill }]}>
              <Text style={{ color: t.text, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.permCard}>
            <Text style={styles.permIcon}>📍</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.permTitle, { color: t.text }]}>Use your live location</Text>
              <Text style={{ color: t.textSecondary, fontSize: 12, lineHeight: 17 }}>
                Allow location access to rank nearby community updates and plot Radar distance.
              </Text>
              <Pressable
                onPress={handleAllowLocation}
                style={[styles.allowBtn, { backgroundColor: t.accent }]}
              >
                <Text style={styles.allowText}>Allow access</Text>
              </Pressable>
              <Text style={{ color: t.textMuted, fontSize: 11 }}>{permStatus}</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.list}>
            {zones.map((z) => {
              const active = selectedZone === z;
              return (
                <Pressable
                  key={z}
                  onPress={() => {
                    haptics.selection();
                    setSelectedZone(z);
                    showToast(`Pinned to ${z}`);
                    onClose();
                  }}
                  style={[
                    styles.zoneBtn,
                    {
                      backgroundColor: active ? t.indigoSoft : t.cardInner,
                      borderColor: active ? t.accent : t.border,
                    },
                  ]}
                >
                  <Text style={[styles.zoneText, { color: active ? t.accent : t.text }]}>
                    📍 {z} {z === ALL_LOCALITIES_OPTION ? '(All Corridors)' : ''}
                  </Text>
                  <Text style={{ color: active ? t.accent : t.textMuted, fontWeight: '800' }}>
                    {active ? '✓' : '›'}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    maxHeight: '82%',
    overflow: 'hidden',
  },
  head: {
    padding: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  permCard: {
    margin: 14,
    marginBottom: 4,
    padding: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    flexDirection: 'row',
    gap: 10,
  },
  permIcon: { fontSize: 20 },
  permTitle: { fontSize: 13, fontWeight: '800' },
  allowBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.full,
    marginTop: 4,
  },
  allowText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  list: { padding: 14, gap: 8 },
  zoneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  zoneText: { fontSize: 13.5, fontWeight: '700' },
});
