import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseRagDirectory } from './src/server/ragParser.ts';

const DEFAULT_RAG_DIR =
  process.env.RAG_DIR || path.join(os.homedir(), 'Documents', 'rag-investimentos');

function verticeRagApiPlugin(): Plugin {
  const register = (server: { middlewares: { use: (fn: (req: { url?: string; method?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, next: () => void) => void) => void } }) => {
    server.middlewares.use((req, res, next) => {
      const urlPath = (req.url || '').split('?')[0];
      if (urlPath === '/api/health' && req.method === 'GET') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: true, ragExists: fs.existsSync(DEFAULT_RAG_DIR), ragDir: DEFAULT_RAG_DIR }));
        return;
      }
      if (urlPath === '/api/rag' && req.method === 'GET') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        if (!fs.existsSync(DEFAULT_RAG_DIR)) {
          res.statusCode = 200;
          res.end(JSON.stringify({ available: false, reason: `Pasta RAG não encontrada em ${DEFAULT_RAG_DIR}` }));
          return;
        }
        try {
          const snapshot = parseRagDirectory(DEFAULT_RAG_DIR);
          res.statusCode = 200;
          res.end(JSON.stringify(snapshot));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ available: false, reason: err instanceof Error ? err.message : 'Erro desconhecido ao ler RAG' }));
        }
        return;
      }
      next();
    });
  };

  return {
    name: 'vertice-rag-api',
    configureServer: register,
    configurePreviewServer: register,
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), verticeRagApiPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
