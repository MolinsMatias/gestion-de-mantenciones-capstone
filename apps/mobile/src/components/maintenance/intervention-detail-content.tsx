import { Image } from 'expo-image';
import { AlertTriangle, Camera, Clock, FileText, Package, Wrench, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { getMachineStatusConfig } from '@/components/machines/machine-card';
import { Skeleton } from '@/components/shared/skeleton';
import { useNetworkStatus } from '@/providers/network-provider';
import { fetchMaintenanceEvidences } from '@/services/evidences';
import type { HistoryRecord, MaintenanceEvidenceItem } from '@/types/maintenance';

const TYPE_LABELS = {
  preventiva: 'Preventiva',
  correctiva: 'Correctiva',
  inspeccion: 'Inspección',
};

function formatDateTime(value: string | null): string {
  if (!value) return 'Sin fecha';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Sin fecha';
  return parsed.toLocaleString('es-CL');
}

function formatDurationLabel(
  startedAt: string,
  finishedAt: string | null,
  sentAt: string | null,
): string | null {
  const endValue = finishedAt ?? sentAt;
  if (!startedAt || !endValue) return null;
  const start = new Date(startedAt).getTime();
  const end = new Date(endValue).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  const minutes = Math.max(1, Math.round((end - start) / (1000 * 60)));
  return `${minutes} min`;
}

export function InterventionDetailContent({
  record,
  localName,
}: {
  record: HistoryRecord;
  localName: string;
}) {
  const { isOnline } = useNetworkStatus();
  const [prevRecordId, setPrevRecordId] = useState(record.id);
  const [previewItem, setPreviewItem] = useState<MaintenanceEvidenceItem | null>(null);
  const [evidenceState, setEvidenceState] = useState<{
    recordId: string | null;
    items: MaintenanceEvidenceItem[];
  }>({ recordId: null, items: [] });

  if (record.id !== prevRecordId) {
    setPrevRecordId(record.id);
    setPreviewItem(null);
  }

  useEffect(() => {
    let cancelled = false;

    void fetchMaintenanceEvidences(record.id, {
      isOnline,
      pendingEvidences: record.evidencias_locales,
    })
      .then((items) => {
        if (!cancelled) {
          setEvidenceState({ recordId: record.id, items });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEvidenceState({ recordId: record.id, items: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [record.id, record.evidencias_locales, isOnline]);

  const isLoadingEvidences = evidenceState.recordId !== record.id;
  const evidences = evidenceState.recordId === record.id ? evidenceState.items : [];
  const statusInfo = getMachineStatusConfig(record.estado_equipo_final);
  const durationLabel = formatDurationLabel(
    record.iniciada_at,
    record.finalizada_at,
    record.enviada_at,
  );
  const hasPendingTasks = Boolean(record.pendientes?.trim());
  const metadataFields = [
    ['Local', localName || 'Sin local'],
    ['Código', record.codigo_interno || 'Sin código'],
    ['Inicio', formatDateTime(record.iniciada_at)],
    ['Finalización', formatDateTime(record.finalizada_at ?? record.enviada_at)],
  ];

  return (
    <View className="gap-3 pb-1">
      {/* Tarjeta resumen de equipo, tipo, estado y duración */}
      <View className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
        <Text className="text-base font-bold leading-snug text-slate-900">{record.titulo}</Text>
        <Text className="mt-0.5 text-xs font-medium text-slate-500">
          {[record.codigo_interno, record.categoria].filter(Boolean).join(' · ')}
        </Text>

        <View className="mt-2.5 flex-row flex-wrap items-center gap-2">
          <View className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1">
            <Text className="text-xs font-semibold text-blue-700">
              {TYPE_LABELS[record.tipo] ?? record.tipo}
            </Text>
          </View>

          <View className="flex-row items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1">
            <View className={`h-2 w-2 rounded-full ${statusInfo.dotClassName}`} />
            <Text className={`text-xs font-semibold ${statusInfo.textClassName}`}>
              {statusInfo.label}
            </Text>
          </View>

          {durationLabel ? (
            <View className="flex-row items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1">
              <Clock size={12} color="#475569" strokeWidth={2} />
              <Text className="text-xs font-medium text-slate-700">{durationLabel}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Grilla de metadatos */}
      <View className="flex-row flex-wrap rounded-xl border border-slate-200/80 bg-white px-3.5 py-1.5">
        {metadataFields.map(([label, value]) => (
          <View key={label} className="min-w-[140px] flex-1 basis-1/2 py-2 pr-3">
            <Text className="text-[11px] font-medium text-slate-500">{label}</Text>
            <Text selectable className="mt-0.5 text-xs font-semibold text-slate-800">
              {value}
            </Text>
          </View>
        ))}
      </View>

      {/* Trabajos realizados */}
      <View className="rounded-xl border border-slate-200/80 bg-white p-3.5">
        <View className="flex-row items-center gap-2">
          <Wrench size={15} color="#334155" strokeWidth={2} />
          <Text className="text-xs font-bold text-slate-800">Trabajos realizados</Text>
        </View>
        <Text selectable className="mt-2 text-sm leading-6 text-slate-700">
          {record.trabajos_realizados || 'Sin registro'}
        </Text>
      </View>

      {/* Repuestos */}
      <View className="rounded-xl border border-slate-200/80 bg-white p-3.5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <Package size={15} color="#334155" strokeWidth={2} />
            <Text className="text-xs font-bold text-slate-800">Repuestos</Text>
          </View>
          <View
            className={`rounded-md px-2 py-0.5 ${
              record.requiere_repuestos ? 'bg-amber-50' : 'bg-slate-100'
            }`}
          >
            <Text
              className={`text-[11px] font-semibold ${
                record.requiere_repuestos ? 'text-amber-800' : 'text-slate-600'
              }`}
            >
              {record.requiere_repuestos ? 'Sí requiere' : 'No requiere'}
            </Text>
          </View>
        </View>
        {record.requiere_repuestos || record.detalle_repuestos?.trim() ? (
          <Text selectable className="mt-2 text-sm leading-6 text-slate-700">
            {record.detalle_repuestos || 'Sin detalle registrado'}
          </Text>
        ) : null}
      </View>

      {/* Pendientes */}
      <View
        className={`rounded-xl border p-3.5 ${
          hasPendingTasks ? 'border-amber-200/90 bg-amber-50/70' : 'border-slate-200/80 bg-white'
        }`}
      >
        <View className="flex-row items-center gap-2">
          <AlertTriangle
            size={15}
            color={hasPendingTasks ? '#b45309' : '#334155'}
            strokeWidth={2}
          />
          <Text
            className={`text-xs font-bold ${hasPendingTasks ? 'text-amber-900' : 'text-slate-800'}`}
          >
            Pendientes
          </Text>
        </View>
        <Text
          selectable
          className={`mt-2 text-sm leading-6 ${
            hasPendingTasks ? 'text-amber-900' : 'text-slate-700'
          }`}
        >
          {record.pendientes || 'Sin pendientes registrados'}
        </Text>
      </View>

      {/* Observaciones */}
      <View className="rounded-xl border border-slate-200/80 bg-white p-3.5">
        <View className="flex-row items-center gap-2">
          <FileText size={15} color="#334155" strokeWidth={2} />
          <Text className="text-xs font-bold text-slate-800">Observaciones</Text>
        </View>
        <Text selectable className="mt-2 text-sm leading-6 text-slate-700">
          {record.observaciones || 'Sin observaciones'}
        </Text>
      </View>

      {/* Evidencias fotográficas */}
      <View className="rounded-xl border border-slate-200/80 bg-white p-3.5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <Camera size={15} color="#334155" strokeWidth={2} />
            <Text className="text-xs font-bold text-slate-800">Evidencias fotográficas</Text>
          </View>
          {!isLoadingEvidences && evidences.length > 0 ? (
            <View className="rounded-md bg-slate-100 px-2 py-0.5">
              <Text className="text-[11px] font-semibold text-slate-600">{evidences.length}</Text>
            </View>
          ) : null}
        </View>

        {isLoadingEvidences ? (
          <View className="mt-3">
            <Skeleton label="Cargando evidencias fotográficas">
              <View className="flex-row gap-2">
                <View className="aspect-square flex-1 rounded-xl bg-slate-200" />
                <View className="aspect-square flex-1 rounded-xl bg-slate-200" />
                <View className="aspect-square flex-1 rounded-xl bg-slate-200" />
              </View>
            </Skeleton>
          </View>
        ) : evidences.length === 0 ? (
          <Text className="mt-2 text-xs text-slate-500">Sin evidencias fotográficas</Text>
        ) : (
          <View className="mt-3 gap-3">
            <View className="flex-row gap-2">
              {evidences.map((item, index) => (
                <Pressable
                  key={item.id}
                  onPress={() => setPreviewItem((curr) => (curr?.id === item.id ? null : item))}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver evidencia fotográfica ${index + 1}`}
                  className={`aspect-square flex-1 overflow-hidden rounded-xl border bg-slate-100 ${
                    previewItem?.id === item.id ? 'border-brand-blue border-2' : 'border-slate-200'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  {item.url ? (
                    <Image
                      source={item.url}
                      accessibilityLabel={`Miniatura de evidencia ${index + 1}`}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                  ) : (
                    <View className="flex-1 items-center justify-center px-2">
                      <Camera size={18} color="#94a3b8" strokeWidth={1.8} />
                      <Text className="mt-1 text-center text-[10px] text-slate-500">
                        Sin conexión
                      </Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </View>

            {previewItem ? (
              <View className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <View className="mb-2 flex-row items-center justify-between gap-2">
                  <Text className="text-xs font-semibold text-slate-700">Vista previa</Text>
                  <Pressable
                    onPress={() => setPreviewItem(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar vista previa"
                    hitSlop={6}
                    className="min-h-[36px] flex-row items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 active:bg-slate-100"
                    style={{ cursor: 'pointer' }}
                  >
                    <X size={13} color="#475569" strokeWidth={2} />
                    <Text className="text-[11px] font-semibold text-slate-600">
                      Cerrar vista previa
                    </Text>
                  </Pressable>
                </View>

                {previewItem.url ? (
                  <View
                    className="w-full overflow-hidden rounded-xl bg-slate-200"
                    style={{ aspectRatio: 4 / 3 }}
                  >
                    <Image
                      source={previewItem.url}
                      accessibilityLabel={previewItem.descripcion || 'Evidencia fotográfica'}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="contain"
                    />
                  </View>
                ) : (
                  <Text className="text-xs text-slate-500">
                    Fotografía almacenada en el servidor. Conéctate a internet para visualizarla.
                  </Text>
                )}

                {previewItem.descripcion ? (
                  <Text className="mt-2 text-xs leading-5 text-slate-700">
                    {previewItem.descripcion}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}
