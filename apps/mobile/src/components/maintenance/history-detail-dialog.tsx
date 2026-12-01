import { CheckCircle2, ClipboardList, Clock, Gamepad2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMachineStatusConfig } from '@/components/machines/machine-card';
import { InterventionDetailContent } from '@/components/maintenance/intervention-detail-content';
import { MachineOverview } from '@/components/maintenance/machine-overview';
import { useNetworkStatus } from '@/providers/network-provider';
import { fetchMachineById } from '@/services/machines';
import type { Machine } from '@/types/machine';
import type { HistoryRecord } from '@/types/maintenance';

type DetailTab = 'intervention' | 'machine';

export function HistoryDetailDialog({
  record,
  localName,
  onClose,
}: {
  record: HistoryRecord | null;
  localName: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { isOnline } = useNetworkStatus();

  const recordId = record?.id ?? null;
  const machineId = record?.maquina_id ?? null;

  const [prevRecordId, setPrevRecordId] = useState<string | null>(recordId);
  const [activeTab, setActiveTab] = useState<DetailTab>('intervention');
  const [machineState, setMachineState] = useState<{
    machineId: string | null;
    machine: Machine | null;
  }>({ machineId: null, machine: null });

  if (recordId !== prevRecordId) {
    setPrevRecordId(recordId);
    setActiveTab('intervention');
  }

  useEffect(() => {
    if (!machineId) return;
    let cancelled = false;

    void fetchMachineById(machineId, isOnline)
      .then((fetched) => {
        if (!cancelled) {
          setMachineState({ machineId, machine: fetched });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMachineState({ machineId, machine: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [machineId, isOnline]);

  if (!record) return null;

  const isLoadingMachine = Boolean(machineId) && machineState.machineId !== machineId;
  const loadedMachine =
    machineId && machineState.machineId === machineId ? machineState.machine : null;
  const statusInfo = getMachineStatusConfig(record.estado_equipo_final);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View
        className="flex-1 items-center justify-center bg-black/50 px-5"
        style={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
      >
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar detalle de intervención"
          style={StyleSheet.absoluteFill}
        />

        <View
          accessibilityViewIsModal
          className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-lg"
          style={{ maxHeight: '95%' }}
        >
          {/* Cabecera del modal */}
          <View className="mb-3 flex-row items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <View className="min-w-0 flex-1">
              <Text accessibilityRole="header" className="text-lg font-bold text-slate-900">
                Detalle de intervención
              </Text>
              <View className="mt-1 flex-row items-center gap-1.5">
                {record.pendiente_envio ? (
                  <Clock size={14} color="#b45309" strokeWidth={2} />
                ) : (
                  <CheckCircle2 size={14} color="#047857" strokeWidth={2} />
                )}
                <Text
                  className={`text-xs font-medium ${
                    record.pendiente_envio ? 'text-amber-800' : 'text-emerald-700'
                  }`}
                >
                  {record.pendiente_envio
                    ? 'Pendiente de envío · Guardada en dispositivo'
                    : 'Enviada · Solo lectura'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar detalle de intervención"
              hitSlop={6}
              className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200"
              style={{ cursor: 'pointer' }}
            >
              <X size={18} color="#475569" strokeWidth={2} />
            </Pressable>
          </View>

          {/* Selector de pestañas: Intervención / Máquina */}
          <View
            accessibilityRole="tablist"
            className="mb-3.5 flex-row gap-1 rounded-xl bg-slate-100 p-1"
          >
            <Pressable
              onPress={() => setActiveTab('intervention')}
              accessibilityRole="tab"
              accessibilityLabel="Información de la intervención"
              accessibilityState={{ selected: activeTab === 'intervention' }}
              className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-lg px-3 ${
                activeTab === 'intervention' ? 'bg-white shadow-sm' : 'active:bg-slate-200/60'
              }`}
              style={{ cursor: 'pointer' }}
            >
              <ClipboardList
                size={16}
                color={activeTab === 'intervention' ? '#0f172a' : '#475569'}
                strokeWidth={2}
              />
              <Text
                className={`text-xs font-semibold ${
                  activeTab === 'intervention' ? 'text-slate-900' : 'text-slate-600'
                }`}
              >
                Intervención
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('machine')}
              accessibilityRole="tab"
              accessibilityLabel="Información de la máquina"
              accessibilityState={{ selected: activeTab === 'machine' }}
              className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-lg px-3 ${
                activeTab === 'machine' ? 'bg-white shadow-sm' : 'active:bg-slate-200/60'
              }`}
              style={{ cursor: 'pointer' }}
            >
              <Gamepad2
                size={16}
                color={activeTab === 'machine' ? '#0f172a' : '#475569'}
                strokeWidth={2}
              />
              <Text
                className={`text-xs font-semibold ${
                  activeTab === 'machine' ? 'text-slate-900' : 'text-slate-600'
                }`}
              >
                Máquina
              </Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">
            {activeTab === 'intervention' ? (
              <InterventionDetailContent record={record} localName={localName} />
            ) : isLoadingMachine ? (
              <MachineOverview isLoading />
            ) : loadedMachine ? (
              <MachineOverview machine={loadedMachine} />
            ) : (
              <View className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
                <Text className="text-base font-bold text-slate-900">{record.titulo}</Text>
                <View className="mt-2 flex-row items-center gap-2">
                  <View className={`h-2 w-2 rounded-full ${statusInfo.dotClassName}`} />
                  <Text className={`text-xs font-semibold ${statusInfo.textClassName}`}>
                    {statusInfo.label}
                  </Text>
                </View>
                <View className="mt-3 flex-row flex-wrap">
                  {[
                    ['Código del equipo', record.codigo_interno || 'Sin código'],
                    ['Categoría', record.categoria || 'Sin categoría'],
                    ['Local', localName || 'Local no disponible'],
                  ].map(([label, value]) => (
                    <View key={label} className="min-w-[140px] flex-1 basis-1/2 py-2 pr-3">
                      <Text className="text-xs text-slate-500">{label}</Text>
                      <Text className="mt-0.5 text-sm font-medium text-slate-800">{value}</Text>
                    </View>
                  ))}
                </View>
                <Text className="mt-2 text-xs text-slate-500">
                  Ficha completa de la máquina no disponible en este momento.
                </Text>
              </View>
            )}
          </ScrollView>

          <View className="mt-4 border-t border-slate-100 pt-3.5">
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              className="min-h-12 items-center justify-center rounded-xl bg-brand-blue active:bg-blue-700"
              style={{ cursor: 'pointer' }}
            >
              <Text className="text-sm font-semibold text-white">Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
