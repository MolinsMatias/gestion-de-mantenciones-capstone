import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { AlertCircle, Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from 'react-native';

import type { DraftEvidence } from '@/types/checklist';
import {
  generateEvidenceId,
  MAX_EVIDENCES_PER_MAINTENANCE,
  normalizePickedImageAsset,
} from '@/utils/image-evidence';

export interface MaintenanceEvidencePickerProps {
  evidences: DraftEvidence[];
  onAdd: (items: DraftEvidence[]) => void;
  onRemove: (id: string) => void;
  onUpdateDescription: (id: string, description: string) => void;
  disabled?: boolean;
}

export function MaintenanceEvidencePicker({
  evidences,
  onAdd,
  onRemove,
  onUpdateDescription,
  disabled = false,
}: MaintenanceEvidencePickerProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const remainingSlots = Math.max(0, MAX_EVIDENCES_PER_MAINTENANCE - evidences.length);
  const canAddMore = remainingSlots > 0 && !disabled && !isProcessing;

  const processPickedAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    const selected = assets.slice(0, remainingSlots);
    if (selected.length === 0) return;

    const prepared: DraftEvidence[] = [];
    for (const asset of selected) {
      const normalized = await normalizePickedImageAsset({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        base64: asset.base64,
        mimeType: asset.mimeType,
      });
      prepared.push({
        id: generateEvidenceId(),
        data_uri: normalized.dataUri,
        mime_type: normalized.mimeType,
        descripcion: '',
      });
    }

    if (prepared.length > 0) {
      onAdd(prepared);
    }
  };

  const handleTakePhoto = async () => {
    if (!canAddMore) return;
    setErrorMessage(null);

    try {
      setIsProcessing(true);

      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setErrorMessage(
            'Permiso de cámara denegado. Habilítalo en los ajustes del dispositivo para tomar fotos.',
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        base64: false,
      });

      if (!result.canceled && result.assets?.length) {
        await processPickedAssets(result.assets);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo capturar la fotografía. Intenta nuevamente.';
      setErrorMessage(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePickFromLibrary = async () => {
    if (!canAddMore) return;
    setErrorMessage(null);

    try {
      setIsProcessing(true);

      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setErrorMessage(
            'Permiso de galería denegado. Habilítalo en los ajustes del dispositivo para seleccionar fotos.',
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        base64: false,
        allowsMultipleSelection: remainingSlots > 1,
        selectionLimit: remainingSlots,
      });

      if (!result.canceled && result.assets?.length) {
        await processPickedAssets(result.assets);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudieron adjuntar las imágenes. Intenta nuevamente.';
      setErrorMessage(message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View className="mt-5 border-t border-slate-100 pt-5">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-sm font-semibold text-slate-800">
          Evidencias fotográficas (opcional)
        </Text>
        <View className="rounded-md bg-slate-100 px-2 py-0.5">
          <Text className="text-xs font-bold text-slate-700">
            {evidences.length} / {MAX_EVIDENCES_PER_MAINTENANCE}
          </Text>
        </View>
      </View>

      <Text className="mt-1 text-xs leading-5 text-slate-500">
        Adjunta hasta 3 fotografías de respaldo. Si trabajas sin conexión, se guardarán en el
        dispositivo y se subirán al sincronizar.
      </Text>

      {remainingSlots > 0 ? (
        <View className="mt-3 flex-row gap-2.5">
          <Pressable
            onPress={() => void handleTakePhoto()}
            disabled={!canAddMore}
            accessibilityRole="button"
            accessibilityLabel="Tomar foto de evidencia"
            accessibilityState={{ disabled: !canAddMore, busy: isProcessing }}
            className={`min-h-[46px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border px-3 py-2.5 ${
              canAddMore
                ? 'border-blue-200 bg-blue-50 active:bg-blue-100'
                : 'border-slate-200 bg-slate-100 opacity-60'
            }`}
            style={{ cursor: canAddMore ? 'pointer' : 'auto' }}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color="#1d4ed8" />
            ) : (
              <Camera size={17} color="#1d4ed8" strokeWidth={2} />
            )}
            <Text className="text-xs font-semibold text-blue-700">Tomar foto</Text>
          </Pressable>

          <Pressable
            onPress={() => void handlePickFromLibrary()}
            disabled={!canAddMore}
            accessibilityRole="button"
            accessibilityLabel="Elegir fotos de evidencia desde galería"
            accessibilityState={{ disabled: !canAddMore, busy: isProcessing }}
            className={`min-h-[46px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border px-3 py-2.5 ${
              canAddMore
                ? 'border-slate-200 bg-slate-50 active:bg-slate-100'
                : 'border-slate-200 bg-slate-100 opacity-60'
            }`}
            style={{ cursor: canAddMore ? 'pointer' : 'auto' }}
          >
            <ImagePlus size={17} color="#334155" strokeWidth={2} />
            <Text className="text-xs font-semibold text-slate-700">Galería</Text>
          </Pressable>
        </View>
      ) : null}

      {errorMessage ? (
        <View
          accessibilityLiveRegion="polite"
          className="mt-3 flex-row items-center gap-2 rounded-xl bg-red-50 p-3"
        >
          <AlertCircle size={16} color="#dc2626" />
          <Text className="flex-1 text-xs font-medium text-red-700">{errorMessage}</Text>
        </View>
      ) : null}

      {evidences.length > 0 ? (
        <View className="mt-3.5 gap-3">
          {evidences.map((item, index) => (
            <View
              key={item.id}
              className="flex-row items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3"
            >
              <View className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-200">
                <Image
                  source={item.data_uri}
                  accessibilityLabel={`Evidencia fotográfica ${index + 1}`}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                />
              </View>

              <View className="min-w-0 flex-1">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-xs font-bold text-slate-700">Evidencia {index + 1}</Text>
                  <Pressable
                    onPress={() => onRemove(item.id)}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar evidencia ${index + 1}`}
                    hitSlop={6}
                    className="min-h-11 min-w-11 items-center justify-center rounded-lg bg-white border border-slate-200 active:bg-red-50"
                    style={{ cursor: disabled ? 'auto' : 'pointer' }}
                  >
                    <Trash2 size={16} color="#dc2626" strokeWidth={2} />
                  </Pressable>
                </View>

                <TextInput
                  value={item.descripcion}
                  onChangeText={(text) => onUpdateDescription(item.id, text)}
                  editable={!disabled}
                  maxLength={140}
                  placeholder="Descripción breve (opcional)"
                  placeholderTextColor="#94a3b8"
                  accessibilityLabel={`Descripción de la evidencia ${index + 1}`}
                  className="mt-1.5 min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
