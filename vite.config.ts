import { defineConfig } from 'vitest/config';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

export default defineConfig({
  base: '/crypto-lab-prime-witness/',
  build: { target: 'es2022' },
  worker: { format: 'es' },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'prime-witness-python-kit.zip', prefix: 'prime-witness-python-kit' }),
  ],
  test: { include: ['src/**/*.test.ts'], testTimeout: 30000 },
});
