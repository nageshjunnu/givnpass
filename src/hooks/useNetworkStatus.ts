import NetInfo from '@react-native-community/netinfo';
import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';

export function useNetworkStatus(): boolean {
  const isOffline = useAppStore((s) => s.isOffline);
  const setOffline = useAppStore((s) => s.setOffline);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setOffline(offline);
    });
    return () => unsubscribe();
  }, [setOffline]);

  return isOffline;
}
