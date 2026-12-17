import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ANDROID_PROJECT_DIR = path.resolve(__dirname, 'android-project');

interface FileEntry {
  path: string;
  size: number;
  language: string;
}

function inferLanguage(filePath: string): string {
  if (filePath.endsWith('.kt') || filePath.endsWith('.kts')) return 'kotlin';
  if (filePath.endsWith('.cpp') || filePath.endsWith('.h') || filePath.endsWith('.hpp')) return 'cpp';
  if (filePath.endsWith('.xml')) return 'xml';
  if (filePath.endsWith('.md')) return 'markdown';
  if (filePath.endsWith('.pro') || filePath.endsWith('.properties') || filePath.endsWith('.txt')) return 'text';
  return 'text';
}

function collectAndroidFiles(baseDir: string, currentDir = baseDir): FileEntry[] {
  if (!fs.existsSync(currentDir)) return [];
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: FileEntry[] = [];
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectAndroidFiles(baseDir, fullPath));
    } else if (entry.isFile()) {
      const stat = fs.statSync(fullPath);
      const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      results.push({
        path: relPath,
        size: stat.size,
        language: inferLanguage(relPath),
      });
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, androidProjectAvailable: fs.existsSync(ANDROID_PROJECT_DIR) });
  });

  app.get('/api/android-files', (_req, res) => {
    const files = collectAndroidFiles(ANDROID_PROJECT_DIR);
    res.json({ files });
  });

  app.get('/api/android-file', (req, res) => {
    const requested = typeof req.query.path === 'string' ? req.query.path : '';
    if (!requested) {
      res.status(400).json({ error: 'Missing path parameter' });
      return;
    }
    const resolved = path.resolve(ANDROID_PROJECT_DIR, requested);
    if (!resolved.startsWith(ANDROID_PROJECT_DIR + path.sep) && resolved !== ANDROID_PROJECT_DIR) {
      res.status(403).json({ error: 'Forbidden path' });
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    res.json({
      path: requested,
      language: inferLanguage(requested),
      content,
    });
  });

  app.get('/api/download-android-project', async (_req, res) => {
    if (!fs.existsSync(ANDROID_PROJECT_DIR)) {
      res.status(404).json({ error: 'Android project directory not found' });
      return;
    }
    const zip = new JSZip();
    const files = collectAndroidFiles(ANDROID_PROJECT_DIR);
    for (const file of files) {
      const fullPath = path.join(ANDROID_PROJECT_DIR, file.path);
      zip.file(`AetherEQ-Android/${file.path}`, fs.readFileSync(fullPath));
    }
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="AetherEQ-AndroidStudio.zip"');
    res.send(buffer);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AetherEQ server running on http://0.0.0.0:${port}`);
  });
}

startServer();
