import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const serverProc = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '3001' },
});

const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
const clientProc = spawn(process.execPath, [viteBin], {
  cwd: rootDir,
  stdio: 'inherit',
});

let aiProc = null;
const pythonBin =
  process.env.PYTHON_BIN ||
  (process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || '', 'Python', 'bin', 'python.exe')
    : 'python3');

if (pythonBin && (pythonBin === 'python3' || fs.existsSync(pythonBin))) {
  aiProc = spawn(
    pythonBin,
    ['-m', 'uvicorn', 'main:app', '--app-dir', 'ai-service', '--host', '127.0.0.1', '--port', '8001'],
    { cwd: rootDir, stdio: 'inherit' }
  );
  aiProc.on('error', () => {
    aiProc = null;
  });
}

function shutdown() {
  serverProc.kill();
  clientProc.kill();
  if (aiProc) aiProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
