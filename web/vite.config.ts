import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  plugins: [react(), tailwind()],
  // core/ runs universes. The page uses the same code as the server, so sliders respond instantly.
  resolve: { alias: { '@core': at('../core'), '@': at('./src') } },
  server: { port: 5173, fs: { allow: [at('..')] }, proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT ?? 8000}` } },
  build: { outDir: at('../public'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
});
