import assert from 'node:assert/strict';

const base = new URL(process.argv[2] ?? 'https://campusfind-serverless-3btc.vercel.app');
const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
assert.ok(
  (base.protocol === 'https:' && base.hostname === 'campusfind-serverless-3btc.vercel.app' && !base.port) ||
  (loopback && base.protocol === 'http:'),
  'Only the canonical production site or HTTP loopback is allowed',
);
assert.ok(!base.username && !base.password && !base.search && !base.hash && base.pathname === '/', 'Use a bare origin');

async function read(path) {
  return fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(20000) });
}

const checks = [
  ...['/', '/items', '/login', '/register', '/verify-email'].map(path => [path, async () => {
    const response = await read(path);
    assert.equal(response.status, 200, 'Expected an application page');
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await response.text(), /CampusFind/, 'Expected CampusFind HTML, not a hosting login or error page');
  }]),
  ...['/dashboard', '/items/new', '/my-reports', '/my-claims', '/incoming-claims', '/admin'].map(path => [path, async () => {
    const response = await read(`${path}?page=2`);
    assert.equal(response.status, 307, 'Anonymous protected route must redirect to login');
    const destination = new URL(response.headers.get('location'), base);
    assert.equal(destination.origin, base.origin, 'Login must stay on the trusted application origin');
    assert.equal(destination.pathname, '/login');
    assert.equal(destination.searchParams.get('next'), `${path}?page=2`);
    assert.match(response.headers.get('cache-control') ?? '', /private.*no-store/);
    await response.body?.cancel();
  }]),
  ['/auth/validation', async () => {
    const response = await read('/auth/validation');
    assert.equal(response.status, 404, 'Internal validation page must not be published');
    await response.body?.cancel();
  }],
];

let failures = 0;
for (const [path, check] of checks) {
  try {
    await check();
    console.log(`PASS ${path}`);
  } catch (error) {
    failures++;
    console.error(`FAIL ${path}: ${error.message}`);
  }
}
console.log(`${checks.length - failures}/${checks.length} anonymous HTTP checks passed. Authenticated flows and email delivery are separate acceptance checks.`);
if (failures) process.exitCode = 1;
