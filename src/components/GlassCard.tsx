import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { radii, spacing, useTheme } from '../theme';

interface GlassCardProps {
  style?: StyleProp<ViewStyle>;
  strongBorder?: boolean;
  noPadding?: boolean;
}

export function GlassCard({ children, style, strongBorder, noPadding }: PropsWithChildren<GlassCardProps>) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: t.panelSolid,
          borderColor: strongBorder ? t.borderStrong : t.border,
          padding: noPadding ? 0 : spacing.lg,
          shadowColor: t.isDark ? '#000000' : '#0F172A',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },
});
