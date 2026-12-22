import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Caminhos relativos: o site abre em qualquer pasta ou hospedagem, sem domínio definido.
export default defineConfig({ base: './', plugins: [react()], build: { chunkSizeWarningLimit: 900 } });
