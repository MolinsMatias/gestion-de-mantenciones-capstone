const { copyFileSync, mkdirSync } = require('node:fs');
const { createRequire } = require('node:module');
const { dirname, join, resolve } = require('node:path');

const projectRequire = createRequire(resolve('package.json'));
const barcodeDetectorEntry = projectRequire.resolve('barcode-detector');
const barcodeDetectorRequire = createRequire(barcodeDetectorEntry);
const zxingWasmPath = barcodeDetectorRequire.resolve('zxing-wasm/reader/zxing_reader.wasm');

const jSquashWebpDir = dirname(projectRequire.resolve('@jsquash/webp/package.json'));
const webpEncWasmPath = join(jSquashWebpDir, 'codec', 'enc', 'webp_enc.wasm');
const webpEncSimdWasmPath = join(jSquashWebpDir, 'codec', 'enc', 'webp_enc_simd.wasm');

const wasmTargetDir = resolve('public', 'wasm');
mkdirSync(wasmTargetDir, { recursive: true });
copyFileSync(zxingWasmPath, join(wasmTargetDir, 'zxing_reader.wasm'));
copyFileSync(webpEncWasmPath, join(wasmTargetDir, 'webp_enc.wasm'));
copyFileSync(webpEncSimdWasmPath, join(wasmTargetDir, 'webp_enc_simd.wasm'));
