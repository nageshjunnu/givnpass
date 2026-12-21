import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { feedRepository } from '../feed/feedRepository';

const REASONS = [
  'Misleading or false alert',
  'Spam or promotion',
  'Harassment or hate speech',
  'Unsafe or explicit media',
];

interface ReportModalProps {
  visible: boolean;
  signalId: string | null;
  onClose: () => void;
}

export function ReportModal({ visible, signalId, onClose }: ReportModalProps) {
  const t = useTheme();
  const showToast = useAppStore((s) => s.showToast);
  const [selected, setSelected] = useState(REASONS[0]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!signalId) return;
    setSubmitting(true);
    try {
      await feedRepository.reportSignal(signalId, selected);
      haptics.success();
      showToast('Report submitted to Hyderabad Trust & Safety', 'success');
      onClose();
    } catch {
      showToast('Could not submit report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: t.panelSolid, borderColor: t.borderStrong }]}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: t.text }]}>Report Signal</Text>
            <Pressable onPress={onClose}>
              <Text style={{ color: t.textSecondary, fontWeight: '800' }}>✕</Text>
            </Pressable>
          </View>

          {REASONS.map((reason) => {
            const active = selected === reason;
            return (
              <Pressable
                key={reason}
                onPress={() => setSelected(reason)}
                style={[
                  styles.option,
                  {
                    backgroundColor: active ? t.indigoSoft : t.cardInner,
                    borderColor: active ? t.accent : t.border,
                  },
                ]}
              >
                <Text style={{ color: t.text, fontWeight: active ? '700' : '500', fontSize: 13.5 }}>
                  {active ? '● ' : '○ '}
                  {reason}
                </Text>
              </Pressable>
            );
          })}

          <Button label="Submit Report" loading={submitting} onPress={handleSubmit} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.65)', justifyContent: 'center', padding: 16 },
  card: { borderRadius: radii.xl, borderWidth: 1, padding: 16, gap: 10 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 16, fontWeight: '800' },
  option: { padding: 12, borderRadius: radii.md, borderWidth: 1 },
});
