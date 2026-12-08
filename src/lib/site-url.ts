// Server callers pass only the validated public origin to client components.
export function publicSiteOrigin(value = process.env.LINKAPSI_SITE_URL): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return url.origin;
  } catch { return null; }
}

export function publicPagePath(slug: string): string {
  return `/p/${encodeURIComponent(slug)}`;
}
