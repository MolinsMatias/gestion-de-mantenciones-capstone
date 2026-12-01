import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import { changePasswordWithVerification } from '@/services/auth';

export interface ChangePasswordFormProps {
  email: string | null;
  isOnline: boolean;
}

export function ChangePasswordForm({ email, isOnline }: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [currentPasswordError, setCurrentPasswordError] = useState<string | null>(null);
  const [newPasswordError, setNewPasswordError] = useState<string | null>(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const newPasswordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const isSubmitDisabled = !isOnline || isSaving || !email;

  const handleSubmit = async () => {
    if (isSubmitDisabled || !email) return;

    let hasError = false;
    if (!currentPassword) {
      setCurrentPasswordError('Ingresa tu contraseña actual');
      hasError = true;
    }

    if (!newPassword) {
      setNewPasswordError('Ingresa tu nueva contraseña');
      hasError = true;
    } else if (newPassword.length < 6) {
      setNewPasswordError('La contraseña debe tener al menos 6 caracteres');
      hasError = true;
    } else if (currentPassword && newPassword === currentPassword) {
      setNewPasswordError('La nueva contraseña debe ser distinta a la actual');
      hasError = true;
    }

    if (!confirmPassword) {
      setConfirmPasswordError('Confirma tu nueva contraseña');
      hasError = true;
    } else if (confirmPassword !== newPassword) {
      setConfirmPasswordError('Las contraseñas no coinciden');
      hasError = true;
    }

    if (hasError) return;

    setCurrentPasswordError(null);
    setNewPasswordError(null);
    setConfirmPasswordError(null);
    setServerError(null);
    setSuccessMessage(null);

    try {
      setIsSaving(true);
      await changePasswordWithVerification(email, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setSuccessMessage('Contraseña actualizada correctamente.');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar la contraseña. Intenta nuevamente.';
      setServerError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <Text className="text-base font-bold text-slate-900">Cambiar contraseña</Text>
      <Text className="mt-0.5 text-xs text-slate-500">
        Ingresa tu contraseña actual y define una nueva de al menos 6 caracteres.
      </Text>

      {/* Contraseña actual */}
      <Text className="mb-1 mt-4 text-xs font-bold text-slate-800">Contraseña actual</Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          currentPasswordError
            ? 'border-red-400 bg-red-50/50'
            : focusedField === 'current'
              ? 'border-brand-blue bg-blue-50'
              : 'border-slate-200 bg-slate-100'
        }`}
      >
        <Lock
          size={18}
          color={
            currentPasswordError ? '#dc2626' : focusedField === 'current' ? '#1769e6' : '#64748b'
          }
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-current-password"
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Ingresa tu contraseña actual"
          placeholderTextColor="#94a3b8"
          value={currentPassword}
          onChangeText={(text) => {
            setCurrentPassword(text);
            if (currentPasswordError) setCurrentPasswordError(null);
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          secureTextEntry={!showCurrentPassword}
          autoComplete="current-password"
          textContentType="password"
          editable={!isSaving}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => newPasswordRef.current?.focus()}
          onFocus={() => setFocusedField('current')}
          onBlur={() => setFocusedField(null)}
          accessibilityLabel="Contraseña actual"
        />
        <Pressable
          onPress={() => setShowCurrentPassword((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={
            showCurrentPassword ? 'Ocultar contraseña actual' : 'Ver contraseña actual'
          }
          hitSlop={8}
          className="p-2"
        >
          {showCurrentPassword ? (
            <EyeOff size={18} color="#475569" strokeWidth={1.8} />
          ) : (
            <Eye size={18} color="#475569" strokeWidth={1.8} />
          )}
        </Pressable>
      </View>
      {currentPasswordError ? (
        <View className="ml-1 mt-1 flex-row items-center gap-1">
          <AlertCircle size={13} color="#dc2626" />
          <Text className="text-xs font-medium text-red-600">{currentPasswordError}</Text>
        </View>
      ) : null}

      {/* Nueva contraseña */}
      <Text className="mb-1 mt-3 text-xs font-bold text-slate-800">Nueva contraseña</Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          newPasswordError
            ? 'border-red-400 bg-red-50/50'
            : focusedField === 'new'
              ? 'border-brand-blue bg-blue-50'
              : 'border-slate-200 bg-slate-100'
        }`}
      >
        <Lock
          size={18}
          color={newPasswordError ? '#dc2626' : focusedField === 'new' ? '#1769e6' : '#64748b'}
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-new-password"
          ref={newPasswordRef}
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Ingresa tu nueva contraseña"
          placeholderTextColor="#94a3b8"
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            if (newPasswordError) setNewPasswordError(null);
            if (confirmPasswordError && confirmPassword && text === confirmPassword) {
              setConfirmPasswordError(null);
            }
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          secureTextEntry={!showNewPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!isSaving}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => confirmPasswordRef.current?.focus()}
          onFocus={() => setFocusedField('new')}
          onBlur={() => {
            setFocusedField(null);
            if (newPassword && newPassword.length < 6) {
              setNewPasswordError('La contraseña debe tener al menos 6 caracteres');
            } else if (newPassword && currentPassword && newPassword === currentPassword) {
              setNewPasswordError('La nueva contraseña debe ser distinta a la actual');
            }
          }}
          accessibilityLabel="Nueva contraseña"
        />
        <Pressable
          onPress={() => setShowNewPassword((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={showNewPassword ? 'Ocultar nueva contraseña' : 'Ver nueva contraseña'}
          hitSlop={8}
          className="p-2"
        >
          {showNewPassword ? (
            <EyeOff size={18} color="#475569" strokeWidth={1.8} />
          ) : (
            <Eye size={18} color="#475569" strokeWidth={1.8} />
          )}
        </Pressable>
      </View>
      {newPasswordError ? (
        <View className="ml-1 mt-1 flex-row items-center gap-1">
          <AlertCircle size={13} color="#dc2626" />
          <Text className="text-xs font-medium text-red-600">{newPasswordError}</Text>
        </View>
      ) : null}

      {/* Confirmar nueva contraseña */}
      <Text className="mb-1 mt-3 text-xs font-bold text-slate-800">Confirmar nueva contraseña</Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          confirmPasswordError
            ? 'border-red-400 bg-red-50/50'
            : focusedField === 'confirm'
              ? 'border-brand-blue bg-blue-50'
              : 'border-slate-200 bg-slate-100'
        }`}
      >
        <Lock
          size={18}
          color={
            confirmPasswordError ? '#dc2626' : focusedField === 'confirm' ? '#1769e6' : '#64748b'
          }
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-confirm-password"
          ref={confirmPasswordRef}
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Repite tu nueva contraseña"
          placeholderTextColor="#94a3b8"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            if (confirmPasswordError) setConfirmPasswordError(null);
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          secureTextEntry={!showConfirmPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!isSaving}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => void handleSubmit()}
          onFocus={() => setFocusedField('confirm')}
          onBlur={() => {
            setFocusedField(null);
            if (confirmPassword && confirmPassword !== newPassword) {
              setConfirmPasswordError('Las contraseñas no coinciden');
            }
          }}
          accessibilityLabel="Confirmar nueva contraseña"
        />
        <Pressable
          onPress={() => setShowConfirmPassword((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={
            showConfirmPassword
              ? 'Ocultar confirmación de contraseña'
              : 'Ver confirmación de contraseña'
          }
          hitSlop={8}
          className="p-2"
        >
          {showConfirmPassword ? (
            <EyeOff size={18} color="#475569" strokeWidth={1.8} />
          ) : (
            <Eye size={18} color="#475569" strokeWidth={1.8} />
          )}
        </Pressable>
      </View>
      {confirmPasswordError ? (
        <View className="ml-1 mt-1 flex-row items-center gap-1">
          <AlertCircle size={13} color="#dc2626" />
          <Text className="text-xs font-medium text-red-600">{confirmPasswordError}</Text>
        </View>
      ) : null}

      {serverError ? (
        <View
          accessibilityLiveRegion="polite"
          className="mt-3 flex-row items-center gap-2 rounded-xl bg-red-50 p-3"
        >
          <AlertCircle size={16} color="#dc2626" />
          <Text className="flex-1 text-xs font-medium text-red-600">{serverError}</Text>
        </View>
      ) : null}

      {successMessage ? (
        <View
          accessibilityLiveRegion="polite"
          className="mt-3 flex-row items-center gap-2 rounded-xl bg-emerald-50 p-3"
        >
          <CheckCircle2 size={16} color="#059669" />
          <Text className="flex-1 text-xs font-medium text-emerald-700">{successMessage}</Text>
        </View>
      ) : null}

      <Pressable
        onPress={() => void handleSubmit()}
        disabled={isSubmitDisabled}
        accessibilityRole="button"
        accessibilityLabel="Actualizar contraseña"
        accessibilityState={{ busy: isSaving, disabled: isSubmitDisabled }}
        className={`mt-5 min-h-[48px] w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 ${
          isSubmitDisabled ? 'bg-slate-200' : 'bg-brand-blue active:bg-blue-700'
        }`}
        style={
          isSubmitDisabled
            ? undefined
            : {
                cursor: 'pointer',
                shadowColor: '#1769e6',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.25,
                shadowRadius: 10,
                elevation: 3,
              }
        }
      >
        {isSaving ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <>
            <KeyRound size={18} color={isSubmitDisabled ? '#64748b' : '#ffffff'} strokeWidth={2} />
            <Text
              className={`text-base font-semibold ${
                isSubmitDisabled ? 'text-slate-500' : 'text-white'
              }`}
            >
              Actualizar contraseña
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}
