import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import { encodeImageDataToWebpDataUri } from '@/utils/web-webp-encoder';

export const MAX_EVIDENCES_PER_MAINTENANCE = 3;

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const MAX_EVIDENCE_DIMENSION = 1280;
const WEBP_QUALITY = 0.72;

export function generateEvidenceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function normalizeMimeType(mimeType?: string | null): string {
  const lower = mimeType?.trim().toLowerCase();
  if (lower === 'image/png') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  return 'image/jpeg';
}

function extensionFromMimeType(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[\r\n\s]/g, '');
  let padding = 0;
  if (clean.endsWith('==')) padding = 2;
  else if (clean.endsWith('=')) padding = 1;

  const byteLength = Math.max(0, (clean.length * 3) / 4 - padding);
  const bytes = new Uint8Array(byteLength);

  let byteIndex = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = BASE64_ALPHABET.indexOf(clean[i] ?? '');
    const c2 = BASE64_ALPHABET.indexOf(clean[i + 1] ?? '');
    const c3 = clean[i + 2] === '=' ? 0 : BASE64_ALPHABET.indexOf(clean[i + 2] ?? '');
    const c4 = clean[i + 3] === '=' ? 0 : BASE64_ALPHABET.indexOf(clean[i + 3] ?? '');

    if (c1 < 0 || c2 < 0 || c3 < 0 || c4 < 0) {
      throw new Error('La imagen seleccionada tiene un formato inválido.');
    }

    const triplet = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (byteIndex < byteLength) bytes[byteIndex++] = (triplet >> 16) & 0xff;
    if (byteIndex < byteLength) bytes[byteIndex++] = (triplet >> 8) & 0xff;
    if (byteIndex < byteLength) bytes[byteIndex++] = triplet & 0xff;
  }

  return bytes;
}

export function base64DataUriToBytes(dataUri: string): {
  bytes: Uint8Array;
  mimeType: string;
  extension: string;
} {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  const mimeType = normalizeMimeType(match ? match[1] : null);
  const rawBase64 = match ? match[2] : dataUri;

  return {
    bytes: decodeBase64ToBytes(rawBase64),
    mimeType,
    extension: extensionFromMimeType(mimeType),
  };
}

async function compressWebImageToDataUri(
  uri: string,
): Promise<{ dataUri: string; mimeType: string }> {
  return await new Promise((resolve, reject) => {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      reject(new Error('Canvas no disponible en este entorno.'));
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      void (async () => {
        try {
          const scale = Math.min(1, MAX_EVIDENCE_DIMENSION / Math.max(img.width, img.height, 1));
          const targetWidth = Math.max(1, Math.round(img.width * scale));
          const targetHeight = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('No se pudo procesar la imagen.'));
            return;
          }
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const webpDataUri = canvas.toDataURL('image/webp', WEBP_QUALITY);
          if (webpDataUri.startsWith('data:image/webp;')) {
            resolve({ dataUri: webpDataUri, mimeType: 'image/webp' });
            return;
          }

          const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
          const wasmWebpDataUri = await encodeImageDataToWebpDataUri(imageData, WEBP_QUALITY);
          if (wasmWebpDataUri) {
            resolve({ dataUri: wasmWebpDataUri, mimeType: 'image/webp' });
            return;
          }

          const jpegDataUri = canvas.toDataURL('image/jpeg', WEBP_QUALITY);
          resolve({ dataUri: jpegDataUri, mimeType: 'image/jpeg' });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('No se pudo comprimir la imagen.'));
        }
      })();
    };
    img.onerror = () => reject(new Error('No se pudo cargar la imagen seleccionada.'));
    img.src = uri;
  });
}

async function compressNativeImageToWebp(asset: {
  uri: string;
  width?: number;
  height?: number;
}): Promise<{ dataUri: string; mimeType: string }> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width && asset.height) {
    if (asset.width > MAX_EVIDENCE_DIMENSION || asset.height > MAX_EVIDENCE_DIMENSION) {
      context.resize(
        asset.width >= asset.height
          ? { width: MAX_EVIDENCE_DIMENSION }
          : { height: MAX_EVIDENCE_DIMENSION },
      );
    }
  } else {
    context.resize({ width: MAX_EVIDENCE_DIMENSION });
  }

  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    format: SaveFormat.WEBP,
    compress: WEBP_QUALITY,
    base64: true,
  });

  if (!saved.base64) {
    throw new Error('No se pudo comprimir la fotografía a WebP.');
  }

  return {
    dataUri: `data:image/webp;base64,${saved.base64}`,
    mimeType: 'image/webp',
  };
}

export async function normalizePickedImageAsset(asset: {
  uri: string;
  width?: number;
  height?: number;
  base64?: string | null;
  mimeType?: string | null;
}): Promise<{ dataUri: string; mimeType: string }> {
  const fallbackMime = normalizeMimeType(asset.mimeType);

  if (Platform.OS === 'web') {
    try {
      return await compressWebImageToDataUri(asset.uri);
    } catch {
      if (asset.base64) {
        return {
          dataUri: `data:${fallbackMime};base64,${asset.base64}`,
          mimeType: fallbackMime,
        };
      }
      if (asset.uri.startsWith('data:')) {
        return { dataUri: asset.uri, mimeType: fallbackMime };
      }
      throw new Error('No se pudo procesar la fotografía seleccionada.');
    }
  }

  try {
    return await compressNativeImageToWebp(asset);
  } catch (err) {
    if (asset.base64) {
      return {
        dataUri: `data:${fallbackMime};base64,${asset.base64}`,
        mimeType: fallbackMime,
      };
    }
    throw err instanceof Error
      ? err
      : new Error('No se pudo leer el contenido de la fotografía seleccionada.');
  }
}
