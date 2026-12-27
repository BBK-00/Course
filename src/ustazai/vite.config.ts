import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = resolve(root, '../../tools/ustazai');
const models = [
  ['node_modules/@vladmandic/face-api/model', 'face', /^tiny_face_detector/],
  ['node_modules/@mediapipe/hands', 'hands', /^(hands[._]|hand_landmark).+\.(js|wasm|data|binarypb|tflite)$|^hands\.binarypb$/]
] as const;

export default defineConfig({
  root,
  base: '/tools/ustazai/',
  build: {
    outDir, emptyOutDir: true, chunkSizeWarningLimit: 1600,
    /* app/ ішіндегі файлдарды сервер тек оқытушыға береді (src/ustazai-api.js). assets/ — бәріне ашық кіреберіс. */
    rollupOptions: { output: { entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'app/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' } }
  },
  plugins: [
    react(),
    {
      name: 'camera-model-assets',
      closeBundle() {
        for (const [packagePath, folder, matches] of models) {
          const source = resolve(root, packagePath);
          const target = resolve(outDir, 'models', folder);
          const files = readdirSync(source).filter(name => matches.test(name));
          if (!files.length) throw new Error('Camera model assets missing: ' + packagePath);
          mkdirSync(target, { recursive: true });
          for (const name of files) copyFileSync(resolve(source, name), resolve(target, name));
        }
      }
    }
  ]
});
