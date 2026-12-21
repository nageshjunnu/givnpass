import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './Button';
import { GlassCard } from './GlassCard';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const t = useTheme();
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={[styles.title, { color: t.text }]}>Could not load updates</Text>
      <Text style={[styles.msg, { color: t.textSecondary }]}>{message}</Text>
      {onRetry ? <Button label="Try again" onPress={onRetry} variant="soft" /> : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 10, paddingVertical: 24 },
  icon: { fontSize: 30 },
  title: { fontSize: 16, fontWeight: '800' },
  msg: { fontSize: 13, textAlign: 'center', maxWidth: 280 },
});
