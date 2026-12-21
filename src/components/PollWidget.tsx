import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { haptics } from '../services/haptics/hapticService';
import { radii, useTheme } from '../theme';
import type { PollData } from '../types/domain';

interface PollWidgetProps {
  poll: PollData;
  currentUserId?: string;
  onVote: (optionId: string) => void;
}

export function PollWidget({ poll, currentUserId, onVote }: PollWidgetProps) {
  const t = useTheme();
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes.length, 0);

  return (
    <View style={[styles.box, { backgroundColor: t.cardInner, borderColor: t.border }]}>
      <Text style={[styles.question, { color: t.text }]}>📊 {poll.question}</Text>
      <View style={styles.options}>
        {poll.options.map((opt) => {
          const pct = totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
          const voted = currentUserId ? opt.votes.includes(currentUserId) : false;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                haptics.selection();
                onVote(opt.id);
              }}
              style={[
                styles.option,
                {
                  borderColor: voted ? t.accent : t.border,
                  backgroundColor: t.panelSolid,
                },
              ]}
            >
              <View
                style={[
                  styles.fill,
                  {
                    width: `${pct}%`,
                    backgroundColor: voted ? t.indigoSoft : 'rgba(148, 163, 184, 0.14)',
                  },
                ]}
              />
              <View style={styles.row}>
                <Text style={[styles.optLabel, { color: t.text, fontWeight: voted ? '700' : '500' }]}>
                  {voted ? '✓ ' : ''}
                  {opt.label}
                </Text>
                <Text style={[styles.pct, { color: voted ? t.accent : t.textSecondary }]}>
                  {pct}%
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.total, { color: t.textMuted }]}>{totalVotes} neighbor votes</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  question: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  options: { gap: 7 },
  option: {
    borderRadius: radii.sm,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 38,
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optLabel: { fontSize: 13 },
  pct: { fontSize: 12, fontWeight: '700' },
  total: { fontSize: 11, fontWeight: '600' },
});
