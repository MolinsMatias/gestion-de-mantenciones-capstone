import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useLayoutEffect } from 'react';
import { LogBox, Platform, StatusBar, useColorScheme } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { useSupabaseSessionRefresh } from '@/hooks/use-supabase-session-refresh';
import { PendingMaintenanceSync } from '@/components/maintenance/pending-maintenance-sync';
import { AuthProvider } from '@/providers/auth-provider';
import { LocalProvider } from '@/providers/local-provider';
import { NetworkProvider } from '@/providers/network-provider';
import { prepareWebQrScanner } from '@/services/web-qr-scanner';

LogBox.ignoreLogs(['[Reanimated] Reduced motion setting is enabled on this device']);

void SplashScreen.preventAutoHideAsync();

const HEADER_STATUS_BAR_COLOR = '#07172C';

const AppLightTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: HEADER_STATUS_BAR_COLOR,
  },
};

const AppDarkTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: HEADER_STATUS_BAR_COLOR,
  },
};

function syncWebStatusBarMeta(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;

  const ensureMeta = (selector: string, name: string, content: string) => {
    let meta = document.querySelector<HTMLMetaElement>(selector);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', name);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  };

  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', HEADER_STATUS_BAR_COLOR);
  });
  ensureMeta('meta[name="theme-color"]:not([media])', 'theme-color', HEADER_STATUS_BAR_COLOR);
  ensureMeta('meta[name="apple-mobile-web-app-capable"]', 'apple-mobile-web-app-capable', 'yes');
  ensureMeta(
    'meta[name="apple-mobile-web-app-status-bar-style"]',
    'apple-mobile-web-app-status-bar-style',
    'default',
  );
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return (el as HTMLElement).isContentEditable === true;
}

function WebKeyboardViewport() {
  useLayoutEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const viewport = window.visualViewport;
    const root = document.getElementById('root');
    if (!root) return;

    const isIOSWebKit =
      /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    let keyboardWasOpen = false;
    let blurTimer: ReturnType<typeof setTimeout> | null = null;

    const forceViewportReset = (shouldReflowIOS: boolean) => {
      window.scrollTo(0, 0);
      root.style.setProperty('--keyboard-viewport-top', '0px');
      if (!isIOSWebKit || !shouldReflowIOS) return;

      const scrollPositions: { el: HTMLElement; top: number; left: number }[] = [];
      root.querySelectorAll<HTMLElement>('*').forEach((el) => {
        if (el.scrollTop > 0 || el.scrollLeft > 0) {
          scrollPositions.push({ el, top: el.scrollTop, left: el.scrollLeft });
        }
      });

      root.style.display = 'none';
      void root.offsetHeight;
      root.style.display = '';

      scrollPositions.forEach(({ el, top, left }) => {
        el.scrollTop = top;
        el.scrollLeft = left;
      });
    };

    const update = () => {
      if (!viewport) return;
      root.style.setProperty('--keyboard-viewport-top', `${viewport.offsetTop}px`);
      root.style.setProperty('--keyboard-viewport-height', `${viewport.height}px`);
      if (viewport.height < window.innerHeight * 0.85) {
        keyboardWasOpen = true;
      } else if (keyboardWasOpen && viewport.height >= window.innerHeight * 0.85) {
        keyboardWasOpen = false;
        forceViewportReset(true);
      }
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (!isEditableElement(event.target instanceof Element ? event.target : null)) return;
      if (blurTimer !== null) clearTimeout(blurTimer);
      blurTimer = setTimeout(() => {
        blurTimer = null;
        if (isEditableElement(document.activeElement)) return;
        const shouldReflowIOS =
          keyboardWasOpen || window.scrollY !== 0 || (viewport?.offsetTop ?? 0) !== 0;
        keyboardWasOpen = false;
        forceViewportReset(shouldReflowIOS);
      }, 120);
    };

    update();
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      if (blurTimer !== null) clearTimeout(blurTimer);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      document.removeEventListener('focusout', handleFocusOut);
      root.style.removeProperty('--keyboard-viewport-top');
      root.style.removeProperty('--keyboard-viewport-height');
    };
  }, []);

  return null;
}

export default function RootLayout() {
  useSupabaseSessionRefresh();
  const colorScheme = useColorScheme();

  useEffect(() => {
    void SplashScreen.hideAsync();
    syncWebStatusBarMeta();
    if (Platform.OS === 'web') {
      void prepareWebQrScanner();
    }
    if (Platform.OS === 'web' && !__DEV__ && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/service-worker.js').catch((error) => {
        console.warn('Could not prepare the web app for offline startup:', error);
      });
    }
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? AppDarkTheme : AppLightTheme}>
      {Platform.OS === 'web' ? <WebKeyboardViewport /> : null}
      {Platform.OS === 'android' ? <NavigationBar style="dark" hidden={false} /> : null}
      <StatusBar
        backgroundColor={HEADER_STATUS_BAR_COLOR}
        barStyle="light-content"
        translucent={false}
      />
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <NetworkProvider>
          <AuthProvider>
            <PendingMaintenanceSync />
            <LocalProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: HEADER_STATUS_BAR_COLOR },
                }}
              >
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="(app)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="account-info"
                  options={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    contentStyle: { backgroundColor: '#f8fafc' },
                  }}
                />
                <Stack.Screen
                  name="help"
                  options={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    contentStyle: { backgroundColor: '#f8fafc' },
                  }}
                />
                <Stack.Screen
                  name="maintenance/[machineId]"
                  options={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    contentStyle: { backgroundColor: '#f8fafc' },
                  }}
                />
              </Stack>
            </LocalProvider>
          </AuthProvider>
        </NetworkProvider>
      </KeyboardProvider>
    </ThemeProvider>
  );
}
