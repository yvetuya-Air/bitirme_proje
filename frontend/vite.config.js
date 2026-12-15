import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ cacheDir: process.env.BG_E2E_VITE_CACHE, server: { port: 5173, strictPort: true }, plugins: [react(), tailwindcss()] });
