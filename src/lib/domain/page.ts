import { validateProfile, type ProfileValues } from "../../app/dashboard/profile-data";
import { ownsAsset } from "./assets";

export type Template = "elegance" | "minimal" | "essence";
export type Theme = { primary: string; background: string; font: "sans" | "serif"; cards: "rounded" | "square" };
export const defaultTheme: Theme = { primary: "#6B4A35", background: "#FCFAF7", font: "sans", cards: "rounded" };
export type DraftBlock = {
  id: string; profile_id: string; title: string; url: string; type: string | null;
  position: number; is_active: boolean; icon: "none" | "link" | "phone" | "instagram";
};
export type DraftPage = {
  id: string; user_id: string; values: ProfileValues; template: Template; theme: Theme;
  photo_path: string | null; logo_path: string | null; blocks: DraftBlock[];
};
export type PublishedSnapshot = {
  version: 1;
  content: { [K in keyof Omit<ReturnType<typeof validateProfile>["data"], "is_published" | "slug">]:
    ReturnType<typeof validateProfile>["data"][K] | null } & { photo_url: string | null };
  template: Template; theme: Theme; assets: string[];
  photo_path: string | null; logo_path: string | null;
  blocks: Omit<DraftBlock, "profile_id" | "is_active">[];
};
export type PublishedPage = { profile_id: string; slug: string; snapshot: PublishedSnapshot; published_at: string };

export function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return value.length <= 2048 && !/[\s\u0000-\u001f\u007f]/.test(value) &&
      ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}

export function validateDraftPage(page: DraftPage, authenticatedUserId: string): string[] {
  const errors = validateProfile(page.values, true).errors;
  if (!authenticatedUserId || page.user_id !== authenticatedUserId) errors.push("Perfil não pertence à sessão.");
  for (const path of [page.photo_path, page.logo_path]) {
    if (path !== null && !ownsAsset(path, authenticatedUserId)) errors.push("Imagem de outro proprietário ou caminho inválido.");
  }
  if (!["elegance", "minimal", "essence"].includes(page.template)) errors.push("Template inválido.");
  if (!/^#[0-9a-f]{6}$/i.test(page.theme.primary) || !/^#[0-9a-f]{6}$/i.test(page.theme.background) ||
      !["sans", "serif"].includes(page.theme.font) || !["rounded", "square"].includes(page.theme.cards) ||
      Object.keys(page.theme).length !== 4) errors.push("Tema inválido.");
  if (page.blocks.length > 50) errors.push("Limite de 50 blocos.");
  if (new Set(page.blocks.map((block) => block.id)).size !== page.blocks.length) errors.push("Blocos duplicados.");
  for (const block of page.blocks) {
    if (block.profile_id !== page.id) errors.push("Bloco de outro perfil.");
    if (!block.title.trim() || Array.from(block.title).length > 120 || !isWebUrl(block.url) ||
        !Number.isInteger(block.position) || block.position < 0 || block.position > 1000 ||
        (block.type !== null && !["link", "card"].includes(block.type)) ||
        !["none", "link", "phone", "instagram"].includes(block.icon)) errors.push("Bloco inválido.");
  }
  return errors;
}

// The database RPC is the authoritative snapshot builder. Never send an arbitrary
// browser snapshot to a privileged write: ownership and public fields are selected in SQL.
