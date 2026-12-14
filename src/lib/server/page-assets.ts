import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID, createHash } from "node:crypto";
import { ASSET_BUCKET, MAX_UPLOAD_BYTES, assetPath, ownsAsset, type AssetKind } from "../domain/assets";
import { prepareImage, type ImageCrop } from "../domain/prepare-image";

export async function storeImage(client: SupabaseClient, owner: string, kind: AssetKind, bytes: Uint8Array, mime: string, crop?: ImageCrop) {
  const normalized = await prepareImage(bytes, mime, crop);
  if (normalized.length > MAX_UPLOAD_BYTES) throw new Error('Imagem processada excede 4 MiB. Reduza as dimensões e tente novamente.');
  const path = assetPath(owner, kind, randomUUID(), "image/webp");
  const { error } = await client.storage.from(ASSET_BUCKET).upload(path, normalized, { contentType: "image/webp", upsert: false });
  if (error) {
    console.error("[LINKAPSI STORAGE ERROR]", {
      category: /signature/i.test(error.message) ? 'signature' : /jwt|token|expired/i.test(error.message) ? 'credential' : /permission|policy|unauthorized/i.test(error.message) ? 'authorization' : 'storage',
    });
    throw new Error("Não foi possível armazenar a imagem.");
  }
  const { error: attestationError } = await client.rpc('attest_page_asset', {
    asset_path: path, asset_owner: owner, asset_kind: kind,
    digest: createHash('sha256').update(normalized).digest('hex'),
  });
  if (attestationError) {
    console.error("[LINKAPSI ATTESTATION ERROR]", {
      category: attestationError.code === '42501' ? 'authorization' : 'attestation',
    });
    throw new Error('Não foi possível verificar a imagem. Tente novamente.');
  }
  return path;
}

// Revalidate even objects uploaded directly through Storage. Never overwrite.
// Conditional update detects another editor changing image selection meanwhile.
export async function normalizeDraftAssets(client: SupabaseClient, owner: string,
  profile: { id: string; photo_path: string | null; logo_path: string | null }) {
  for (const kind of ["photo", "logo"] as const) {
    const field = `${kind}_path` as const;
    const oldPath = profile[field];
    if (!oldPath) continue;
    if (!ownsAsset(oldPath, owner)) throw new Error("Imagem inválida.");
    const { data, error } = await client.storage.from(ASSET_BUCKET).download(oldPath);
    if (error || !data) throw new Error("Imagem indisponível.");
    const path = await storeImage(client, owner, kind, new Uint8Array(await data.arrayBuffer()), data.type);
    const { data: updated, error: updateError } = await client.from("profiles").update({ [field]: path })
      .eq("id", profile.id).eq("user_id", owner).eq(field, oldPath).select("id").single();
    if (updateError || !updated) throw new Error("Imagem alterada em outra sessão. Tente novamente.");
  }
}
