import type { DraftEvidence, MaintenanceType, FinalMachineStatus } from '@/types/checklist';

export interface MaintenanceEvidenceItem {
  id: string;
  url: string | null;
  archivo_path: string | null;
  descripcion: string | null;
  created_at: string | null;
  local_only?: boolean;
}

export interface MaintenanceItem {
  id: string;
  titulo: string;
  categoria: string;
  ubicacion: string;
  etiqueta_tiempo: string;
  estado_equipo_final?: FinalMachineStatus;
  tipo_icono: 'wrench' | 'zap' | 'settings' | 'completed';
  pendiente_envio?: boolean;
}

export interface HistoryRecord extends MaintenanceItem {
  maquina_id?: string;
  codigo_interno: string;
  tipo: MaintenanceType;
  iniciada_at: string;
  finalizada_at: string | null;
  enviada_at: string | null;
  trabajos_realizados: string;
  estado_equipo_final: FinalMachineStatus;
  requiere_repuestos: boolean;
  detalle_repuestos: string | null;
  pendientes: string | null;
  observaciones: string | null;
  evidencias_locales?: DraftEvidence[];
}
export interface HistoryQuery {
  userId: string;
  localId: string;
  categoryId: string;
  type: MaintenanceType | 'all';
  search: string;
  completedFrom?: string;
  completedBefore?: string;
}
export interface HistoryPage {
  items: HistoryRecord[];
  totalCount: number;
  hasMore: boolean;
}
