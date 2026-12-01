import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

function loadRootEnv() {
  const candidatePaths = [
    path.resolve(import.meta.dirname, '../../.env'),
    path.resolve(import.meta.dirname, './.env'),
    path.resolve(process.cwd(), '.env'),
  ];
  for (const envPath of candidatePaths) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf-8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0) {
          const key = trimmed.substring(0, eqIdx).trim();
          const val = trimmed.substring(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
          process.env[key] = val;
        }
      }
    }
  }
}
loadRootEnv();

function aiExamDevApiPlugin(): Plugin {
  return {
    name: 'ai-exam-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url && req.url.startsWith('/api/ai-exam')) {
          loadRootEnv();
          try {
            const { handleAiExamHttpRequest } = await server.ssrLoadModule(
              path.resolve(import.meta.dirname, '../api/src/ai-exam/aiExamHandler.ts')
            );
            const handled = await handleAiExamHttpRequest(req, res);
            if (handled) return;
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Lỗi server API dev' }));
            return;
          }
        }
        if (req.url && req.url.startsWith('/api/meet')) {
          loadRootEnv();
          try {
            const { handleMeetHttpRequest } = await server.ssrLoadModule(
              path.resolve(import.meta.dirname, '../api/src/meet/meetHandler.ts')
            );
            const handled = await handleMeetHttpRequest(req, res);
            if (handled) return;
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Lỗi server API Meet' }));
            return;
          }
        }
        next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), aiExamDevApiPlugin()],
  resolve: {
    alias: {
      '@ltvquiz/shared': path.resolve(import.meta.dirname, '../shared/src/index.ts')
    }
  }
})
