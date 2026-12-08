// Node/server only; do not import into Client Components.
import sharp from "sharp";
import { validateAsset, MAX_ASSET_BYTES } from "./assets";

export async function prepareImage(bytes: Uint8Array, mime: string): Promise<Buffer> {
  validateAsset(bytes, mime);
  const image = sharp(bytes, { limitInputPixels: 16_000_000, animated: false, failOn: "warning" });
  const metadata = await image.metadata();
  const expected = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" }[mime];
  if (metadata.format !== expected || !metadata.width || !metadata.height ||
      metadata.width > 4096 || metadata.height > 4096 || (metadata.pages ?? 1) > 1) {
    throw new Error("Use imagem estática com até 4096 × 4096 pixels e 16 megapixels.");
  }
  // Decode fully, apply orientation, strip EXIF/location and normalize to WebP.
  const result = await image.rotate().webp({ quality: 85 }).toBuffer();
  if (result.length > MAX_ASSET_BYTES) throw new Error("Imagem processada excede 5 MiB.");
  return result;
}
