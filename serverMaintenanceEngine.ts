import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const WORKSPACE_ROOT = path.resolve(process.cwd());
const BACKUP_ROOT = path.resolve(WORKSPACE_ROOT, '.maintenance-backups');

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.git',
  '.maintenance-backups',
  '.aistudio',
  '.vite',
  '.cache',
  'coverage',
  'android',
  'ios',
]);

const SCANNABLE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.json']);
const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const MAX_SINGLE_FILE_BYTES = 2 * 1024 * 1024; // 2 MB cap per file

const KNOWN_ENTRYPOINTS = new Set([
  'server.ts',
  'index.tsx',
  'index.ts',
  'main.tsx',
  'App.tsx',
  'vite.config.ts',
  'vite.config.js',
  'capacitor.config.ts',
  'capacitor.config.js',
  'capacitor.config.json',
  'eslint.config.js',
  'eslint.config.mjs',
  'tailwind.config.js',
  'tailwind.config.ts',
  'postcss.config.js',
  'postcss.config.cjs',
  'serverMaintenanceEngine.ts',
  'serverGiftCardProvider.ts',
]);

const STANDARD_ENV_IGNORE = new Set([
  'NODE_ENV',
  'PORT',
  'HOST',
  'HOSTNAME',
  'HOME',
  'PATH',
  'PWD',
  'USER',
  'SHELL',
  'TERM',
  'TZ',
  'LANG',
  'LC_ALL',
  'CI',
  'DEBUG',
  'K_SERVICE',
  'K_REVISION',
  'K_CONFIGURATION',
  'GOOGLE_CLOUD_PROJECT',
  'VITE_DEV_SERVER',
  'npm_package_version',
]);

const TOOLING_PACKAGES_IGNORE = new Set([
  'typescript',
  'vite',
  'tsx',
  'esbuild',
  'dotenv',
  'glob',
  'firebase-admin',
  'prom-client',
  'react-dom',
  'react-is',
]);

export type MaintenanceSeverity = 'high' | 'medium' | 'low' | 'info';

export type SafeFixActionId =
  | 'prune_client_console_logs'
  | 'sync_env_example'
  | 'clear_error_buffer'
  | 'reset_firestore_cooldown'
  | 'refresh_runtime_indexes';

export interface TypeScriptDiagnostic {
  file: string;
  line: number;
  column: number;
  code: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface MaintenanceSecurityFinding {
  id: string;
  category: 'secret' | 'xss' | 'iframe_policy' | 'dynamic_eval' | 'route_auth' | 'cors';
  severity: MaintenanceSeverity;
  file: string;
  line: number;
  title: string;
  detail: string;
  snippetRedacted: string;
  recommendation: string;
}

export interface DeadCodeLocation {
  file: string;
  line: number;
  text: string;
}

export interface BrokenAssetRef {
  file: string;
  line: number;
  assetPath: string;
}

export interface DependencyAuditItem {
  name: string;
  declared: string;
  installed: string | null;
  section: 'dependencies' | 'devDependencies';
  status: 'ok' | 'missing' | 'major_behind_hint' | 'unused_candidate';
  note: string;
}

export interface MaintenanceRemediationItem {
  id: SafeFixActionId;
  title: string;
  description: string;
  category: 'code_hygiene' | 'configuration' | 'runtime';
  modifiesFiles: boolean;
  available: boolean;
  impactCount: number;
  requiresBackup: boolean;
}

export interface MaintenanceRuntimeSnapshot {
  capturedAt: string;
  nodeVersion: string;
  uptimeSeconds: number;
  platform: string;
  cpuCount: number;
  loadAvg1m: number;
  memoryRssMb: number;
  heapUsedMb: number;
  heapTotalMb: number;
  externalMb: number;
  activeSockets: number;
  firestoreCooldownActive: boolean;
  firestoreCooldownRemainingSec: number;
  firestoreConnected: boolean;
  giftCardProvider: string | null;
  giftCardMode: string;
  emailGatewayConfigured: boolean;
  sentryActive: boolean;
  capturedErrorCount: number;
  recentErrors: Array<{
    id: string;
    timestamp: string;
    source: string;
    level: string;
    message: string;
    route?: string;
    stackPreview?: string;
  }>;
}

export interface MaintenanceScanReport {
  reportId: string;
  scannedAt: string;
  durationMs: number;
  workspaceWritable: boolean;
  mode: 'development' | 'production';
  codebaseStats: {
    totalFiles: number;
    codeFiles: number;
    totalLines: number;
    totalBytes: number;
    byExtension: Record<string, { files: number; lines: number }>;
    largestFiles: Array<{ file: string; lines: number; kb: number }>;
  };
  typescript: {
    executed: boolean;
    ok: boolean;
    errorCount: number;
    warningCount: number;
    durationMs: number;
    commandNote: string;
    diagnostics: TypeScriptDiagnostic[];
  };
  security: {
    findingsCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    findings: MaintenanceSecurityFinding[];
  };
  deadCode: {
    unreferencedFiles: Array<{ file: string; lines: number; kb: number; reason: string }>;
    todoMarkers: DeadCodeLocation[];
    consoleLogSites: DeadCodeLocation[];
    brokenLocalAssets: BrokenAssetRef[];
    missingEnvDocs: Array<{ key: string; usedIn: string; line: number }>;
    duplicateAssetOrTempFiles: string[];
  };
  dependencies: {
    totalDeclared: number;
    installedCount: number;
    missingCount: number;
    unusedCandidateCount: number;
    items: DependencyAuditItem[];
    suggestedCommands: string[];
  };
  runtime: MaintenanceRuntimeSnapshot;
  remediations: MaintenanceRemediationItem[];
  summary: {
    criticalIssues: number;
    warnings: number;
    infoItems: number;
    healthLabel: 'Healthy' | 'Attention needed' | 'Action required';
  };
}

export interface MaintenanceScanSummary {
  reportId: string;
  scannedAt: string;
  durationMs: number;
  totalFiles: number;
  totalLines: number;
  tsErrors: number;
  securityHigh: number;
  securityTotal: number;
  unreferencedFiles: number;
  brokenAssets: number;
  missingEnvDocs: number;
  consoleLogSites: number;
  runtimeErrors: number;
  healthLabel: 'Healthy' | 'Attention needed' | 'Action required';
  triggeredBy?: string;
}

export interface FixFileDiff {
  file: string;
  removedCount: number;
  addedCount: number;
  preview: Array<{ type: 'remove' | 'add' | 'context'; line: number; text: string }>;
}

export interface FixPreviewResult {
  actionId: SafeFixActionId;
  title: string;
  description: string;
  writable: boolean;
  modifiesFiles: boolean;
  fileCount: number;
  totalChanges: number;
  diffs: FixFileDiff[];
  warning?: string;
}

export interface MaintenanceBackupRecord {
  backupId: string;
  actionId: SafeFixActionId;
  title: string;
  createdAt: string;
  createdBy: string;
  files: string[];
  totalChanges: number;
  tscVerified: boolean;
  rolledBack: boolean;
  rolledBackAt?: string;
}

export interface RuntimeCallbacks {
  getActiveSocketsCount: () => number;
  getFirestoreCooldownInfo: () => { active: boolean; remainingSec: number; connected: boolean };
  getGiftCardStatus: () => { provider: string | null; mode: string };
  isEmailGatewayConfigured: () => boolean;
  isSentryActive: () => boolean;
  getRecentErrors: () => MaintenanceRuntimeSnapshot['recentErrors'];
  clearErrorBuffer: () => number;
  resetFirestoreCooldown: () => boolean;
  refreshRuntimeIndexes: () => { ok: boolean; detail: string };
}

function isInsideRoot(targetPath: string, rootDir: string): boolean {
  const resolved = path.resolve(targetPath);
  const normalizedRoot = path.resolve(rootDir);
  return resolved === normalizedRoot || resolved.startsWith(normalizedRoot + path.sep);
}

function toRelPosix(absPath: string): string {
  return path.relative(WORKSPACE_ROOT, absPath).split(path.sep).join('/');
}

function checkWorkspaceWritable(): boolean {
  try {
    fs.accessSync(WORKSPACE_ROOT, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function redactSecretLike(text: string): string {
  return text
    .replace(/(AIza[0-9A-Za-z\-_]{12,})/g, 'AIza••••••••[REDACTED]')
    .replace(/(sk_(?:live|test)_[0-9A-Za-z]{10,})/g, 'sk_••••••••[REDACTED]')
    .replace(/(gh[pousr]_[0-9A-Za-z]{12,})/g, 'ghp_••••••••[REDACTED]')
    .replace(/(xox[baprs]-[0-9A-Za-z\-]{10,})/g, 'xox•-••••••••[REDACTED]')
    .replace(/(re_[0-9A-Za-z_]{16,})/g, 're_••••••••[REDACTED]')
    .replace(/(AKIA[0-9A-Z]{16})/g, 'AKIA••••••••[REDACTED]')
    .slice(0, 180);
}

function walkWorkspaceFiles(dir = WORKSPACE_ROOT, out: string[] = []): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (!isInsideRoot(fullPath, WORKSPACE_ROOT)) continue;

    if (entry.isDirectory()) {
      // Skip public/assets binary media tree to keep scan crisp and fast
      const rel = toRelPosix(fullPath);
      if (rel === 'public/assets' || rel.startsWith('public/assets/')) continue;
      walkWorkspaceFiles(fullPath, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (
        SCANNABLE_EXTS.has(ext) ||
        entry.name.endsWith('.bak') ||
        entry.name.endsWith('.tmp') ||
        entry.name.endsWith('.old')
      ) {
        out.push(fullPath);
      }
    }
  }
  return out;
}

function parseEnvExampleKeys(): Set<string> {
  const keys = new Set<string>();
  const envExamplePath = path.join(WORKSPACE_ROOT, '.env.example');
  if (!fs.existsSync(envExamplePath)) return keys;
  try {
    const content = fs.readFileSync(envExamplePath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const m = line.match(/^([A-Z][A-Z0-9_]*)\s*=/);
      if (m) keys.add(m[1]);
    }
  } catch {
    // ignore read error
  }
  return keys;
}

const TSC_BUILDINFO_PATH = path.join(os.tmpdir(), 'fpb-maint-tsconfig.tsbuildinfo');

function resolveTypeScriptInvocation(): { command: string; prefixArgs: string[]; label: string } | null {
  const tscJs = path.join(WORKSPACE_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  if (fs.existsSync(tscJs)) {
    return { command: process.execPath, prefixArgs: [tscJs], label: 'node typescript/bin/tsc' };
  }
  const tscBin = path.join(WORKSPACE_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
  if (fs.existsSync(tscBin)) {
    return { command: tscBin, prefixArgs: [], label: 'tsc' };
  }
  return null;
}

function parseTypeScriptDiagnostics(output: string): TypeScriptDiagnostic[] {
  const diagnostics: TypeScriptDiagnostic[] = [];
  const lineRegex = /^(.+?)\((\d+),(\d+)\):\s+(error|warning)\s+(TS\d+):\s+(.+)$/;

  for (const rawLine of output.split(/\r?\n/)) {
    const match = rawLine.trim().match(lineRegex);
    if (!match) continue;
    diagnostics.push({
      file: match[1].split(path.sep).join('/'),
      line: Number(match[2]),
      column: Number(match[3]),
      severity: match[4] === 'warning' ? 'warning' : 'error',
      code: match[5],
      message: match[6].slice(0, 320),
    });
    if (diagnostics.length >= 200) break;
  }
  return diagnostics;
}

async function execTscOnce(
  invocation: { command: string; prefixArgs: string[] },
  extraArgs: string[],
  timeoutMs: number
): Promise<{ stdout: string; stderr: string; exitFailed: boolean; killed: boolean; spawnError: string | null }> {
  try {
    const res = await execFileAsync(invocation.command, [...invocation.prefixArgs, ...extraArgs], {
      cwd: WORKSPACE_ROOT,
      timeout: timeoutMs,
      maxBuffer: 8 * 1024 * 1024,
    });
    return {
      stdout: String(res.stdout || ''),
      stderr: String(res.stderr || ''),
      exitFailed: false,
      killed: false,
      spawnError: null,
    };
  } catch (err: any) {
    const stdout = String(err?.stdout || '');
    const stderr = String(err?.stderr || '');
    const killed = Boolean(err?.killed || err?.signal === 'SIGTERM' || err?.signal === 'SIGKILL');
    const isSpawnErr = typeof err?.code === 'string' && err.code !== 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER';
    return {
      stdout,
      stderr,
      exitFailed: true,
      killed,
      spawnError: isSpawnErr ? `${err.code}: ${err.message || 'failed to execute tsc'}` : null,
    };
  }
}

async function runTypeScriptCheck(): Promise<MaintenanceScanReport['typescript']> {
  const startedAt = Date.now();
  const invocation = resolveTypeScriptInvocation();
  if (!invocation) {
    return {
      executed: false,
      ok: false,
      errorCount: 0,
      warningCount: 0,
      durationMs: Date.now() - startedAt,
      commandNote: 'Local TypeScript compiler not found in node_modules/typescript.',
      diagnostics: [],
    };
  }

  const TIMEOUT_MS = 120_000;
  const incrementalArgs = ['--noEmit', '--incremental', '--tsBuildInfoFile', TSC_BUILDINFO_PATH, '--pretty', 'false'];
  let result = await execTscOnce(invocation, incrementalArgs, TIMEOUT_MS);
  let commandNote = 'tsc --noEmit --incremental --pretty false';

  if (result.killed) {
    return {
      executed: false,
      ok: false,
      errorCount: 0,
      warningCount: 0,
      durationMs: Date.now() - startedAt,
      commandNote: 'TypeScript check timed out after 120s.',
      diagnostics: [],
    };
  }

  if (result.spawnError) {
    return {
      executed: false,
      ok: false,
      errorCount: 0,
      warningCount: 0,
      durationMs: Date.now() - startedAt,
      commandNote: `TypeScript check could not start (${result.spawnError}).`.slice(0, 220),
      diagnostics: [],
    };
  }

  let combined = `${result.stdout}\n${result.stderr}`;
  let diagnostics = parseTypeScriptDiagnostics(combined);

  // If incremental cache was corrupted or rejected without returning real TS diagnostics, retry cleanly once
  const looksLikeNonDiagnosticFailure =
    result.exitFailed &&
    diagnostics.length === 0 &&
    /(error TS50\d\d|Unknown compiler option|tsBuildInfoFile|ENOENT|EACCES|EISDIR|JSON)/i.test(combined);

  if (looksLikeNonDiagnosticFailure) {
    try {
      if (fs.existsSync(TSC_BUILDINFO_PATH)) fs.unlinkSync(TSC_BUILDINFO_PATH);
    } catch {
      // ignore cache cleanup error
    }
    commandNote = 'tsc --noEmit --pretty false';
    result = await execTscOnce(invocation, ['--noEmit', '--pretty', 'false'], TIMEOUT_MS);
    if (result.killed) {
      return {
        executed: false,
        ok: false,
        errorCount: 0,
        warningCount: 0,
        durationMs: Date.now() - startedAt,
        commandNote: 'TypeScript check timed out after 120s.',
        diagnostics: [],
      };
    }
    if (result.spawnError) {
      return {
        executed: false,
        ok: false,
        errorCount: 0,
        warningCount: 0,
        durationMs: Date.now() - startedAt,
        commandNote: `TypeScript check could not start (${result.spawnError}).`.slice(0, 220),
        diagnostics: [],
      };
    }
    combined = `${result.stdout}\n${result.stderr}`;
    diagnostics = parseTypeScriptDiagnostics(combined);
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  return {
    executed: true,
    ok: !result.exitFailed && errorCount === 0,
    errorCount,
    warningCount,
    durationMs: Date.now() - startedAt,
    commandNote,
    diagnostics,
  };
}

function resolveRelativeImport(fromAbs: string, specifier: string, allCodePaths: Set<string>): string | null {
  if (!specifier.startsWith('.')) return null;
  const baseDir = path.dirname(fromAbs);
  const candidateBase = path.resolve(baseDir, specifier);
  const candidates = [
    candidateBase,
    `${candidateBase}.ts`,
    `${candidateBase}.tsx`,
    `${candidateBase}.js`,
    `${candidateBase}.jsx`,
    `${candidateBase}.mjs`,
    path.join(candidateBase, 'index.ts'),
    path.join(candidateBase, 'index.tsx'),
    path.join(candidateBase, 'index.js'),
    path.join(candidateBase, 'index.jsx'),
  ];
  for (const c of candidates) {
    if (allCodePaths.has(c)) return c;
  }
  // Handle TS ".js" import pointing to ".ts"
  if (specifier.endsWith('.js')) {
    const withoutJs = candidateBase.slice(0, -3);
    if (allCodePaths.has(`${withoutJs}.ts`)) return `${withoutJs}.ts`;
    if (allCodePaths.has(`${withoutJs}.tsx`)) return `${withoutJs}.tsx`;
  }
  return null;
}

function safeCall<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function collectRuntimeSnapshot(callbacks: RuntimeCallbacks): MaintenanceRuntimeSnapshot {
  const mem = process.memoryUsage();
  const fsInfo = safeCall(() => callbacks.getFirestoreCooldownInfo(), {
    active: false,
    remainingSec: 0,
    connected: false,
  });
  const gcStatus = safeCall(() => callbacks.getGiftCardStatus(), {
    provider: null,
    mode: 'unknown',
  });
  const recentErrors = safeCall(() => callbacks.getRecentErrors(), []);
  const load = os.loadavg();

  return {
    capturedAt: new Date().toISOString(),
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    platform: `${process.platform}/${process.arch}`,
    cpuCount: os.cpus().length,
    loadAvg1m: Number((load[0] || 0).toFixed(2)),
    memoryRssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
    heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
    heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(1)),
    externalMb: Number((mem.external / (1024 * 1024)).toFixed(1)),
    activeSockets: safeCall(() => callbacks.getActiveSocketsCount(), 0),
    firestoreCooldownActive: fsInfo.active,
    firestoreCooldownRemainingSec: fsInfo.remainingSec,
    firestoreConnected: fsInfo.connected,
    giftCardProvider: gcStatus.provider,
    giftCardMode: gcStatus.mode,
    emailGatewayConfigured: safeCall(() => callbacks.isEmailGatewayConfigured(), false),
    sentryActive: safeCall(() => callbacks.isSentryActive(), false),
    capturedErrorCount: recentErrors.length,
    recentErrors: recentErrors.slice(0, 50),
  };
}

// Track standalone safe console.log(...) lines that can be cleanly removed without breaking syntax
function isSafeRemovableConsoleLogLine(line: string, prevLine: string): boolean {
  const trimmed = line.trim();
  if (!/^console\.log\([^;\n]*\);\s*$/.test(trimmed)) return false;
  if (trimmed.includes('=>') || trimmed.includes('?') || trimmed.includes('`')) return false;
  // Never strip a line immediately following a braceless if/else/for/while statement
  const prevTrimmed = prevLine.trim();
  if (/^(if|else|for|while)\b.*[^;{}]\s*$/.test(prevTrimmed) && !prevTrimmed.endsWith('{')) {
    return false;
  }
  return true;
}

export function buildFixCandidatesForConsoleLogs(): FixFileDiff[] {
  const files = walkWorkspaceFiles().filter((abs) => {
    const rel = toRelPosix(abs);
    if (!CODE_EXTS.has(path.extname(abs).toLowerCase())) return false;
    return rel.startsWith('components/') || rel.startsWith('services/') || rel.startsWith('utils/');
  });

  const diffs: FixFileDiff[] = [];
  for (const abs of files) {
    let stat: fs.Stats;
    try {
      stat = fs.statSync(abs);
      if (stat.size > MAX_SINGLE_FILE_BYTES) continue;
    } catch {
      continue;
    }
    let content: string;
    try {
      content = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    const lines = content.split(/\r?\n/);
    const preview: FixFileDiff['preview'] = [];
    let removedCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const prev = i > 0 ? lines[i - 1] : '';
      if (isSafeRemovableConsoleLogLine(lines[i], prev)) {
        removedCount++;
        if (preview.length < 40) {
          preview.push({
            type: 'remove',
            line: i + 1,
            text: lines[i].slice(0, 160),
          });
        }
      }
    }

    if (removedCount > 0) {
      diffs.push({
        file: toRelPosix(abs),
        removedCount,
        addedCount: 0,
        preview,
      });
    }
  }
  return diffs.slice(0, 40);
}

function findMissingEnvKeysFromScan(): Array<{ key: string; usedIn: string; line: number }> {
  const envExampleKeys = parseEnvExampleKeys();
  const seen = new Map<string, { usedIn: string; line: number }>();
  const files = walkWorkspaceFiles().filter((abs) => {
    const rel = toRelPosix(abs);
    return (
      CODE_EXTS.has(path.extname(abs).toLowerCase()) &&
      (rel === 'server.ts' || rel.startsWith('server') || rel.startsWith('services/') || rel === 'vite.config.ts')
    );
  });

  for (const abs of files) {
    let content: string;
    try {
      if (fs.statSync(abs).size > MAX_SINGLE_FILE_BYTES) continue;
      content = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    const lines = content.split(/\r?\n/);
    const rel = toRelPosix(abs);
    for (let i = 0; i < lines.length; i++) {
      const regex = /process\.env\.([A-Z][A-Z0-9_]{2,})/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(lines[i])) !== null) {
        const key = match[1];
        if (STANDARD_ENV_IGNORE.has(key) || envExampleKeys.has(key) || seen.has(key)) continue;
        // Skip signing/session keys generated dynamically when unset per secure env rules
        if (/^(JWT_SECRET|SESSION_SECRET|COOKIE_SECRET|AUTH_SECRET)$/.test(key)) continue;
        seen.set(key, { usedIn: rel, line: i + 1 });
      }
    }
  }

  return Array.from(seen.entries())
    .map(([key, info]) => ({ key, usedIn: info.usedIn, line: info.line }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export async function runFullMaintenanceScan(
  callbacks: RuntimeCallbacks,
  triggeredBy = 'admin',
  onProgress?: (phase: string) => void
): Promise<{ report: MaintenanceScanReport; summary: MaintenanceScanSummary }> {
  const emitPhase = (phase: string) => {
    try {
      onProgress?.(phase);
    } catch {
      // ignore progress listener errors
    }
  };

  const startedAt = Date.now();
  const reportId = `MNT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  emitPhase('Scanning workspace source files');
  const allFiles = walkWorkspaceFiles();
  const writable = checkWorkspaceWritable();

  const codeFilesAbs = allFiles.filter((f) => CODE_EXTS.has(path.extname(f).toLowerCase()));
  const codeFileSet = new Set(codeFilesAbs);
  const byExtension: Record<string, { files: number; lines: number }> = {};
  const largestFiles: Array<{ file: string; lines: number; kb: number }> = [];
  const duplicateAssetOrTempFiles: string[] = [];

  let totalLines = 0;
  let totalBytes = 0;

  const referencedFiles = new Set<string>();
  const importedPackages = new Set<string>();
  const securityFindings: MaintenanceSecurityFinding[] = [];
  const todoMarkers: DeadCodeLocation[] = [];
  const consoleLogSites: DeadCodeLocation[] = [];
  const brokenLocalAssets: BrokenAssetRef[] = [];
  const envExampleKeys = parseEnvExampleKeys();
  const missingEnvMap = new Map<string, { usedIn: string; line: number }>();

  const secretPatterns: Array<{ title: string; regex: RegExp; severity: MaintenanceSeverity }> = [
    { title: 'Possible Google API key literal', regex: /\bAIza[0-9A-Za-z\-_]{30,}\b/, severity: 'high' },
    { title: 'Possible live Stripe secret key literal', regex: /\bsk_live_[0-9A-Za-z]{20,}\b/, severity: 'high' },
    { title: 'Possible GitHub token literal', regex: /\bgh[pousr]_[0-9A-Za-z]{30,}\b/, severity: 'high' },
    { title: 'Possible AWS access key literal', regex: /\bAKIA[0-9A-Z]{16}\b/, severity: 'high' },
    { title: 'Private key PEM block in source', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, severity: 'high' },
  ];

  emitPhase('Analyzing imports, security & dead code');
  const importRegex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)|import\(\s*['"]([^'"]+)['"]\s*\)/g;

  for (const abs of allFiles) {
    const rel = toRelPosix(abs);
    if (/\.(bak|tmp|old)$/i.test(rel)) {
      duplicateAssetOrTempFiles.push(rel);
      continue;
    }

    let stat: fs.Stats;
    try {
      stat = fs.statSync(abs);
    } catch {
      continue;
    }
    if (stat.size > MAX_SINGLE_FILE_BYTES) continue;

    let content: string;
    try {
      content = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }

    const lines = content.split(/\r?\n/);
    const ext = path.extname(abs).toLowerCase() || 'other';
    totalLines += lines.length;
    totalBytes += stat.size;
    byExtension[ext] = {
      files: (byExtension[ext]?.files || 0) + 1,
      lines: (byExtension[ext]?.lines || 0) + lines.length,
    };
    largestFiles.push({ file: rel, lines: lines.length, kb: Number((stat.size / 1024).toFixed(1)) });

    if (!codeFileSet.has(abs)) continue;

    // 1. Build import graph & imported npm package set
    importRegex.lastIndex = 0;
    let im: RegExpExecArray | null;
    while ((im = importRegex.exec(content)) !== null) {
      const spec = (im[1] || im[2] || im[3] || '').trim();
      if (!spec) continue;
      if (spec.startsWith('.')) {
        const targetAbs = resolveRelativeImport(abs, spec, codeFileSet);
        if (targetAbs && targetAbs !== abs) {
          referencedFiles.add(targetAbs);
        }
      } else if (!spec.startsWith('node:') && !spec.startsWith('/')) {
        const pkgName = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
        importedPackages.add(pkgName);
      }
    }

    const isScannerSelf = rel === 'serverMaintenanceEngine.ts' || rel === 'services/productionToolkitService.ts';
    const isClientSource = rel.startsWith('components/') || rel.startsWith('services/') || rel.startsWith('utils/') || rel.startsWith('contexts/');

    // 2. Line-by-line security, dead code, env, and local asset checks
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNo = i + 1;

      if (!isScannerSelf) {
        for (const sp of secretPatterns) {
          if (sp.regex.test(line)) {
            securityFindings.push({
              id: `SEC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
              category: 'secret',
              severity: sp.severity,
              file: rel,
              line: lineNo,
              title: sp.title,
              detail: 'Literal credential pattern detected in source file.',
              snippetRedacted: redactSecretLike(line.trim()),
              recommendation: 'Move secret into server-side process.env and document placeholder in .env.example.',
            });
          }
        }

        if (/dangerouslySetInnerHTML\s*=/.test(line) && securityFindings.length < 150) {
          securityFindings.push({
            id: `SEC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            category: 'xss',
            severity: 'medium',
            file: rel,
            line: lineNo,
            title: 'dangerouslySetInnerHTML usage',
            detail: 'Raw HTML injection sink should be verified to use sanitized or static content only.',
            snippetRedacted: line.trim().slice(0, 160),
            recommendation: 'Prefer safe JSX rendering or sanitize untrusted HTML strictly before injection.',
          });
        }

        if (/\beval\s*\(|new\s+Function\s*\(/.test(line) && securityFindings.length < 150) {
          securityFindings.push({
            id: `SEC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            category: 'dynamic_eval',
            severity: 'high',
            file: rel,
            line: lineNo,
            title: 'Dynamic code evaluation detected',
            detail: 'eval() / new Function() introduces code execution risk.',
            snippetRedacted: line.trim().slice(0, 160),
            recommendation: 'Replace dynamic evaluation with structured parsing or allowlisted lookup maps.',
          });
        }

        if (isClientSource && /\bwindow\.(alert|confirm|open)\s*\(/.test(line) && securityFindings.length < 150) {
          securityFindings.push({
            id: `SEC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            category: 'iframe_policy',
            severity: 'low',
            file: rel,
            line: lineNo,
            title: 'Blocked browser popup API',
            detail: 'window.alert/confirm/open can fail or be blocked inside sandboxed iframe environments.',
            snippetRedacted: line.trim().slice(0, 160),
            recommendation: 'Use an inline modal, confirmation dialog, or standard link element instead.',
          });
        }

        // Express admin routes missing explicit auth middleware on the declaration signature
        if (rel === 'server.ts') {
          const routeMatch = line.match(/app\.(get|post|put|patch|delete)\(\s*['"](\/api\/admin\/[^'"]+)['"]\s*,/);
          if (routeMatch) {
            const declWindow = lines.slice(i, Math.min(lines.length, i + 4)).join(' ');
            if (!/\brequireAuth\b/.test(declWindow) || !/\brequireAdmin\b/.test(declWindow)) {
              securityFindings.push({
                id: `SEC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
                category: 'route_auth',
                severity: 'high',
                file: rel,
                line: lineNo,
                title: `Admin route check: ${routeMatch[1].toUpperCase()} ${routeMatch[2]}`,
                detail: 'Route declaration does not include both requireAuth and requireAdmin middleware.',
                snippetRedacted: line.trim().slice(0, 160),
                recommendation: 'Verify auth and role checks are enforced on this route before executing handlers.',
              });
            }
          }
        }
      }

      // TODO / FIXME / HACK / PLACEHOLDER markers
      if (todoMarkers.length < 120 && !isScannerSelf) {
        const todoMatch = line.match(/(?:\/\/|\/\*|\*)\s*(TODO|FIXME|HACK|XXX)\b[:\s-]*(.*)/i);
        if (todoMatch) {
          todoMarkers.push({
            file: rel,
            line: lineNo,
            text: `${todoMatch[1].toUpperCase()}: ${(todoMatch[2] || '').trim()}`.slice(0, 140),
          });
        }
      }

      // Removable client console.log sites
      if (isClientSource && consoleLogSites.length < 200) {
        const prev = i > 0 ? lines[i - 1] : '';
        if (isSafeRemovableConsoleLogLine(line, prev)) {
          consoleLogSites.push({
            file: rel,
            line: lineNo,
            text: line.trim().slice(0, 140),
          });
        }
      }

      // Broken local /assets/... string references
      if (brokenLocalAssets.length < 80 && !isScannerSelf) {
        const assetRegex = /['"`](\/assets\/[^'"`${}\s?]+)['"`]/g;
        let am: RegExpExecArray | null;
        while ((am = assetRegex.exec(line)) !== null) {
          const assetPath = am[1];
          if (assetPath.includes('...')) continue;
          const diskPath = path.join(WORKSPACE_ROOT, 'public', assetPath);
          const altDiskPath = path.join(WORKSPACE_ROOT, assetPath);
          if (!fs.existsSync(diskPath) && !fs.existsSync(altDiskPath)) {
            brokenLocalAssets.push({ file: rel, line: lineNo, assetPath });
          }
        }
      }

      // Missing env documentation check (server files only)
      if ((rel === 'server.ts' || rel.startsWith('server') || rel.startsWith('services/')) && !isScannerSelf) {
        const envRegex = /process\.env\.([A-Z][A-Z0-9_]{2,})/g;
        let em: RegExpExecArray | null;
        while ((em = envRegex.exec(line)) !== null) {
          const key = em[1];
          if (
            STANDARD_ENV_IGNORE.has(key) ||
            envExampleKeys.has(key) ||
            missingEnvMap.has(key) ||
            /^(JWT_SECRET|SESSION_SECRET|COOKIE_SECRET|AUTH_SECRET)$/.test(key)
          ) {
            continue;
          }
          missingEnvMap.set(key, { usedIn: rel, line: lineNo });
        }
      }
    }
  }

  // 3. Identify unreferenced source files
  const unreferencedFiles: MaintenanceScanReport['deadCode']['unreferencedFiles'] = [];
  for (const abs of codeFilesAbs) {
    const rel = toRelPosix(abs);
    if (KNOWN_ENTRYPOINTS.has(rel) || KNOWN_ENTRYPOINTS.has(path.basename(rel))) continue;
    if (rel.startsWith('scripts/') || rel.startsWith('tests/') || rel.endsWith('.d.ts')) continue;
    if (rel.includes('.test.') || rel.includes('.spec.')) continue;
    if (!referencedFiles.has(abs)) {
      let lineCount = 0;
      let kb = 0;
      try {
        const raw = fs.readFileSync(abs, 'utf8');
        lineCount = raw.split(/\r?\n/).length;
        kb = Number((Buffer.byteLength(raw, 'utf8') / 1024).toFixed(1));
      } catch {
        continue;
      }
      unreferencedFiles.push({
        file: rel,
        lines: lineCount,
        kb,
        reason: 'No static or dynamic import reference found in scanned codebase.',
      });
    }
  }
  unreferencedFiles.sort((a, b) => b.lines - a.lines);

  // 4. Dependency audit against node_modules
  emitPhase('Auditing package dependencies');
  const depItems: DependencyAuditItem[] = [];
  const suggestedCommands: string[] = [];
  const pkgPath = path.join(WORKSPACE_ROOT, 'package.json');
  let totalDeclared = 0;
  let installedCount = 0;
  let missingCount = 0;
  let unusedCandidateCount = 0;

  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const sections: Array<'dependencies' | 'devDependencies'> = ['dependencies', 'devDependencies'];
      const missingPkgs: string[] = [];

      for (const section of sections) {
        const record = pkg[section] || {};
        for (const [name, declared] of Object.entries(record)) {
          totalDeclared++;
          const depPkgJsonPath = path.join(WORKSPACE_ROOT, 'node_modules', name, 'package.json');
          let installed: string | null = null;
          if (fs.existsSync(depPkgJsonPath)) {
            try {
              const depPkg = JSON.parse(fs.readFileSync(depPkgJsonPath, 'utf8'));
              installed = String(depPkg.version || '');
              installedCount++;
            } catch {
              installed = null;
            }
          }

          let status: DependencyAuditItem['status'] = 'ok';
          let note = 'Installed and referenced';

          if (!installed) {
            status = 'missing';
            missingCount++;
            missingPkgs.push(name);
            note = 'Declared in package.json but not found in node_modules.';
          } else if (
            section === 'dependencies' &&
            !name.startsWith('@types/') &&
            !name.startsWith('@capacitor/') &&
            !name.startsWith('@typescript-eslint/') &&
            !name.startsWith('eslint-') &&
            !TOOLING_PACKAGES_IGNORE.has(name) &&
            !importedPackages.has(name)
          ) {
            status = 'unused_candidate';
            unusedCandidateCount++;
            note = 'No direct import detected in scanned source files (verify before removing).';
          }

          depItems.push({
            name,
            declared: String(declared),
            installed,
            section,
            status,
            note,
          });
        }
      }

      if (missingPkgs.length > 0) {
        suggestedCommands.push(`npm install ${missingPkgs.join(' ')}`);
      }
      depItems.sort((a, b) => {
        const order = { missing: 0, major_behind_hint: 1, unused_candidate: 2, ok: 3 };
        return order[a.status] - order[b.status] || a.name.localeCompare(b.name);
      });
    } catch {
      // ignore invalid package.json
    }
  }

  // 5. Real TypeScript compiler check (never throws out of scan)
  emitPhase('Running TypeScript compiler check');
  let typescript: MaintenanceScanReport['typescript'];
  try {
    typescript = await runTypeScriptCheck();
  } catch (err: any) {
    typescript = {
      executed: false,
      ok: false,
      errorCount: 0,
      warningCount: 0,
      durationMs: 0,
      commandNote: `TypeScript check failed: ${String(err?.message || 'unexpected error')}`.slice(0, 220),
      diagnostics: [],
    };
  }

  // 6. Live runtime snapshot
  emitPhase('Collecting live runtime snapshot');
  const runtime = collectRuntimeSnapshot(callbacks);

  // 7. Missing env list
  const missingEnvDocs = Array.from(missingEnvMap.entries())
    .map(([key, info]) => ({ key, usedIn: info.usedIn, line: info.line }))
    .sort((a, b) => a.key.localeCompare(b.key));

  // 8. Available real safe actions
  const remediations: MaintenanceRemediationItem[] = [
    {
      id: 'prune_client_console_logs',
      title: 'Prune standalone debug console logs',
      description: 'Safely remove single-line console.log() debug calls in components/, services/, and utils/ with diff preview and automatic TypeScript verification.',
      category: 'code_hygiene',
      modifiesFiles: true,
      available: writable && consoleLogSites.length > 0,
      impactCount: consoleLogSites.length,
      requiresBackup: true,
    },
    {
      id: 'sync_env_example',
      title: 'Document missing environment variables',
      description: 'Append referenced server process.env keys missing from .env.example as empty placeholders (never writes secret values).',
      category: 'configuration',
      modifiesFiles: true,
      available: writable && missingEnvDocs.length > 0,
      impactCount: missingEnvDocs.length,
      requiresBackup: true,
    },
    {
      id: 'clear_error_buffer',
      title: 'Clear runtime error buffer',
      description: 'Flush captured in-memory runtime error events after reviewing or resolving them.',
      category: 'runtime',
      modifiesFiles: false,
      available: runtime.capturedErrorCount > 0,
      impactCount: runtime.capturedErrorCount,
      requiresBackup: false,
    },
    {
      id: 'reset_firestore_cooldown',
      title: 'Reset Firestore quota cooldown',
      description: 'Clear the temporary Firestore cooldown timer so the server re-probes database reads immediately.',
      category: 'runtime',
      modifiesFiles: false,
      available: runtime.firestoreCooldownActive,
      impactCount: runtime.firestoreCooldownActive ? 1 : 0,
      requiresBackup: false,
    },
    {
      id: 'refresh_runtime_indexes',
      title: 'Refresh runtime memory & indexes',
      description: 'Invoke a safe GC hint (when available) and verify active server ledger index consistency.',
      category: 'runtime',
      modifiesFiles: false,
      available: true,
      impactCount: 1,
      requiresBackup: false,
    },
  ];

  const highSec = securityFindings.filter((f) => f.severity === 'high').length;
  const medSec = securityFindings.filter((f) => f.severity === 'medium').length;
  const lowSec = securityFindings.filter((f) => f.severity === 'low').length;

  const criticalIssues = typescript.errorCount + highSec + brokenLocalAssets.length;
  const warnings = medSec + unreferencedFiles.length + missingCount + runtime.capturedErrorCount;
  const infoItems = lowSec + todoMarkers.length + consoleLogSites.length + missingEnvDocs.length + unusedCandidateCount;

  const healthLabel: MaintenanceScanReport['summary']['healthLabel'] =
    criticalIssues > 0 ? 'Action required' : warnings > 0 ? 'Attention needed' : 'Healthy';

  largestFiles.sort((a, b) => b.lines - a.lines);

  const report: MaintenanceScanReport = {
    reportId,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    workspaceWritable: writable,
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    codebaseStats: {
      totalFiles: allFiles.length,
      codeFiles: codeFilesAbs.length,
      totalLines,
      totalBytes,
      byExtension,
      largestFiles: largestFiles.slice(0, 12),
    },
    typescript,
    security: {
      findingsCount: securityFindings.length,
      highCount: highSec,
      mediumCount: medSec,
      lowCount: lowSec,
      findings: securityFindings,
    },
    deadCode: {
      unreferencedFiles,
      todoMarkers,
      consoleLogSites,
      brokenLocalAssets,
      missingEnvDocs,
      duplicateAssetOrTempFiles,
    },
    dependencies: {
      totalDeclared,
      installedCount,
      missingCount,
      unusedCandidateCount,
      items: depItems,
      suggestedCommands,
    },
    runtime,
    remediations,
    summary: {
      criticalIssues,
      warnings,
      infoItems,
      healthLabel,
    },
  };

  const summary: MaintenanceScanSummary = {
    reportId,
    scannedAt: report.scannedAt,
    durationMs: report.durationMs,
    totalFiles: report.codebaseStats.totalFiles,
    totalLines: report.codebaseStats.totalLines,
    tsErrors: report.typescript.errorCount,
    securityHigh: report.security.highCount,
    securityTotal: report.security.findingsCount,
    unreferencedFiles: report.deadCode.unreferencedFiles.length,
    brokenAssets: report.deadCode.brokenLocalAssets.length,
    missingEnvDocs: report.deadCode.missingEnvDocs.length,
    consoleLogSites: report.deadCode.consoleLogSites.length,
    runtimeErrors: report.runtime.capturedErrorCount,
    healthLabel,
    triggeredBy,
  };

  return { report, summary };
}

export function previewSafeFix(actionId: SafeFixActionId): FixPreviewResult {
  const writable = checkWorkspaceWritable();

  if (actionId === 'prune_client_console_logs') {
    const diffs = buildFixCandidatesForConsoleLogs();
    const totalChanges = diffs.reduce((s, d) => s + d.removedCount, 0);
    return {
      actionId,
      title: 'Prune standalone debug console logs',
      description: 'Removes safe single-line console.log() debug lines from client source files, backs up every modified file, and re-runs tsc --noEmit with automatic rollback on any compile error.',
      writable,
      modifiesFiles: true,
      fileCount: diffs.length,
      totalChanges,
      diffs,
      warning: writable ? undefined : 'Workspace is read-only in this runtime; preview only.',
    };
  }

  if (actionId === 'sync_env_example') {
    const missing = findMissingEnvKeysFromScan();
    const envPath = path.join(WORKSPACE_ROOT, '.env.example');
    const existingLines = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/).length : 0;
    const diffs: FixFileDiff[] =
      missing.length > 0
        ? [
            {
              file: '.env.example',
              removedCount: 0,
              addedCount: missing.length,
              preview: missing.map((m, idx) => ({
                type: 'add' as const,
                line: existingLines + idx + 2,
                text: `${m.key}=`,
              })),
            },
          ]
        : [];
    return {
      actionId,
      title: 'Document missing environment variables',
      description: 'Appends empty placeholder entries to .env.example for server process.env keys discovered in source code. Never writes secret values.',
      writable,
      modifiesFiles: true,
      fileCount: diffs.length,
      totalChanges: missing.length,
      diffs,
      warning: writable ? undefined : 'Workspace is read-only in this runtime; preview only.',
    };
  }

  const runtimeDescriptions: Record<string, { title: string; description: string }> = {
    clear_error_buffer: {
      title: 'Clear runtime error buffer',
      description: 'Flushes in-memory runtime error events immediately without altering source files.',
    },
    reset_firestore_cooldown: {
      title: 'Reset Firestore quota cooldown',
      description: 'Clears the active Firestore quota backoff window so the server retries Firestore on the next operation.',
    },
    refresh_runtime_indexes: {
      title: 'Refresh runtime memory & indexes',
      description: 'Runs an optional garbage-collection hint and refreshes in-memory server index checks.',
    },
  };

  const info = runtimeDescriptions[actionId] || { title: actionId, description: 'Runtime maintenance action.' };
  return {
    actionId,
    title: info.title,
    description: info.description,
    writable: true,
    modifiesFiles: false,
    fileCount: 0,
    totalChanges: 1,
    diffs: [],
  };
}

function ensureBackupDir(): void {
  if (!fs.existsSync(BACKUP_ROOT)) {
    fs.mkdirSync(BACKUP_ROOT, { recursive: true });
  }
}

function writeBackupSnapshot(
  record: MaintenanceBackupRecord,
  originalContents: Map<string, string | null>
): void {
  ensureBackupDir();
  const snapDir = path.join(BACKUP_ROOT, record.backupId);
  if (!isInsideRoot(snapDir, BACKUP_ROOT)) {
    throw new Error('Invalid backup directory path.');
  }
  fs.mkdirSync(snapDir, { recursive: true });

  const entries: Array<{ file: string; existed: boolean; blobName: string }> = [];
  let idx = 0;
  for (const [relFile, content] of originalContents.entries()) {
    const blobName = `file_${idx++}.bak`;
    if (content !== null) {
      fs.writeFileSync(path.join(snapDir, blobName), content, 'utf8');
    }
    entries.push({ file: relFile, existed: content !== null, blobName });
  }

  fs.writeFileSync(
    path.join(snapDir, 'manifest.json'),
    JSON.stringify({ record, entries }, null, 2),
    'utf8'
  );
}

function restoreBackupFiles(backupId: string): { restoredFiles: string[]; record: MaintenanceBackupRecord } {
  const safeId = String(backupId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const snapDir = path.resolve(BACKUP_ROOT, safeId);
  if (!isInsideRoot(snapDir, BACKUP_ROOT) || !fs.existsSync(snapDir)) {
    throw new Error('Backup snapshot not found.');
  }

  const manifestPath = path.join(snapDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
    record: MaintenanceBackupRecord;
    entries: Array<{ file: string; existed: boolean; blobName: string }>;
  };

  const restoredFiles: string[] = [];
  for (const entry of manifest.entries) {
    const dest = path.resolve(WORKSPACE_ROOT, entry.file);
    if (!isInsideRoot(dest, WORKSPACE_ROOT)) continue;
    if (!entry.existed) {
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
    } else {
      const blobPath = path.resolve(snapDir, entry.blobName);
      if (!isInsideRoot(blobPath, snapDir) || !fs.existsSync(blobPath)) continue;
      const original = fs.readFileSync(blobPath, 'utf8');
      fs.writeFileSync(dest, original, 'utf8');
    }
    restoredFiles.push(entry.file);
  }

  manifest.record.rolledBack = true;
  manifest.record.rolledBackAt = new Date().toISOString();
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  return { restoredFiles, record: manifest.record };
}

export function listMaintenanceBackups(): MaintenanceBackupRecord[] {
  if (!fs.existsSync(BACKUP_ROOT)) return [];
  const results: MaintenanceBackupRecord[] = [];
  try {
    for (const entry of fs.readdirSync(BACKUP_ROOT, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(BACKUP_ROOT, entry.name, 'manifest.json');
      if (!fs.existsSync(manifestPath)) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (parsed?.record?.backupId) {
          results.push(parsed.record);
        }
      } catch {
        // skip corrupted manifest
      }
    }
  } catch {
    return [];
  }
  return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 30);
}

export async function applySafeFix(
  actionId: SafeFixActionId,
  triggeredBy: string,
  callbacks: RuntimeCallbacks
): Promise<{
  success: boolean;
  applied: boolean;
  rolledBack: boolean;
  message: string;
  changedFiles: string[];
  totalChanges: number;
  backup?: MaintenanceBackupRecord;
  tscCheck?: MaintenanceScanReport['typescript'];
}> {
  if (actionId === 'clear_error_buffer') {
    const cleared = callbacks.clearErrorBuffer();
    return {
      success: true,
      applied: true,
      rolledBack: false,
      message: `Cleared ${cleared} captured runtime error event${cleared === 1 ? '' : 's'}.`,
      changedFiles: [],
      totalChanges: cleared,
    };
  }

  if (actionId === 'reset_firestore_cooldown') {
    const wasActive = callbacks.resetFirestoreCooldown();
    return {
      success: true,
      applied: true,
      rolledBack: false,
      message: wasActive
        ? 'Firestore quota cooldown timer cleared. Next request will re-probe Firestore.'
        : 'Firestore quota cooldown was not active.',
      changedFiles: [],
      totalChanges: wasActive ? 1 : 0,
    };
  }

  if (actionId === 'refresh_runtime_indexes') {
    const res = callbacks.refreshRuntimeIndexes();
    return {
      success: true,
      applied: res.ok,
      rolledBack: false,
      message: res.detail,
      changedFiles: [],
      totalChanges: 1,
    };
  }

  if (!checkWorkspaceWritable()) {
    return {
      success: false,
      applied: false,
      rolledBack: false,
      message: 'This runtime filesystem is read-only. Source edits can only be applied in a writable development environment.',
      changedFiles: [],
      totalChanges: 0,
    };
  }

  const backupId = `BKP-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const originals = new Map<string, string | null>();
  const changedFiles: string[] = [];
  let totalChanges = 0;
  let title = '';

  if (actionId === 'prune_client_console_logs') {
    title = 'Prune standalone debug console logs';
    const candidates = buildFixCandidatesForConsoleLogs();
    if (candidates.length === 0) {
      return {
        success: true,
        applied: false,
        rolledBack: false,
        message: 'No safe standalone console.log() lines were found to remove.',
        changedFiles: [],
        totalChanges: 0,
      };
    }

    for (const c of candidates) {
      const abs = path.resolve(WORKSPACE_ROOT, c.file);
      if (!isInsideRoot(abs, WORKSPACE_ROOT) || !fs.existsSync(abs)) continue;
      const original = fs.readFileSync(abs, 'utf8');
      const eol = original.includes('\r\n') ? '\r\n' : '\n';
      const lines = original.split(/\r?\n/);
      const kept: string[] = [];
      let fileRemoved = 0;
      for (let i = 0; i < lines.length; i++) {
        const prev = i > 0 ? lines[i - 1] : '';
        if (isSafeRemovableConsoleLogLine(lines[i], prev)) {
          fileRemoved++;
        } else {
          kept.push(lines[i]);
        }
      }
      if (fileRemoved > 0) {
        originals.set(c.file, original);
        fs.writeFileSync(abs, kept.join(eol), 'utf8');
        changedFiles.push(c.file);
        totalChanges += fileRemoved;
      }
    }
  } else if (actionId === 'sync_env_example') {
    title = 'Document missing environment variables';
    const missing = findMissingEnvKeysFromScan();
    if (missing.length === 0) {
      return {
        success: true,
        applied: false,
        rolledBack: false,
        message: 'All detected server environment variables are already listed in .env.example.',
        changedFiles: [],
        totalChanges: 0,
      };
    }

    const envPath = path.resolve(WORKSPACE_ROOT, '.env.example');
    if (!isInsideRoot(envPath, WORKSPACE_ROOT)) {
      throw new Error('Invalid .env.example path.');
    }
    const existed = fs.existsSync(envPath);
    const original = existed ? fs.readFileSync(envPath, 'utf8') : null;
    originals.set('.env.example', original);

    const addition = `\n# Auto-documented by Maintenance Center (empty placeholders only)\n${missing
      .map((m) => `${m.key}=`)
      .join('\n')}\n`;
    fs.writeFileSync(envPath, `${(original || '').replace(/\s*$/, '\n')}${addition}`, 'utf8');
    changedFiles.push('.env.example');
    totalChanges = missing.length;
  } else {
    return {
      success: false,
      applied: false,
      rolledBack: false,
      message: 'Unsupported maintenance fix action.',
      changedFiles: [],
      totalChanges: 0,
    };
  }

  const backupRecord: MaintenanceBackupRecord = {
    backupId,
    actionId,
    title,
    createdAt: new Date().toISOString(),
    createdBy: triggeredBy,
    files: changedFiles,
    totalChanges,
    tscVerified: false,
    rolledBack: false,
  };
  writeBackupSnapshot(backupRecord, originals);

  // Immediately verify TypeScript compilation after any code edit
  const tscCheck = actionId === 'prune_client_console_logs' ? await runTypeScriptCheck() : undefined;
  if (tscCheck && tscCheck.executed && !tscCheck.ok) {
    restoreBackupFiles(backupId);
    return {
      success: false,
      applied: false,
      rolledBack: true,
      message: `Patch introduced ${tscCheck.errorCount} TypeScript error(s) and was automatically rolled back from backup ${backupId}.`,
      changedFiles,
      totalChanges: 0,
      backup: { ...backupRecord, rolledBack: true, rolledBackAt: new Date().toISOString() },
      tscCheck,
    };
  }

  backupRecord.tscVerified = Boolean(!tscCheck || tscCheck.ok);
  const manifestPath = path.join(BACKUP_ROOT, backupId, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.record = backupRecord;
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  }

  return {
    success: true,
    applied: true,
    rolledBack: false,
    message: `Applied ${totalChanges} change(s) across ${changedFiles.length} file(s). Backup saved as ${backupId}${tscCheck?.ok ? ' and verified cleanly with tsc --noEmit.' : '.'}`,
    changedFiles,
    totalChanges,
    backup: backupRecord,
    tscCheck,
  };
}

export async function rollbackMaintenanceBackup(backupId: string): Promise<{
  success: boolean;
  message: string;
  restoredFiles: string[];
  tscCheck?: MaintenanceScanReport['typescript'];
}> {
  if (!checkWorkspaceWritable()) {
    return {
      success: false,
      message: 'Workspace is read-only; rollback unavailable in this runtime.',
      restoredFiles: [],
    };
  }
  const { restoredFiles } = restoreBackupFiles(backupId);
  const tscCheck = restoredFiles.some((f) => CODE_EXTS.has(path.extname(f).toLowerCase()))
    ? await runTypeScriptCheck()
    : undefined;
  return {
    success: true,
    message: `Restored ${restoredFiles.length} file(s) from ${backupId}${tscCheck?.ok ? ' and verified cleanly with tsc --noEmit.' : '.'}`,
    restoredFiles,
    tscCheck,
  };
}

export function formatReportAsMarkdown(report: MaintenanceScanReport): string {
  const lines: string[] = [
    `# First Pacific Bank — Maintenance & Code Health Report`,
    ``,
    `- **Report ID:** ${report.reportId}`,
    `- **Scanned At:** ${report.scannedAt}`,
    `- **Duration:** ${report.durationMs} ms`,
    `- **Status:** ${report.summary.healthLabel}`,
    `- **Files Scanned:** ${report.codebaseStats.totalFiles} (${report.codebaseStats.codeFiles} code files, ${report.codebaseStats.totalLines.toLocaleString()} lines)`,
    `- **TypeScript:** ${report.typescript.executed ? (report.typescript.ok ? 'Passed (0 errors)' : `${report.typescript.errorCount} error(s)`) : report.typescript.commandNote}`,
    `- **Security Findings:** ${report.security.findingsCount} (${report.security.highCount} high, ${report.security.mediumCount} medium, ${report.security.lowCount} low)`,
    `- **Unreferenced Files:** ${report.deadCode.unreferencedFiles.length}`,
    `- **Broken Local Assets:** ${report.deadCode.brokenLocalAssets.length}`,
    `- **Missing Env Docs:** ${report.deadCode.missingEnvDocs.length}`,
    `- **Runtime Errors Buffered:** ${report.runtime.capturedErrorCount}`,
    ``,
  ];

  if (report.typescript.diagnostics.length > 0) {
    lines.push(`## TypeScript Diagnostics`);
    for (const d of report.typescript.diagnostics) {
      lines.push(`- \`${d.file}:${d.line}:${d.column}\` **${d.code}** — ${d.message}`);
    }
    lines.push(``);
  }

  if (report.security.findings.length > 0) {
    lines.push(`## Security Findings`);
    for (const f of report.security.findings) {
      lines.push(`- [${f.severity.toUpperCase()}] \`${f.file}:${f.line}\` — **${f.title}**: ${f.detail}`);
    }
    lines.push(``);
  }

  if (report.deadCode.unreferencedFiles.length > 0) {
    lines.push(`## Potentially Unreferenced Files`);
    for (const u of report.deadCode.unreferencedFiles) {
      lines.push(`- \`${u.file}\` (${u.lines} lines, ${u.kb} KB)`);
    }
    lines.push(``);
  }

  if (report.dependencies.suggestedCommands.length > 0) {
    lines.push(`## Suggested Dependency Commands`);
    for (const cmd of report.dependencies.suggestedCommands) {
      lines.push(`- \`${cmd}\``);
    }
    lines.push(``);
  }

  return lines.join('\n');
}
