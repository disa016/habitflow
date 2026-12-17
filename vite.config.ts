import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  // Однофайловая сборка всегда работает в локальном режиме и не включает ваши ключи из .env
  ...(mode === 'single'
    ? { define: { 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '""' }, build: { outDir: 'dist-single' } }
    : {}),
}));
