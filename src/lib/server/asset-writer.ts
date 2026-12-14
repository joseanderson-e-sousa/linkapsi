import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from '../supabase/env';

// Native Supabase secret key. This module is server-only and is never imported
// by client components. The caller must authenticate the user and validate
// ownership before requesting this narrowly-scoped storage client.
export function createAssetWriter() {
  const { url } = getSupabaseEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey || !/^sb_secret_[A-Za-z0-9_-]+$/.test(secretKey)) {
    throw new Error('Upload não configurado.');
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function assetWriterConfigured() {
  return Boolean(process.env.SUPABASE_SECRET_KEY && /^sb_secret_[A-Za-z0-9_-]+$/.test(process.env.SUPABASE_SECRET_KEY));
}
