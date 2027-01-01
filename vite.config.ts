
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'
import esbuild from 'esbuild'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Prebundle massive icon library and animation packages to reduce module count and prevent OOM
const lucideBundledPath = path.resolve(__dirname, 'node_modules/lucide-react/dist/esm/lucide-bundled.js');
if (!fs.existsSync(lucideBundledPath)) {
  try {
    esbuild.buildSync({
      entryPoints: [path.resolve(__dirname, 'node_modules/lucide-react/dist/esm/lucide-react.js')],
      bundle: true,
      format: 'esm',
      outfile: lucideBundledPath,
      external: ['react', 'react-dom']
    });
  } catch (e) {
    console.error('Failed to prebundle lucide-react', e);
  }
}

const motionReactBundledPath = path.resolve(__dirname, 'node_modules/motion/dist/es/motion-react-bundled.mjs');
if (!fs.existsSync(motionReactBundledPath)) {
  try {
    esbuild.buildSync({
      entryPoints: [path.resolve(__dirname, 'node_modules/motion/dist/es/react.mjs')],
      bundle: true,
      format: 'esm',
      outfile: motionReactBundledPath,
      external: ['react', 'react-dom']
    });
  } catch (e) {
    console.error('Failed to prebundle motion/react', e);
  }
}

// Real-Time Dotfile & Secret Checkmate Shield Plugin
function dotfileCheckmatePlugin() {
  return {
    name: 'vite-plugin-dotfile-checkmate',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        try {
          const rawUrl = req.url || '';
          const decoded = decodeURIComponent(rawUrl.split('?')[0]);

          // Whitelist Vite's internal development runtime and prebundled dependencies
          if (
            decoded.includes('/node_modules/.vite/') ||
            decoded.includes('/node_modules/vite/') ||
            decoded.startsWith('/.vite/') ||
            decoded.startsWith('/@vite/') ||
            decoded.includes('/.vite/') ||
            rawUrl.includes('?import')
          ) {
            return next();
          }

          const isDotfile = /(?:^|\/)\.(?!vite)[^/]+/.test(decoded);
          const isEnv = /(?:^|\/)\.env(?:\.|$)/i.test(decoded) || /(?:^|\/)env\.(?:local|prod|dev|secret|stage|json)/i.test(decoded);
          const isSensitiveConfig = /\.(key|pem|crt|sql|db|sqlite|sh|cjs|lock|blueprint\.json|rules)$/i.test(decoded);

          if (isDotfile || isEnv || isSensitiveConfig) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('X-Security-Checkmate', 'VITE-ARMOR-BLOCKED');
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
            res.end(JSON.stringify({
              status: 403,
              code: 'SECURITY_CHECKMATE_TRIGGERED',
              title: 'Access Forbidden: Sovereign Secret & Dotfile Armor Active',
              message: 'Dotfile and environment configuration access is strictly blocked by real-time bank security checkmates.',
              target: decoded
            }));
            return;
          }
        } catch (e) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid URI Sequence' }));
          return;
        }
        next();
      });
    }
  };
}

// Load public Firebase Web SDK configuration safely at Vite build/dev time without serving raw config JSON over HTTP
let firebaseWebConfig: Record<string, any> = {};
try {
  firebaseWebConfig = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8'));
} catch {}

function inlineFirebaseConfigPlugin() {
  return {
    name: 'inline-firebase-config',
    enforce: 'pre' as const,
    transform(_code: string, id: string) {
      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (cleanId.endsWith('/services/firebaseConfig.ts')) {
        return {
          code: `export const firebaseConfig = ${JSON.stringify(firebaseWebConfig)};\nexport default firebaseConfig;\n`,
          map: null,
        };
      }
      return null;
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ command, mode, isSsrBuild }) => ({
  base: '/',
  plugins: [dotfileCheckmatePlugin(), inlineFirebaseConfigPlugin()],
  server: {
    hmr: false,
    fs: {
      strict: true,
      deny: [
        '**/.env*',
        '**/.git/**',
        '**/.github/**',
        '**/.npmrc',
        '**/.aistudio/**',
        '**/.vscode/**',
        '**/.ssh/**',
        '**/.bash*',
        '**/.DS_Store',
        '**/firebase-blueprint.json',
        '**/firestore.rules',
        '**/*.key',
        '**/*.pem',
        '**/*.sh',
        '**/*.sql',
        '**/*.cjs',
        '**/server.ts'
      ]
    }
  },
  esbuild: {
    jsx: 'automatic',
  },
  // Define specific env properties safely without overriding process.env object or global
  resolve: { 
    dedupe: ["react", "react-dom", "react-router", "react-router-dom", "motion", "framer-motion"],
    alias: {
      '@': path.resolve(__dirname, './'),
      ...(fs.existsSync(lucideBundledPath) ? { 'lucide-react': lucideBundledPath } : {}),
      ...(fs.existsSync(motionReactBundledPath) ? { 'motion/react': motionReactBundledPath } : {}),
      'react': path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react-router': path.resolve(__dirname, 'node_modules/react-router'),
      'react-router-dom': path.resolve(__dirname, 'node_modules/react-router-dom'),
    }
  },
  optimizeDeps: {
    holdUntilCrawlEnd: true,
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-router-dom",
      "motion/react",
      "lucide-react",
      "@capacitor/haptics",
      "@google/genai",
      "@paypal/paypal-js",
      "@sentry/react",
      "@stripe/stripe-js",
      "@supabase/supabase-js",
      "@zip.js/zip.js",
      "d3",
      "firebase/analytics",
      "firebase/app",
      "firebase/auth",
      "firebase/firestore",
      "firebase/storage",
      "html2canvas",
      "jspdf",
      "jspdf-autotable",
      "leaflet",
      "leaflet-routing-machine",
      "qrcode",
      "qrcode.react",
      "react-leaflet",
      "react-onesignal",
      "react-quill-new",
      "recharts",
      "socket.io-client",
      "three",
      "three/addons/controls/OrbitControls.js",
      "three/addons/environments/RoomEnvironment.js",
    ],
  },
  build: {
    outDir: 'dist',
    minify: 'esbuild',
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 5000,
    emptyOutDir: !isSsrBuild, // Prevent clearing client build during SSR step
    rollupOptions: isSsrBuild ? {
      input: 'server.ts',
      output: {
        format: 'cjs',
        entryFileNames: 'server.cjs',
      }
    } : {
      maxParallelFileOps: 8,
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (!normalized.includes('/node_modules/')) {
            return undefined;
          }
          if (normalized.includes('/node_modules/firebase/') || normalized.includes('/node_modules/@firebase/')) {
            return 'vendor-firebase';
          }
          if (
            normalized.includes('/node_modules/jspdf/') ||
            normalized.includes('/node_modules/jspdf-autotable/') ||
            normalized.includes('/node_modules/html2canvas/')
          ) {
            return 'vendor-pdf';
          }
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/react-is/') ||
            normalized.includes('/node_modules/scheduler/') ||
            normalized.includes('/node_modules/react-router/') ||
            normalized.includes('/node_modules/react-router-dom/') ||
            normalized.includes('/node_modules/@remix-run/')
          ) {
            return 'vendor-react';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (
            normalized.includes('/node_modules/motion/') ||
            normalized.includes('/node_modules/motion-dom/') ||
            normalized.includes('/node_modules/motion-utils/') ||
            normalized.includes('/node_modules/framer-motion/')
          ) {
            return 'vendor-motion';
          }
          if (
            normalized.includes('/node_modules/recharts/') ||
            normalized.includes('/node_modules/recharts-scale/') ||
            normalized.includes('/node_modules/victory-vendor/') ||
            normalized.includes('/node_modules/d3/') ||
            normalized.includes('/node_modules/d3-')
          ) {
            return 'vendor-charts';
          }
          if (
            normalized.includes('/node_modules/leaflet/') ||
            normalized.includes('/node_modules/leaflet-routing-machine/') ||
            normalized.includes('/node_modules/react-leaflet/') ||
            normalized.includes('/node_modules/@react-leaflet/') ||
            normalized.includes('/node_modules/@vis.gl/react-google-maps/')
          ) {
            return 'vendor-maps';
          }
          if (normalized.includes('/node_modules/@sentry/')) {
            return 'vendor-sentry';
          }
          if (
            normalized.includes('/node_modules/socket.io-client/') ||
            normalized.includes('/node_modules/engine.io-client/') ||
            normalized.includes('/node_modules/socket.io-parser/')
          ) {
            return 'vendor-realtime';
          }
          return undefined;
        },
      },
    }
  },
  ssr: {
    target: 'node',
  }
}))
