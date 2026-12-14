import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from '../supabase/env';

// Dedicated, expiring JWT with role linkapsi_asset_writer. Never service_role.
// Provisioned manually after Storage/Auth staging verification; never sent to UI.
export function createAssetWriter() {
  const { url, publishableKey } = getSupabaseEnv();
  const token = process.env.LINKAPSI_ASSET_WRITER_TOKEN;
  if (!token) throw new Error('Upload não configurado.');
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
  if (claims.role !== 'linkapsi_asset_writer' || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now()) throw new Error('Credencial de upload inválida.');
  return createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
}

// Configuration check only: real gateway permissions still require staging QA.
export function assetWriterConfigured() {
  try { createAssetWriter(); return true; } catch { return false; }
}
