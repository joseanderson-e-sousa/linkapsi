import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { mutationsPaused, snapshotsEnabled, uploadsEnabled } from "@/lib/release";
import { ASSET_BUCKET, MAX_ASSET_BYTES, MAX_UPLOAD_BYTES, ownsAsset } from "@/lib/domain/assets";
import { prepareImage } from "@/lib/domain/prepare-image";
import { storeImage } from "@/lib/server/page-assets";
import { createAssetWriter, assetWriterConfigured } from '@/lib/server/asset-writer';

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const fail = (status: number) => new Response(null, { status, headers });

export async function GET(request: Request) {
  if (!snapshotsEnabled()) return fail(404);
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!ownsAsset(path, path.split("/")[0])) return fail(404);
  try {
    // Cookie-free client: RLS permits only currently published references.
    const draft = new URL(request.url).searchParams.get('draft') === 'true';
    let client = createPublicClient();
    if (draft) {
      client = await createClient();
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user || !ownsAsset(path, user.id)) return fail(404);
    }
    const { data, error } = await client.storage.from(ASSET_BUCKET).download(path);
    if (error || !data || data.size > MAX_ASSET_BYTES) return fail(404);
    const bytes = await prepareImage(new Uint8Array(await data.arrayBuffer()), data.type);
    return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch { return fail(404); }
}

export async function POST(request: Request) {
  if (!uploadsEnabled() || !snapshotsEnabled() || mutationsPaused()) return fail(503);
  // Cookie-authenticated route handlers need their own CSRF protection.
  // Reverse proxies may expose an internal request URL. Only the configured
  // canonical origin is trusted; never trust forwarded Host supplied by clients.
  const origin = process.env.LINKAPSI_SITE_URL ? new URL(process.env.LINKAPSI_SITE_URL).origin : new URL(request.url).origin;
  if (request.headers.get("origin") !== origin) return fail(403);
  try {
    const client = await createClient();
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return fail(401);
    if (!assetWriterConfigured()) return fail(503);
    const kind = new URL(request.url).searchParams.get("kind");
    if (kind !== "photo" && kind !== "logo") return fail(400);
    // Raw binary body; bounded streaming also handles absent/false Content-Length.
    const reader = request.body?.getReader();
    if (!reader) return fail(400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_UPLOAD_BYTES) { await reader.cancel(); return fail(413); }
      chunks.push(value);
    }
    const path = await storeImage(createAssetWriter(), user.id, kind, Buffer.concat(chunks),
      request.headers.get("content-type") ?? "", new URL(request.url).searchParams.has('crop') ? JSON.parse(new URL(request.url).searchParams.get('crop')!) : undefined);
    // Selection is saved by the revision-checked editor RPC, never by upload.
    return Response.json({ path }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    // Fixed, non-sensitive messages only. Never return upstream errors or tokens.
    if (message === 'Não foi possível armazenar a imagem.' || message === 'Não foi possível verificar a imagem. Tente novamente.') {
      return Response.json({ error: `${message} Contate o suporte se persistir.` }, { status: 502, headers });
    }
    return fail(400);
  }
}
