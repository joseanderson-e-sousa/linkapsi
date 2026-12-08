import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { ASSET_BUCKET, assetPath, ownsAsset, type AssetKind } from "../domain/assets";
import { prepareImage } from "../domain/prepare-image";

export async function storeImage(client: SupabaseClient, owner: string, kind: AssetKind, bytes: Uint8Array, mime: string) {
  const normalized = await prepareImage(bytes, mime);
  const path = assetPath(owner, kind, randomUUID(), "image/webp");
  const { error } = await client.storage.from(ASSET_BUCKET).upload(path, normalized, { contentType: "image/webp", upsert: false });
  if (error) throw new Error("Não foi possível armazenar a imagem.");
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
