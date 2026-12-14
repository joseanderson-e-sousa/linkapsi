export const ASSET_BUCKET = "page-assets";
export const MAX_ASSET_BYTES = 5 * 1024 * 1024;
// Keep new uploads below the standard hosting request/response payload ceiling.
// Existing stored objects retain the original validation limit.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type AssetKind = "photo" | "logo";
export type AssetMime = "image/jpeg" | "image/png" | "image/webp";

// Preliminary signature check. Upload integration must call prepareImage, which
// also decodes, enforces dimensions and removes metadata before sending bytes.
export function validateAsset(bytes: Uint8Array, mime: string): AssetMime {
  if (!bytes.length || bytes.length > MAX_ASSET_BYTES) throw new Error("Imagem deve ter até 5 MiB.");
  const starts = (...signature: number[]) => signature.every((value, index) => bytes[index] === value);
  const valid = mime === "image/jpeg" ? starts(0xff, 0xd8, 0xff) :
    mime === "image/png" ? starts(137, 80, 78, 71, 13, 10, 26, 10) :
    mime === "image/webp" && starts(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!valid) throw new Error("Use uma imagem JPEG, PNG ou WebP válida.");
  return mime as AssetMime;
}

export function assetPath(ownerId: string, kind: AssetKind, objectId: string, mime: AssetMime): string {
  if (!uuid.test(ownerId) || !uuid.test(objectId) || !["photo", "logo"].includes(kind)) throw new Error("Caminho inválido.");
  const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[mime];
  if (!extension) throw new Error("Formato inválido.");
  return `${ownerId.toLowerCase()}/${kind}/${objectId.toLowerCase()}.${extension}`;
}

export function ownsAsset(path: string, ownerId: string): boolean {
  return uuid.test(ownerId) && path.startsWith(`${ownerId.toLowerCase()}/`) &&
    /^[0-9a-f-]{36}\/(photo|logo)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/.test(path);
}
