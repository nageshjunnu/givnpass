import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { haptics } from '../services/haptics/hapticService';
import { radii, useTheme } from '../theme';

export type ButtonVariant = 'primary' | 'soft' | 'ghost' | 'success' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const t = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (isDisabled) return;
    haptics.light();
    onPress();
  };

  if (variant === 'primary' || variant === 'success') {
    const colors: [string, string, ...string[]] =
      variant === 'success'
        ? ['#3BDB78', '#1DB45A']
        : isDisabled
        ? ['#C6C7F8', '#B1B3F2']
        : ['#6A6CF6', '#4F46E5'];

    return (
      <AnimatedPressable
        onPress={handlePress}
        onPressIn={() => {
          if (!isDisabled) scale.value = withSpring(0.97);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={[animatedStyle, styles.shadow, style]}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, styles.pill]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <View style={styles.row}>
              {variant === 'success' && <Text style={styles.checkBadge}>✓</Text>}
              <Text style={styles.primaryText}>{label}</Text>
            </View>
          )}
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  const bg =
    variant === 'soft'
      ? t.pill
      : variant === 'danger'
      ? 'rgba(225, 29, 72, 0.14)'
      : 'transparent';
  const textColor =
    variant === 'danger' ? t.rose : variant === 'ghost' ? t.accent : t.text;

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={() => {
        if (!isDisabled) scale.value = withSpring(0.97);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      style={[
        animatedStyle,
        styles.base,
        styles.pill,
        {
          backgroundColor: bg,
          borderWidth: variant === 'soft' ? 1 : 0,
          borderColor: t.border,
          opacity: isDisabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.secondaryText, { color: textColor }]}>{label}</Text>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    borderRadius: radii.full,
  },
  shadow: {
    borderRadius: radii.full,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkBadge: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
