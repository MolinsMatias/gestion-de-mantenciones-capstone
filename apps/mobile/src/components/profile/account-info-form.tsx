import { AlertCircle, CheckCircle2, CreditCard, Mail, Save, User } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import { updateOwnProfile } from '@/services/user';
import type { UserProfile } from '@/types/user';
import { formatRun } from '@/utils/run';

export interface AccountInfoFormProps {
  profile: UserProfile | null;
  email: string;
  isOnline: boolean;
  onSaved: () => Promise<void>;
}

const MAX_NAME_LENGTH = 80;

export function AccountInfoForm({ profile, email, isOnline, onSaved }: AccountInfoFormProps) {
  const profileSyncKey = `${profile?.nombre ?? ''}|${profile?.segundo_nombre ?? ''}|${profile?.apellido_paterno ?? ''}|${profile?.apellido_materno ?? ''}`;
  const [lastSyncedKey, setLastSyncedKey] = useState(profileSyncKey);

  const [firstName, setFirstName] = useState(profile?.nombre ?? '');
  const [middleName, setMiddleName] = useState(profile?.segundo_nombre ?? '');
  const [paternalSurname, setPaternalSurname] = useState(profile?.apellido_paterno ?? '');
  const [maternalSurname, setMaternalSurname] = useState(profile?.apellido_materno ?? '');

  if (profileSyncKey !== lastSyncedKey) {
    setLastSyncedKey(profileSyncKey);
    setFirstName(profile?.nombre ?? '');
    setMiddleName(profile?.segundo_nombre ?? '');
    setPaternalSurname(profile?.apellido_paterno ?? '');
    setMaternalSurname(profile?.apellido_materno ?? '');
  }

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [firstNameError, setFirstNameError] = useState<string | null>(null);
  const [paternalSurnameError, setPaternalSurnameError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const middleNameRef = useRef<TextInput>(null);
  const paternalSurnameRef = useRef<TextInput>(null);
  const maternalSurnameRef = useRef<TextInput>(null);

  const formattedRun = profile ? formatRun(`${profile.run}${profile.dv}`) : 'Sin RUN asociado';

  const hasChanges = Boolean(
    profile &&
    (firstName.trim() !== (profile.nombre ?? '').trim() ||
      middleName.trim() !== (profile.segundo_nombre ?? '').trim() ||
      paternalSurname.trim() !== (profile.apellido_paterno ?? '').trim() ||
      maternalSurname.trim() !== (profile.apellido_materno ?? '').trim()),
  );

  const isSubmitDisabled = !isOnline || isSaving || !hasChanges || !profile;

  const handleSubmit = async () => {
    if (isSubmitDisabled) return;

    const trimmedFirst = firstName.trim();
    const trimmedMiddle = middleName.trim();
    const trimmedPaternal = paternalSurname.trim();
    const trimmedMaternal = maternalSurname.trim();

    let hasError = false;
    if (!trimmedFirst) {
      setFirstNameError('Ingresa tu primer nombre');
      hasError = true;
    }
    if (!trimmedPaternal) {
      setPaternalSurnameError('Ingresa tu apellido paterno');
      hasError = true;
    }

    if (hasError) return;

    setFirstNameError(null);
    setPaternalSurnameError(null);
    setServerError(null);
    setSuccessMessage(null);

    try {
      setIsSaving(true);
      await updateOwnProfile({
        nombre: trimmedFirst,
        segundo_nombre: trimmedMiddle || null,
        apellido_paterno: trimmedPaternal,
        apellido_materno: trimmedMaternal || null,
      });
      await onSaved();
      setSuccessMessage('Datos actualizados correctamente.');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar tu información. Intenta nuevamente.';
      setServerError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <Text className="text-base font-bold text-slate-900">Datos personales</Text>
      <Text className="mt-0.5 text-xs text-slate-500">
        Actualiza tu nombre y apellidos tal como aparecen en tu perfil.
      </Text>

      {/* Bloque de solo lectura: Correo y RUN */}
      <View className="mt-4 gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
        <View className="flex-row items-center gap-3">
          <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            className="h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200/70"
          >
            <Mail size={16} color="#475569" strokeWidth={1.8} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Correo electrónico
            </Text>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="mt-0.5 text-sm font-medium text-slate-800"
            >
              {email}
            </Text>
          </View>
        </View>

        <View className="h-px bg-slate-200/70" />

        <View className="flex-row items-center gap-3">
          <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            className="h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200/70"
          >
            <CreditCard size={16} color="#475569" strokeWidth={1.8} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              RUN
            </Text>
            <Text className="mt-0.5 text-sm font-medium text-slate-800">{formattedRun}</Text>
          </View>
        </View>
      </View>

      {/* Primer nombre */}
      <Text className="mb-1 mt-4 text-xs font-bold text-slate-800">Primer nombre *</Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          firstNameError
            ? 'border-red-400 bg-red-50/50'
            : focusedField === 'firstName'
              ? 'border-brand-blue bg-blue-50'
              : 'border-slate-200 bg-slate-100'
        }`}
      >
        <User
          size={18}
          color={firstNameError ? '#dc2626' : focusedField === 'firstName' ? '#1769e6' : '#64748b'}
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-first-name"
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Ingresa tu primer nombre"
          placeholderTextColor="#94a3b8"
          value={firstName}
          onChangeText={(text) => {
            setFirstName(text);
            if (firstNameError) setFirstNameError(null);
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          maxLength={MAX_NAME_LENGTH}
          editable={!isSaving}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => middleNameRef.current?.focus()}
          onFocus={() => setFocusedField('firstName')}
          onBlur={() => {
            setFocusedField(null);
            if (!firstName.trim()) {
              setFirstNameError('Ingresa tu primer nombre');
            }
          }}
          accessibilityLabel="Primer nombre"
        />
      </View>
      {firstNameError ? (
        <View className="ml-1 mt-1 flex-row items-center gap-1">
          <AlertCircle size={13} color="#dc2626" />
          <Text className="text-xs font-medium text-red-600">{firstNameError}</Text>
        </View>
      ) : null}

      {/* Segundo nombre */}
      <Text className="mb-1 mt-3 text-xs font-bold text-slate-800">Segundo nombre (opcional)</Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          focusedField === 'middleName'
            ? 'border-brand-blue bg-blue-50'
            : 'border-slate-200 bg-slate-100'
        }`}
      >
        <User
          size={18}
          color={focusedField === 'middleName' ? '#1769e6' : '#64748b'}
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-middle-name"
          ref={middleNameRef}
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Ingresa tu segundo nombre"
          placeholderTextColor="#94a3b8"
          value={middleName}
          onChangeText={(text) => {
            setMiddleName(text);
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          maxLength={MAX_NAME_LENGTH}
          editable={!isSaving}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => paternalSurnameRef.current?.focus()}
          onFocus={() => setFocusedField('middleName')}
          onBlur={() => setFocusedField(null)}
          accessibilityLabel="Segundo nombre, opcional"
        />
      </View>

      {/* Apellido paterno */}
      <Text className="mb-1 mt-3 text-xs font-bold text-slate-800">Apellido paterno *</Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          paternalSurnameError
            ? 'border-red-400 bg-red-50/50'
            : focusedField === 'paternalSurname'
              ? 'border-brand-blue bg-blue-50'
              : 'border-slate-200 bg-slate-100'
        }`}
      >
        <User
          size={18}
          color={
            paternalSurnameError
              ? '#dc2626'
              : focusedField === 'paternalSurname'
                ? '#1769e6'
                : '#64748b'
          }
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-paternal-surname"
          ref={paternalSurnameRef}
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Ingresa tu apellido paterno"
          placeholderTextColor="#94a3b8"
          value={paternalSurname}
          onChangeText={(text) => {
            setPaternalSurname(text);
            if (paternalSurnameError) setPaternalSurnameError(null);
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          maxLength={MAX_NAME_LENGTH}
          editable={!isSaving}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => maternalSurnameRef.current?.focus()}
          onFocus={() => setFocusedField('paternalSurname')}
          onBlur={() => {
            setFocusedField(null);
            if (!paternalSurname.trim()) {
              setPaternalSurnameError('Ingresa tu apellido paterno');
            }
          }}
          accessibilityLabel="Apellido paterno"
        />
      </View>
      {paternalSurnameError ? (
        <View className="ml-1 mt-1 flex-row items-center gap-1">
          <AlertCircle size={13} color="#dc2626" />
          <Text className="text-xs font-medium text-red-600">{paternalSurnameError}</Text>
        </View>
      ) : null}

      {/* Apellido materno */}
      <Text className="mb-1 mt-3 text-xs font-bold text-slate-800">
        Apellido materno (opcional)
      </Text>
      <View
        className={`flex-row items-center rounded-2xl border px-3 py-2 ${
          focusedField === 'maternalSurname'
            ? 'border-brand-blue bg-blue-50'
            : 'border-slate-200 bg-slate-100'
        }`}
      >
        <User
          size={18}
          color={focusedField === 'maternalSurname' ? '#1769e6' : '#64748b'}
          strokeWidth={1.8}
        />
        <TextInput
          nativeID="account-maternal-surname"
          ref={maternalSurnameRef}
          className="ml-2 flex-1 text-base text-slate-900"
          placeholder="Ingresa tu apellido materno"
          placeholderTextColor="#94a3b8"
          value={maternalSurname}
          onChangeText={(text) => {
            setMaternalSurname(text);
            if (serverError) setServerError(null);
            if (successMessage) setSuccessMessage(null);
          }}
          maxLength={MAX_NAME_LENGTH}
          editable={!isSaving}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          underlineColorAndroid="transparent"
          onSubmitEditing={() => void handleSubmit()}
          onFocus={() => setFocusedField('maternalSurname')}
          onBlur={() => setFocusedField(null)}
          accessibilityLabel="Apellido materno, opcional"
        />
      </View>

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
        accessibilityLabel="Guardar cambios de datos personales"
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
            <Save size={18} color={isSubmitDisabled ? '#64748b' : '#ffffff'} strokeWidth={2} />
            <Text
              className={`text-base font-semibold ${
                isSubmitDisabled ? 'text-slate-500' : 'text-white'
              }`}
            >
              Guardar cambios
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}
