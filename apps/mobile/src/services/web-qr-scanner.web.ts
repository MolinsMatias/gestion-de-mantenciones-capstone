let preparePromise: Promise<void> | null = null;
let isPrepared = false;

export function prepareWebQrScanner(): Promise<void> {
  if (isPrepared) {
    return Promise.resolve();
  }

  if (preparePromise) {
    return preparePromise;
  }

  if (
    typeof globalThis === 'undefined' ||
    typeof (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector !== 'undefined'
  ) {
    isPrepared = true;
    return Promise.resolve();
  }

  preparePromise = (async () => {
    try {
      const { prepareZXingModule } = await import('barcode-detector');
      await prepareZXingModule({
        overrides: {
          locateFile: (path: string, prefix: string) =>
            path.endsWith('.wasm') ? `/wasm/${path}` : `${prefix}${path}`,
        },
        fireImmediately: true,
      });
      isPrepared = true;
    } catch (error) {
      preparePromise = null;
      console.warn('Could not prepare local QR scanner WASM module:', error);
    }
  })();

  return preparePromise;
}
