const { copyFileSync, mkdirSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join, resolve } = require('node:path');

const projectRequire = createRequire(resolve('package.json'));
const barcodeDetectorEntry = projectRequire.resolve('barcode-detector');
const barcodeDetectorRequire = createRequire(barcodeDetectorEntry);
const wasmSourcePath = barcodeDetectorRequire.resolve('zxing-wasm/reader/zxing_reader.wasm');

const wasmTargetDir = resolve('public', 'wasm');
mkdirSync(wasmTargetDir, { recursive: true });
copyFileSync(wasmSourcePath, join(wasmTargetDir, 'zxing_reader.wasm'));
