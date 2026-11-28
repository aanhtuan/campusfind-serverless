import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/check-build-env.mjs', import.meta.url));
const fixture = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://ci-fixture.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ci_fixture_only',
  NEXT_PUBLIC_SITE_URL: 'http://localhost:3100',
};

function check(overrides, productionFile) {
  const cwd = mkdtempSync(join(tmpdir(), 'campusfind-build-env-'));
  const env = { ...process.env };
  for (const key of Object.keys(fixture)) delete env[key];
  Object.assign(env, overrides);
  try {
    if (productionFile) writeFileSync(join(cwd, '.env.production'), productionFile);
    return spawnSync(process.execPath, ['--experimental-strip-types', script], { cwd, env, encoding: 'utf8' });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test('build refuses missing trusted site URL even under a development shell', () => {
  const { NEXT_PUBLIC_SITE_URL: omitted, ...withoutOrigin } = fixture;
  void omitted;
  const result = check({ ...withoutOrigin, NODE_ENV: 'development' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Set NEXT_PUBLIC_SITE_URL/);
});

test('build accepts complete offline fixture configuration without a network request', () => {
  const result = check(fixture);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /PASS/);
});

test('build rejects a secret Supabase key without printing its value', () => {
  const secret = 'sb_secret_must_not_appear_in_logs';
  const result = check({ ...fixture, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: secret });
  assert.equal(result.status, 1);
  assert.ok(!`${result.stdout}${result.stderr}`.includes(secret));
});

test('build loads production env files and lets explicit process values take precedence', () => {
  const productionFile = Object.entries(fixture).map(([key, value]) => `${key}=${value}`).join('\n');
  const result = check({}, productionFile);
  assert.equal(result.status, 0, result.stderr);
  const overridden = check({ NEXT_PUBLIC_SITE_URL: 'invalid-origin' }, productionFile);
  assert.equal(overridden.status, 1);
  assert.match(overridden.stderr, /Set NEXT_PUBLIC_SITE_URL/);
});
