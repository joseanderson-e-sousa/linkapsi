// Node/server only; do not import into Client Components.
import sharp from "sharp";
import { validateAsset, MAX_ASSET_BYTES } from "./assets";

export type ImageCrop = { left: number; top: number; width: number; height: number };
export async function prepareImage(bytes: Uint8Array, mime: string, crop?: ImageCrop): Promise<Buffer> {
  validateAsset(bytes, mime);
  const image = sharp(bytes, { limitInputPixels: 16_000_000, animated: false, failOn: "warning" });
  const metadata = await image.metadata();
  const expected = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" }[mime];
  if (metadata.format !== expected || !metadata.width || !metadata.height ||
      metadata.width > 4096 || metadata.height > 4096 || (metadata.pages ?? 1) > 1) {
    throw new Error("Use imagem estática com até 4096 × 4096 pixels e 16 megapixels.");
  }
  // Decode fully, apply orientation, strip EXIF/location and normalize to WebP.
  let pipeline = image.rotate();
  if (crop) {
    if (![crop.left,crop.top,crop.width,crop.height].every(Number.isFinite) || crop.left < 0 || crop.top < 0 || crop.width <= 0 || crop.height <= 0 || crop.left + crop.width > 1.000001 || crop.top + crop.height > 1.000001) throw new Error('Recorte inválido.');
    const oriented = await pipeline.toBuffer({ resolveWithObject: true });
    const w = oriented.info.width, h = oriented.info.height;
    const left = Math.min(w - 1, Math.floor(crop.left * w)), top = Math.min(h - 1, Math.floor(crop.top * h));
    pipeline = sharp(oriented.data).extract({ left, top, width: Math.min(w-left,Math.max(1,Math.round(crop.width*w))), height: Math.min(h-top,Math.max(1,Math.round(crop.height*h))) });
  }
  const result = await pipeline.webp({ quality: 85 }).toBuffer();
  if (result.length > MAX_ASSET_BYTES) throw new Error("Imagem processada excede 5 MiB.");
  return result;
}
