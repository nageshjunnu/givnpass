import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './Button';
import { GlassCard } from './GlassCard';

interface EmptyStateProps {
  icon?: string;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = '📡',
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const t = useTheme();
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.title, { color: t.text }]}>{title}</Text>
      <Text style={[styles.sub, { color: t.textSecondary }]}>{subtitle}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={styles.btn} />
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  icon: { fontSize: 32 },
  title: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 13, textAlign: 'center', lineHeight: 19, maxWidth: 280 },
  btn: { marginTop: 8, minWidth: 160 },
});
