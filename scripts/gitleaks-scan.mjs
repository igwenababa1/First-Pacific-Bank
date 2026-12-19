import fs from 'fs';
import path from 'path';

const WORKSPACE_ROOT = path.resolve(process.cwd());
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.vite', 'android', 'public', '.aistudio']);
const SKIP_FILES = new Set([
  'package-lock.json',
  'bun.lock',
  'gitleaks-scan.mjs',
  'productionToolkitService.ts',
  '.gitleaks.toml',
  'firebase-applet-config.json',
]);
const ALLOWED_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.yml', '.yaml', '.toml', '.env', '.example']);

const RULES = [
  { id: 'stripe-secret-key', severity: 'CRITICAL', regex: /\b(?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{16,}\b/g },
  { id: 'google-api-key', severity: 'HIGH', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g },
  { id: 'github-pat', severity: 'CRITICAL', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{30,}\b/g },
  { id: 'github-fine-grained-pat', severity: 'CRITICAL', regex: /\bgithub_pat_[0-9A-Za-z_]{40,}\b/g },
  { id: 'aws-access-key', severity: 'CRITICAL', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: 'private-key-header', severity: 'CRITICAL', regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g },
  { id: 'postgres-credentials', severity: 'HIGH', regex: /postgres(?:ql)?:\/\/[^:\s'"`]+:[^@\s'"`]{6,}@[^\s'"`]+/gi },
];

const findings = [];
let scannedFiles = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const resolved = path.resolve(dir, entry.name);
    if (!resolved.startsWith(WORKSPACE_ROOT + path.sep)) continue;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(resolved);
      continue;
    }
    if (!entry.isFile() || SKIP_FILES.has(entry.name)) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!ALLOWED_EXT.has(ext) && !entry.name.startsWith('.env')) continue;
    const stat = fs.statSync(resolved);
    if (stat.size > 512 * 1024) continue;
    scannedFiles++;
    const rel = path.relative(WORKSPACE_ROOT, resolved).replace(/\\/g, '/');
    const lines = fs.readFileSync(resolved, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        let m;
        while ((m = rule.regex.exec(lines[i])) !== null) {
          const preview = m[0].length > 8 ? `${m[0].slice(0, 4)}••••••••` : '••••••••';
          findings.push({ ruleId: rule.id, severity: rule.severity, file: rel, line: i + 1, preview });
        }
      }
    }
  }
}

walk(WORKSPACE_ROOT);

console.log(`[GITLEAKS] Scanned ${scannedFiles} source/config files.`);
if (findings.length > 0) {
  console.error(`[GITLEAKS] Detected ${findings.length} potential exposed secret(s):`);
  for (const f of findings) {
    console.error(`  - [${f.severity}] ${f.ruleId} at ${f.file}:${f.line} (${f.preview})`);
  }
  process.exit(1);
}

console.log('[GITLEAKS] Zero exposed secrets detected.');
