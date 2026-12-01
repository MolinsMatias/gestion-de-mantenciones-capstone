import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Gamepad2,
  RefreshCw,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMachineStatusConfig } from '@/components/machines/machine-card';
import { InterventionDetailContent } from '@/components/maintenance/intervention-detail-content';
import { MachineOverview } from '@/components/maintenance/machine-overview';
import { MaintenanceCard } from '@/components/maintenance/maintenance-card';
import { useAuth } from '@/providers/auth-provider';
import { useLocals } from '@/providers/local-provider';
import { useNetworkStatus } from '@/providers/network-provider';
import { fetchMachineMaintenanceHistory } from '@/services/maintenance-history';
import type { Machine } from '@/types/machine';
import type { HistoryRecord } from '@/types/maintenance';

type MachineDetailTab = 'info' | 'history';

const TYPE_LABELS = {
  preventiva: 'Preventiva',
  correctiva: 'Correctiva',
  inspeccion: 'Inspección',
};

export interface MachineDetailDialogProps {
  machine: Machine | null;
  onClose: () => void;
  onStartChecklist: (machine: Machine) => void;
}

export function MachineDetailDialog({
  machine,
  onClose,
  onStartChecklist,
}: MachineDetailDialogProps) {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { locals } = useLocals();
  const { isOnline } = useNetworkStatus();

  const machineId = machine?.id ?? null;
  const userId = session?.user?.id;

  const [prevMachineId, setPrevMachineId] = useState<string | null>(machineId);
  const [activeTab, setActiveTab] = useState<MachineDetailTab>('info');
  const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [historyState, setHistoryState] = useState<{
    machineId: string | null;
    reloadTick: number;
    items: HistoryRecord[];
    isFromCache: boolean;
    error: string | null;
  }>({
    machineId: null,
    reloadTick: 0,
    items: [],
    isFromCache: false,
    error: null,
  });

  if (machineId !== prevMachineId) {
    setPrevMachineId(machineId);
    setActiveTab('info');
    setSelectedRecord(null);
  }

  useEffect(() => {
    if (!machine) return;
    let cancelled = false;

    void fetchMachineMaintenanceHistory(machine, { userId, preferOffline: !isOnline })
      .then((result) => {
        if (!cancelled) {
          setHistoryState({
            machineId: machine.id,
            reloadTick,
            items: result.items,
            isFromCache: result.isFromCache,
            error: result.error ?? null,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHistoryState({
            machineId: machine.id,
            reloadTick,
            items: [],
            isFromCache: false,
            error: 'No se pudo cargar el historial del equipo.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [machine, userId, isOnline, reloadTick]);

  if (!machine) return null;

  const isLoadingHistory =
    historyState.machineId !== machine.id || historyState.reloadTick !== reloadTick;
  const historyItems = historyState.machineId === machine.id ? historyState.items : [];
  const historyError = historyState.machineId === machine.id ? historyState.error : null;
  const localName =
    locals.find((item) => item.id === machine.local_id)?.nombre ?? 'Local no disponible';

  const handleRequestClose = () => {
    if (selectedRecord) {
      setSelectedRecord(null);
      return;
    }
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleRequestClose}>
      <View
        className="flex-1 items-center justify-center bg-black/50 px-5"
        style={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
      >
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar detalle del equipo"
          style={StyleSheet.absoluteFill}
        />

        <View
          accessibilityViewIsModal
          className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-lg"
          style={{ maxHeight: '95%' }}
        >
          {selectedRecord ? (
            <>
              {/* Cabecera del detalle de intervención */}
              <View className="mb-3 flex-row items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <View className="min-w-0 flex-1 flex-row items-start gap-2.5">
                  <Pressable
                    onPress={() => setSelectedRecord(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Volver al historial de la máquina"
                    hitSlop={6}
                    className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200"
                    style={{ cursor: 'pointer' }}
                  >
                    <ArrowLeft size={18} color="#334155" strokeWidth={2} />
                  </Pressable>

                  <View className="min-w-0 flex-1">
                    <Text accessibilityRole="header" className="text-lg font-bold text-slate-900">
                      Detalle de intervención
                    </Text>
                    <View className="mt-1 flex-row items-center gap-1.5">
                      {selectedRecord.pendiente_envio ? (
                        <Clock size={14} color="#b45309" strokeWidth={2} />
                      ) : (
                        <CheckCircle2 size={14} color="#047857" strokeWidth={2} />
                      )}
                      <Text
                        className={`text-xs font-medium ${
                          selectedRecord.pendiente_envio ? 'text-amber-800' : 'text-emerald-700'
                        }`}
                      >
                        {selectedRecord.pendiente_envio
                          ? 'Pendiente de envío · Guardada en dispositivo'
                          : 'Enviada · Solo lectura'}
                      </Text>
                    </View>
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar detalle del equipo"
                  hitSlop={6}
                  className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200"
                  style={{ cursor: 'pointer' }}
                >
                  <X size={18} color="#475569" strokeWidth={2} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">
                <InterventionDetailContent record={selectedRecord} localName={localName} />
              </ScrollView>

              <View className="mt-4 flex-row gap-2.5 border-t border-slate-100 pt-3.5">
                <Pressable
                  onPress={() => setSelectedRecord(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Volver al historial"
                  className="min-h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 active:bg-slate-100"
                  style={{ cursor: 'pointer' }}
                >
                  <Text className="text-sm font-semibold text-slate-700">Volver</Text>
                </Pressable>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar"
                  className="min-h-12 flex-1 items-center justify-center rounded-xl bg-brand-blue px-4 active:bg-blue-700"
                  style={{ cursor: 'pointer' }}
                >
                  <Text className="text-sm font-semibold text-white">Cerrar</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              {/* Cabecera del detalle de equipo */}
              <View className="mb-3 flex-row items-center justify-between border-b border-slate-100 pb-3">
                <Text accessibilityRole="header" className="text-lg font-bold text-slate-900">
                  Detalle del equipo
                </Text>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar detalle del equipo"
                  hitSlop={6}
                  className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200"
                  style={{ cursor: 'pointer' }}
                >
                  <X size={18} color="#475569" strokeWidth={2} />
                </Pressable>
              </View>

              {/* Selector de pestañas: Información / Historial */}
              <View
                accessibilityRole="tablist"
                className="mb-3.5 flex-row gap-1 rounded-xl bg-slate-100 p-1"
              >
                <Pressable
                  onPress={() => setActiveTab('info')}
                  accessibilityRole="tab"
                  accessibilityLabel="Información de la máquina"
                  accessibilityState={{ selected: activeTab === 'info' }}
                  className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-lg px-3 ${
                    activeTab === 'info' ? 'bg-white shadow-sm' : 'active:bg-slate-200/60'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  <Gamepad2
                    size={16}
                    color={activeTab === 'info' ? '#0f172a' : '#475569'}
                    strokeWidth={2}
                  />
                  <Text
                    className={`text-xs font-semibold ${
                      activeTab === 'info' ? 'text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    Información
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('history')}
                  accessibilityRole="tab"
                  accessibilityLabel="Historial de mantenciones"
                  accessibilityState={{ selected: activeTab === 'history' }}
                  className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-lg px-3 ${
                    activeTab === 'history' ? 'bg-white shadow-sm' : 'active:bg-slate-200/60'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  <ClipboardList
                    size={16}
                    color={activeTab === 'history' ? '#0f172a' : '#475569'}
                    strokeWidth={2}
                  />
                  <Text
                    className={`text-xs font-semibold ${
                      activeTab === 'history' ? 'text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    Historial
                  </Text>
                  {!isLoadingHistory && historyItems.length > 0 ? (
                    <View className="rounded-full bg-blue-50 px-1.5 py-0.5">
                      <Text className="text-[11px] font-bold text-blue-700">
                        {historyItems.length}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">
                {activeTab === 'info' ? (
                  <MachineOverview machine={machine} />
                ) : isLoadingHistory ? (
                  <View>
                    <MaintenanceCard isLoading />
                    <MaintenanceCard isLoading />
                    <MaintenanceCard isLoading />
                  </View>
                ) : (
                  <View className="gap-2.5 pb-1">
                    {historyError && historyItems.length > 0 ? (
                      <View className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                        <Text
                          accessibilityRole="alert"
                          className="text-xs font-medium text-amber-900"
                        >
                          {`${historyError} Se muestran las mantenciones guardadas en caché.`}
                        </Text>
                      </View>
                    ) : null}

                    {historyItems.length === 0 ? (
                      <View className="items-center rounded-xl border border-slate-200/80 bg-slate-50 px-5 py-8">
                        <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200/70">
                          {historyError ? (
                            <AlertCircle size={20} color="#dc2626" strokeWidth={2} />
                          ) : (
                            <ClipboardList size={20} color="#64748b" strokeWidth={1.8} />
                          )}
                        </View>
                        <Text className="text-center text-sm font-semibold text-slate-800">
                          {historyError
                            ? 'No se pudo cargar el historial'
                            : 'Sin mantenciones registradas'}
                        </Text>
                        <Text className="mt-1 text-center text-xs leading-relaxed text-slate-500">
                          {historyError
                            ? historyError
                            : 'Esta máquina aún no tiene intervenciones registradas.'}
                        </Text>
                        {historyError ? (
                          <Pressable
                            onPress={() => setReloadTick((prev) => prev + 1)}
                            accessibilityRole="button"
                            accessibilityLabel="Reintentar carga de historial"
                            className="mt-4 min-h-[44px] flex-row items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2 active:bg-blue-700"
                            style={{ cursor: 'pointer' }}
                          >
                            <RefreshCw size={14} color="#ffffff" strokeWidth={2.2} />
                            <Text className="text-xs font-semibold text-white">Reintentar</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    ) : (
                      historyItems.map((record) => {
                        const statusInfo = getMachineStatusConfig(record.estado_equipo_final);
                        return (
                          <Pressable
                            key={record.id}
                            onPress={() => setSelectedRecord(record)}
                            accessibilityRole="button"
                            accessibilityLabel={`Intervención ${TYPE_LABELS[record.tipo] ?? record.tipo} del ${record.etiqueta_tiempo}, estado ${statusInfo.label}`}
                            accessibilityHint="Toca para ver el detalle de esta intervención"
                            className="min-h-[72px] flex-row items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 active:bg-slate-50"
                            style={{ cursor: 'pointer' }}
                          >
                            <View className="min-w-0 flex-1">
                              <View className="flex-row flex-wrap items-center justify-between gap-2">
                                <View className="flex-row items-center gap-2">
                                  <View className="rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5">
                                    <Text className="text-[11px] font-semibold text-blue-700">
                                      {TYPE_LABELS[record.tipo] ?? record.tipo}
                                    </Text>
                                  </View>

                                  <View className="flex-row items-center gap-1.5">
                                    <View
                                      className={`h-2 w-2 rounded-full ${statusInfo.dotClassName}`}
                                    />
                                    <Text
                                      className={`text-xs font-semibold ${statusInfo.textClassName}`}
                                    >
                                      {statusInfo.label}
                                    </Text>
                                  </View>
                                </View>

                                <Text className="text-xs font-medium text-slate-400">
                                  {record.etiqueta_tiempo}
                                </Text>
                              </View>

                              <Text
                                numberOfLines={2}
                                className="mt-2 text-xs leading-relaxed text-slate-600"
                              >
                                {record.trabajos_realizados || 'Sin detalle de trabajos'}
                              </Text>

                              {record.pendiente_envio ? (
                                <Text className="mt-1.5 text-[11px] font-semibold text-amber-800">
                                  Guardada en el dispositivo · Pendiente de envío
                                </Text>
                              ) : null}
                            </View>

                            <View
                              accessible={false}
                              importantForAccessibility="no-hide-descendants"
                              className="pl-1"
                            >
                              <ChevronRight size={18} color="#94a3b8" strokeWidth={2} />
                            </View>
                          </Pressable>
                        );
                      })
                    )}
                  </View>
                )}
              </ScrollView>

              <View className="mt-4 flex-row gap-2.5 border-t border-slate-100 pt-3.5">
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar"
                  className="min-h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 active:bg-slate-100"
                  style={{ cursor: 'pointer' }}
                >
                  <Text className="text-sm font-semibold text-slate-700">Cerrar</Text>
                </Pressable>

                <Pressable
                  onPress={() => onStartChecklist(machine)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ir a checklist de ${machine.nombre}`}
                  className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 active:bg-blue-700"
                  style={{ cursor: 'pointer' }}
                >
                  <ClipboardCheck size={17} color="#ffffff" strokeWidth={2} />
                  <Text className="text-sm font-semibold text-white">Ir a checklist</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
