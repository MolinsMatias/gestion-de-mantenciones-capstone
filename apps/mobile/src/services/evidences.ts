import AsyncStorage from '@react-native-async-storage/async-storage';

import { EVIDENCE_STORAGE_BUCKET } from '@/constants/config';
import { getSupabase } from '@/services/supabase';
import type { DraftEvidence } from '@/types/checklist';
import type { MaintenanceEvidenceItem } from '@/types/maintenance';
import { base64DataUriToBytes, MAX_EVIDENCES_PER_MAINTENANCE } from '@/utils/image-evidence';

const EVIDENCES_CACHE_PREFIX = '@bowling_services/evidences_cache';
const SIGNED_URL_EXPIRY_SECONDS = 3600;
const SIGNED_URL_CACHE_TTL_MS = 45 * 60 * 1000;

interface SignedUrlCacheEntry {
  url: string;
  expiresAt: number;
}

const signedUrlMemoryCache = new Map<string, SignedUrlCacheEntry>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function resolveEvidenceSignedUrls(paths: (string | null)[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const now = Date.now();
  const pathsToSign = new Set<string>();

  for (const rawPath of paths) {
    const cleanPath = rawPath?.trim();
    if (!cleanPath) continue;

    if (cleanPath.startsWith('http://') || cleanPath.startsWith('https://')) {
      result.set(cleanPath, cleanPath);
      continue;
    }

    const cached = signedUrlMemoryCache.get(cleanPath);
    if (cached && cached.expiresAt > now) {
      result.set(cleanPath, cached.url);
    } else {
      pathsToSign.add(cleanPath);
    }
  }

  if (pathsToSign.size === 0) {
    return result;
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.storage
      .from(EVIDENCE_STORAGE_BUCKET)
      .createSignedUrls(Array.from(pathsToSign), SIGNED_URL_EXPIRY_SECONDS);

    if (!error && Array.isArray(data)) {
      const expiresAt = Date.now() + SIGNED_URL_CACHE_TTL_MS;
      for (const item of data) {
        if (item.path && item.signedUrl && !item.error) {
          signedUrlMemoryCache.set(item.path, {
            url: item.signedUrl,
            expiresAt,
          });
          result.set(item.path, item.signedUrl);
        }
      }
    }
  } catch (err) {
    console.warn('Could not create signed URLs for evidences:', err);
  }

  return result;
}

export async function uploadMaintenanceEvidences(
  maintenanceId: string,
  technicianId: string,
  evidences: DraftEvidence[],
): Promise<void> {
  const limited = evidences.slice(0, MAX_EVIDENCES_PER_MAINTENANCE);
  if (limited.length === 0) return;

  const supabase = getSupabase();
  const { data: existingRows, error: existingError } = await supabase
    .from('evidencia')
    .select('id')
    .eq('mantencion_id', maintenanceId);

  if (existingError) {
    throw new Error(`Error al verificar evidencias existentes: ${existingError.message}`);
  }

  const existingIds = new Set(
    (existingRows ?? [])
      .map((row) => (isRecord(row) && typeof row.id === 'string' ? row.id.toLowerCase() : null))
      .filter((id): id is string => id !== null),
  );

  const rowsToInsert: {
    id: string;
    mantencion_id: string;
    respuesta_item_id: null;
    archivo_path: string;
    descripcion: string | null;
  }[] = [];

  for (const evidence of limited) {
    if (existingIds.has(evidence.id.toLowerCase())) {
      continue;
    }

    const { bytes, mimeType, extension } = base64DataUriToBytes(evidence.data_uri);
    const storagePath = `${technicianId}/${maintenanceId}/${evidence.id}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(EVIDENCE_STORAGE_BUCKET)
      .upload(storagePath, bytes, {
        contentType: mimeType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Error al subir evidencia: ${uploadError.message}`);
    }

    rowsToInsert.push({
      id: evidence.id,
      mantencion_id: maintenanceId,
      respuesta_item_id: null,
      archivo_path: storagePath,
      descripcion: evidence.descripcion.trim() || null,
    });
  }

  if (rowsToInsert.length > 0) {
    const { error: insertError } = await supabase.from('evidencia').insert(rowsToInsert);
    if (insertError) {
      throw new Error(`Error al registrar evidencias: ${insertError.message}`);
    }
  }
}

async function readCachedEvidences(maintenanceId: string): Promise<MaintenanceEvidenceItem[]> {
  try {
    const raw = await AsyncStorage.getItem(
      `${EVIDENCES_CACHE_PREFIX}:${maintenanceId.toLowerCase()}`,
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MaintenanceEvidenceItem[]) : [];
  } catch {
    return [];
  }
}

export async function fetchMaintenanceEvidences(
  maintenanceId: string,
  options?: { isOnline?: boolean; pendingEvidences?: DraftEvidence[] },
): Promise<MaintenanceEvidenceItem[]> {
  if (options?.pendingEvidences?.length) {
    return options.pendingEvidences.slice(0, MAX_EVIDENCES_PER_MAINTENANCE).map((item) => ({
      id: item.id,
      url: item.data_uri,
      archivo_path: null,
      descripcion: item.descripcion.trim() || null,
      created_at: null,
      local_only: true,
    }));
  }

  if (options?.isOnline === false) {
    return readCachedEvidences(maintenanceId);
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('evidencia')
      .select('id, archivo_path, descripcion, created_at')
      .eq('mantencion_id', maintenanceId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(MAX_EVIDENCES_PER_MAINTENANCE);

    if (error) {
      throw new Error(error.message);
    }

    const rawRows = Array.isArray(data) ? data.filter(isRecord) : [];
    const paths = rawRows.map((row) =>
      typeof row.archivo_path === 'string' ? row.archivo_path : null,
    );
    const signedUrls = await resolveEvidenceSignedUrls(paths);

    const items: MaintenanceEvidenceItem[] = [];
    for (const row of rawRows) {
      if (typeof row.id !== 'string') continue;
      const archivoPath = typeof row.archivo_path === 'string' ? row.archivo_path : null;
      items.push({
        id: row.id,
        archivo_path: archivoPath,
        url: archivoPath ? (signedUrls.get(archivoPath) ?? null) : null,
        descripcion: typeof row.descripcion === 'string' ? row.descripcion : null,
        created_at: typeof row.created_at === 'string' ? row.created_at : null,
      });
    }

    try {
      const cacheItems: MaintenanceEvidenceItem[] = items.map((item) => ({
        ...item,
        url: null,
      }));
      await AsyncStorage.setItem(
        `${EVIDENCES_CACHE_PREFIX}:${maintenanceId.toLowerCase()}`,
        JSON.stringify(cacheItems),
      );
    } catch {
      // Ignore storage errors silently
    }

    return items;
  } catch {
    return readCachedEvidences(maintenanceId);
  }
}
