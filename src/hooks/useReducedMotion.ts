import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useAppStore } from '../store/appStore';

export function useReducedMotion(): boolean {
  const override = useAppStore((s) => s.reducedMotionOverride);
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setSystemReduced)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => sub.remove();
  }, []);

  return override || systemReduced;
}
