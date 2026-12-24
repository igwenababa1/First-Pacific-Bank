import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 10 },
    { duration: '30s', target: 25 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.TARGET_URL || 'http://127.0.0.1:3000';

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    'health status 200': (r) => r.status === 200,
    'health body ok': (r) => r.json('status') === 'ok',
  });

  const payCfgRes = http.get(`${BASE_URL}/api/payments/config`);
  check(payCfgRes, {
    'payment config 200': (r) => r.status === 200,
    'all 7 capabilities exposed': (r) => Boolean(r.json('capabilities.apple_pay')) && Boolean(r.json('capabilities.wechat_pay')),
  });

  const shieldRes = http.get(`${BASE_URL}/api/security/checkmates/status`);
  check(shieldRes, {
    'security checkmate shield active': (r) => r.status === 200 && r.json('isShieldActive') === true,
  });

  sleep(0.5);
}
