import { LinkingOptions, NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from './src/components/ToastHost';
import { queryClient } from './src/config/queryClient';
import { useNetworkStatus } from './src/hooks/useNetworkStatus';
import { RootNavigator } from './src/navigation/RootNavigator';
import type { MainStackParamList } from './src/navigation/types';
import { useTheme } from './src/theme';

const linking: LinkingOptions<MainStackParamList> = {
  prefixes: [Linking.createURL('/'), 'givnpass://'],
  config: {
    screens: {
      Home: 'home',
      Radar: 'radar',
      Explore: 'explore',
      Messages: 'messages',
      ChatThread: 'chat/:threadId',
      Profile: 'profile',
      Wallet: 'wallet',
      Notifications: 'notifications',
    },
  },
};

function AppShell() {
  const t = useTheme();
  useNetworkStatus();

  return (
    <>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <NavigationContainer linking={linking}>
        <RootNavigator />
      </NavigationContainer>
      <ToastHost />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AppShell />
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
