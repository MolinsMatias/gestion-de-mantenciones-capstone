import { Redirect, useRouter } from 'expo-router';
import { ArrowLeft, WifiOff } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountInfoForm } from '@/components/profile/account-info-form';
import { ChangePasswordForm } from '@/components/profile/change-password-form';
import { AppHeader } from '@/components/shared/app-header';
import { KeyboardScrollView } from '@/components/shared/keyboard-scroll-view';
import { useAuth } from '@/providers/auth-provider';
import { useNetworkStatus } from '@/providers/network-provider';

export default function AccountInfoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, profile, isLoading, refreshProfile } = useAuth();
  const { isOnline } = useNetworkStatus();

  if (isLoading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  const email = session.user?.email ?? 'Sin correo asociado';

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
        title="Información de la cuenta"
        subtitle="Edita tus datos personales y contraseña"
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

      <KeyboardScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 24),
          paddingHorizontal: 20,
        }}
      >
        <View className="w-full max-w-md self-center">
          {!isOnline ? (
            <View className="mb-4 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <WifiOff size={18} color="#b45309" strokeWidth={1.8} />
              <Text className="flex-1 text-xs font-medium leading-relaxed text-amber-800">
                Estás sin conexión. Necesitas acceso a internet para guardar cambios en tu perfil o
                actualizar tu contraseña.
              </Text>
            </View>
          ) : null}

          <AccountInfoForm
            profile={profile}
            email={email}
            isOnline={isOnline}
            onSaved={refreshProfile}
          />

          <ChangePasswordForm email={session.user?.email ?? null} isOnline={isOnline} />
        </View>
      </KeyboardScrollView>
    </View>
  );
}
