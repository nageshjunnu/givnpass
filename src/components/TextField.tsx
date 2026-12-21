import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { radii, useTheme } from '../theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  icon?: string;
  prefix?: string;
  atPrefix?: boolean;
  error?: string;
  successMessage?: string;
  hint?: string;
  checking?: boolean;
  valid?: boolean;
  isPassword?: boolean;
  rightSlot?: React.ReactNode;
}

export function TextField({
  label,
  icon,
  prefix,
  atPrefix,
  error,
  successMessage,
  hint,
  checking,
  valid,
  isPassword,
  rightSlot,
  ...rest
}: TextFieldProps) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(isPassword));

  const borderColor = error
    ? t.rose
    : focused
    ? t.accent
    : valid
    ? t.emerald
    : t.border;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: t.text }]}>{label}</Text>
        {rightSlot}
      </View>

      <View
        style={[
          styles.fieldBox,
          {
            backgroundColor: focused ? t.panelSolid : t.cardInner,
            borderColor,
          },
        ]}
      >
        {icon ? (
          <View style={[styles.chip, { backgroundColor: t.accent }]}>
            <Text style={styles.chipText}>{icon}</Text>
          </View>
        ) : null}

        {prefix ? (
          <Text style={[styles.prefix, { color: t.text, borderRightColor: t.border }]}>
            {prefix}
          </Text>
        ) : null}

        {atPrefix ? <Text style={[styles.at, { color: t.textSecondary }]}>@</Text> : null}

        <TextInput
          {...rest}
          secureTextEntry={hidden}
          placeholderTextColor={t.textMuted}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, { color: t.text }]}
        />

        {checking ? <ActivityIndicator size="small" color={t.accent} /> : null}

        {!checking && valid && !error ? (
          <View style={[styles.tick, { backgroundColor: t.emerald }]}>
            <Text style={styles.tickText}>✓</Text>
          </View>
        ) : null}

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={styles.eyeBtn}
          >
            <Text style={{ color: t.textSecondary, fontSize: 13, fontWeight: '700' }}>
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={[styles.msg, { color: t.rose }]}>{error}</Text>
      ) : successMessage ? (
        <Text style={[styles.msg, { color: t.emerald }]}>✓ {successMessage}</Text>
      ) : hint ? (
        <Text style={[styles.msg, { color: t.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  fieldBox: {
    minHeight: 54,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chip: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  prefix: {
    fontSize: 15,
    fontWeight: '700',
    paddingRight: 10,
    borderRightWidth: 1,
  },
  at: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: -4,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '500',
    paddingVertical: 10,
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  eyeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  msg: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
});
