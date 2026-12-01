type WebpEncodeFn = (data: ImageData, options?: { quality?: number }) => Promise<ArrayBuffer>;

let encoderPromise: Promise<WebpEncodeFn> | null = null;

function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE)));
  }
  return btoa(chunks.join(''));
}

async function getWebpEncoder(): Promise<WebpEncodeFn> {
  if (!encoderPromise) {
    encoderPromise = (async () => {
      const mod = await import('@jsquash/webp/encode');
      await mod.init({
        locateFile: (path: string) => `/wasm/${path}`,
      });
      return mod.default as WebpEncodeFn;
    })().catch((err) => {
      encoderPromise = null;
      throw err;
    });
  }
  return encoderPromise;
}

export async function encodeImageDataToWebpDataUri(
  imageData: ImageData,
  quality: number,
): Promise<string | null> {
  try {
    const encode = await getWebpEncoder();
    const buffer = await encode(imageData, {
      quality: Math.round(Math.min(1, Math.max(0.1, quality)) * 100),
    });
    const base64 = bytesToBase64(new Uint8Array(buffer));
    return `data:image/webp;base64,${base64}`;
  } catch (error) {
    console.warn('Could not encode WebP image via WASM fallback:', error);
    return null;
  }
}
