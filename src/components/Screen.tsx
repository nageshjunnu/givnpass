import { LinearGradient } from 'expo-linear-gradient';
import React, { PropsWithChildren } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../localization/i18n';
import { useAppStore } from '../store/appStore';
import { spacing, useTheme } from '../theme';

interface ScreenProps {
  title?: string;
  scroll?: boolean;
  onboardingBg?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
}

export function Screen({
  title,
  scroll = true,
  onboardingBg = false,
  style,
  contentStyle,
  edges = ['top', 'left', 'right'],
  children,
}: PropsWithChildren<ScreenProps>) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const isOffline = useAppStore((s) => s.isOffline);

  const inner = (
    <>
      {isOffline && (
        <View style={[styles.offlineBanner, { backgroundColor: t.amber }]}>
          <Text style={styles.offlineText}>{tr('offlineBanner')}</Text>
        </View>
      )}
      {title ? (
        <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>
          {title}
        </Text>
      ) : null}
      {children}
    </>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: t.bg }, style]}>
      {onboardingBg ? (
        <LinearGradient
          colors={t.isDark ? ['#070B14', '#0F172A'] : ['#F2F1FC', '#EBF0FB']}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={[
            styles.orb,
            styles.orbTopLeft,
            { backgroundColor: t.isDark ? 'rgba(99,102,241,0.16)' : 'rgba(99,102,241,0.09)' },
          ]}
        />
        <View
          style={[
            styles.orb,
            styles.orbRight,
            { backgroundColor: t.isDark ? 'rgba(6,182,212,0.14)' : 'rgba(6,182,212,0.08)' },
          ]}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, contentStyle]}
          >
            {inner}
          </ScrollView>
        ) : (
          <View style={[styles.flex, contentStyle]}>{inner}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 110,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  offlineBanner: {
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  orb: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 9999,
  },
  orbTopLeft: {
    top: -100,
    left: -80,
  },
  orbRight: {
    top: '28%',
    right: -110,
  },
});
