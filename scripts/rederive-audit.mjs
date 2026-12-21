import fs from 'fs';
import path from 'path';

// Rederive Architecture & Requirement-to-Gap Mapper (inspired by github.com/EricJujianZou/rederive)
const ROOT = path.resolve(process.cwd());

function countMatching(dir, ext) {
  try {
    return fs.readdirSync(path.resolve(ROOT, dir)).filter((f) => f.endsWith(ext)).length;
  } catch {
    return 0;
  }
}

const serverCode = fs.readFileSync(path.resolve(ROOT, 'server.ts'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'package.json'), 'utf8'));

const pillars = [
  {
    name: 'Core Banking & Ledger Locks',
    files: ['server.ts', 'services/authSession.ts', 'components/CardManagement.tsx'],
    status: fs.existsSync(path.resolve(ROOT, 'server.ts')) ? 'UNDERSTOOD' : 'GAP',
  },
  {
    name: '7 Official Payment SDKs',
    files: ['components/OfficialPaymentLogos.tsx', 'services/paymentSdks.ts', 'components/OfficialPaymentHub.tsx'],
    status: fs.existsSync(path.resolve(ROOT, 'components/OfficialPaymentHub.tsx')) ? 'UNDERSTOOD' : 'GAP',
  },
  {
    name: 'Sentry + Grafana Telemetry',
    files: ['services/sentryClient.ts', 'services/productionToolkitService.ts'],
    status: pkg.dependencies['@sentry/node'] && pkg.dependencies['prom-client'] ? 'AI-BUILT' : 'GAP',
  },
  {
    name: 'k6 + Gitleaks + OWASP ZAP CI',
    files: ['.gitleaks.toml', 'scripts/gitleaks-scan.mjs', 'tests/k6/load-test.js', 'security/zap-rules.tsv'],
    status: fs.existsSync(path.resolve(ROOT, 'tests/k6/load-test.js')) ? 'AI-BUILT' : 'GAP',
  },
];

const routesCount = (serverCode.match(/app\.(get|post|put|patch|delete)\(\s*["']\/api\//g) || []).length;
console.log('[REDERIVE] Codebase Verification Summary (github.com/EricJujianZou/rederive)');
console.log(`  Components: ${countMatching('components', '.tsx')} | Services: ${countMatching('services', '.ts')} | API Routes: ${routesCount}`);
for (const p of pillars) {
  const missing = p.files.filter((f) => !fs.existsSync(path.resolve(ROOT, f)));
  console.log(`  - [${missing.length ? 'GAP' : p.status}] ${p.name} (${p.files.length - missing.length}/${p.files.length} files verified)`);
  if (missing.length) {
    console.error(`    Missing: ${missing.join(', ')}`);
    process.exitCode = 1;
  }
}
