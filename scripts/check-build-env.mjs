import nextEnv from '@next/env';
import { getPublicSupabaseConfig } from '../src/lib/supabase/config.ts';
import { getAppOrigin } from '../src/features/auth/navigation.ts';

// Match `next build` environment loading and reject missing configuration
// before producing an artifact whose protected routes would return HTTP 503.
process.env.NODE_ENV = 'production';
nextEnv.loadEnvConfig(process.cwd(), false);

try {
  getPublicSupabaseConfig();
  getAppOrigin();
  console.log('PASS: production Supabase public configuration and trusted site origin');
} catch (error) {
  console.error(`FAIL: ${error instanceof Error ? error.message : 'Invalid build environment'}`);
  process.exitCode = 1;
}
