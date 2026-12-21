import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/appStore';

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const toasts = useAppStore((s) => s.toasts);
  const dismiss = useAppStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 62 }]}>
      {toasts.map((toast) => (
        <Pressable
          key={toast.id}
          onPress={() => dismiss(toast.id)}
          style={[
            styles.toast,
            toast.variant === 'error'
              ? styles.errorToast
              : toast.variant === 'success'
              ? styles.successToast
              : styles.defaultToast,
          ]}
        >
          <Text style={styles.text}>{toast.message}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
    gap: 8,
  },
  toast: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  defaultToast: {
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    borderColor: 'rgba(129, 140, 248, 0.45)',
  },
  successToast: {
    backgroundColor: 'rgba(5, 150, 105, 0.96)',
    borderColor: 'rgba(110, 231, 183, 0.6)',
  },
  errorToast: {
    backgroundColor: 'rgba(159, 18, 57, 0.97)',
    borderColor: 'rgba(253, 164, 175, 0.7)',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
