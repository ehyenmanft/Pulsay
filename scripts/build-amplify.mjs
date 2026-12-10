import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const OUT_DIR = path.join(ROOT, '.amplify-hosting');
const STATIC_DIR = path.join(OUT_DIR, 'static');
const COMPUTE_DIR = path.join(OUT_DIR, 'compute', 'default');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

const RUNTIME_ENV_KEYS = [
  'NODE_ENV',
  'SESSION_SECRET',
  'CLIENT_URL',
  'META_APP_ID',
  'META_APP_SECRET',
  'META_REDIRECT_URI',
  'META_GRAPH_VERSION',
  'META_WEBHOOK_VERIFY_TOKEN',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GROQ_API_KEY',
  'GROQ_MODEL',
  'GROQ_BASE_URL',
  'AI_PROVIDER',
  'THREADS_APP_ID',
  'THREADS_APP_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'S3_ENDPOINT',
  'S3_BUCKET',
  'S3_REGION',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
  'S3_PUBLIC_BASE_URL',
  'CRON_SECRET',
  'VITE_BACKEND_URL',
];

function run(cmd, cwd = ROOT) {
  console.log(`[amplify-build] > ${cmd} (cwd: ${cwd})`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

console.log('[amplify-build] 1. Compilando frontend Vite...');
run(`${npxCmd} vite build`, ROOT);

console.log('[amplify-build] 2. Preparando estructura .amplify-hosting...');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(STATIC_DIR, { recursive: true });
fs.mkdirSync(COMPUTE_DIR, { recursive: true });

const distDir = path.join(ROOT, 'dist');
if (!fs.existsSync(distDir)) {
  throw new Error('No se encontró dist/ después de vite build');
}

fs.cpSync(distDir, STATIC_DIR, { recursive: true });
fs.cpSync(distDir, path.join(COMPUTE_DIR, 'dist'), { recursive: true });

const serverSrcDir = path.join(ROOT, 'server');
if (!fs.existsSync(serverSrcDir)) {
  throw new Error('No se encontró server/');
}
fs.cpSync(serverSrcDir, path.join(COMPUTE_DIR, 'server'), { recursive: true });

fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(COMPUTE_DIR, 'package.json'));
const lockFile = path.join(ROOT, 'package-lock.json');
if (fs.existsSync(lockFile)) {
  fs.copyFileSync(lockFile, path.join(COMPUTE_DIR, 'package-lock.json'));
}

console.log('[amplify-build] 3. Generando entrypoint amplify-entry.mjs y .env de runtime...');
const entrySource = `import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
process.chdir(__dirname);

process.env.AMPLIFY_COMPUTE = '1';
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.PORT = process.env.PORT || '3000';

await import('./server/index.js');
`;
fs.writeFileSync(path.join(COMPUTE_DIR, 'amplify-entry.mjs'), entrySource, 'utf-8');

const envLines = ['AMPLIFY_COMPUTE=1', 'NODE_ENV=production', 'PORT=3000'];
for (const key of RUNTIME_ENV_KEYS) {
  if (key === 'NODE_ENV') continue;
  const val = process.env[key];
  if (val !== undefined && val !== '') {
    const escaped = String(val).replace(/\r?\n/g, '').replace(/"/g, '\\"');
    envLines.push(`${key}="${escaped}"`);
  }
}
fs.writeFileSync(path.join(COMPUTE_DIR, '.env'), `${envLines.join('\n')}\n`, 'utf-8');

console.log('[amplify-build] 4. Instalando dependencias de producción en compute/default...');
if (fs.existsSync(path.join(COMPUTE_DIR, 'package-lock.json'))) {
  run(`${npmCmd} ci --omit=dev --no-audit --no-fund`, COMPUTE_DIR);
} else {
  run(`${npmCmd} install --omit=dev --no-audit --no-fund`, COMPUTE_DIR);
}

console.log('[amplify-build] 5. Escribiendo deploy-manifest.json...');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
const expressVersion = (pkg.dependencies?.express || '4.21.2').replace(/^[^0-9]*/, '');

const manifest = {
  version: 1,
  framework: {
    name: 'express',
    version: expressVersion,
  },
  routes: [
    {
      path: '/assets/*',
      target: {
        kind: 'Static',
        cacheControl: 'public, max-age=31536000, immutable',
      },
    },
    {
      path: '/*.*',
      target: {
        kind: 'Static',
      },
      fallback: {
        kind: 'Compute',
        src: 'default',
      },
    },
    {
      path: '/*',
      target: {
        kind: 'Compute',
        src: 'default',
      },
    },
  ],
  computeResources: [
    {
      name: 'default',
      runtime: 'nodejs20.x',
      entrypoint: 'amplify-entry.mjs',
    },
  ],
};

fs.writeFileSync(path.join(OUT_DIR, 'deploy-manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
console.log('[amplify-build] Listo: .amplify-hosting generado correctamente.');
