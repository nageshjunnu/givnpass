import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export const biometricService = {
  async isAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      return hasHardware && enrolled;
    } catch {
      return false;
    }
  },

  async authenticate(promptMessage = 'Unlock GivNpass'): Promise<boolean> {
    if (Platform.OS === 'web') return true;
    try {
      const available = await this.isAvailable();
      if (!available) return true;
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        fallbackLabel: 'Use Device Passcode',
        cancelLabel: 'Cancel',
      });
      return result.success;
    } catch {
      return false;
    }
  },
};
