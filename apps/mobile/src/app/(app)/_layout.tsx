import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';

import { AppTabs } from '@/components/app-tabs';
import { useAuth } from '@/providers/auth-provider';
import { useNetworkStatus } from '@/providers/network-provider';
import { syncAllActiveMachinesForOfflineCache } from '@/services/machines';

export default function AppLayout() {
  const { session, isLoading } = useAuth();
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    if (session && isOnline) {
      void syncAllActiveMachinesForOfflineCache();
    }
  }, [session, isOnline]);

  if (isLoading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      tabBar={(props) => <AppTabs {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'none',
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: '#f8fafc' },
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: Platform.OS === 'web' ? 0 : undefined,
          elevation: 0,
          borderTopWidth: 0,
          backgroundColor: 'transparent',
        },
      }}
    >
      {/* El orden define la posición en la barra; `escanear` ocupa el botón central. */}
      <Tabs.Screen name="index" />
      <Tabs.Screen name="machines" />
      <Tabs.Screen name="scan" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
