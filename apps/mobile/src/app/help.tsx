import { Redirect, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HelpGuideContent } from '@/components/profile/help-guide-content';
import { AppHeader } from '@/components/shared/app-header';
import { useAuth } from '@/providers/auth-provider';

export default function HelpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, isLoading } = useAuth();

  if (isLoading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/profile');
    }
  };

  return (
    <View className="flex-1 bg-[#f8fafc]">
      <AppHeader
        title="Ayuda"
        subtitle="Guía rápida de uso y flujo de trabajo"
        showConnectivity={false}
        leadingElement={
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Volver al perfil"
            className="min-h-12 min-w-12 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
            style={{ cursor: 'pointer' }}
          >
            <ArrowLeft size={20} color="#ffffff" />
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 24),
          paddingHorizontal: 20,
        }}
      >
        <View className="w-full max-w-md self-center">
          <HelpGuideContent />
        </View>
      </ScrollView>
    </View>
  );
}
