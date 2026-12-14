// Server-only deployment gate. Enable only against a homologated cutover schema.
export function snapshotsEnabled() {
  return process.env.LINKAPSI_PUBLICATION_MODE === "snapshots";
}

export function mutationsPaused() {
  return process.env.LINKAPSI_MUTATIONS_PAUSED === "true";
}

export function alphaEditorEnabled() {
  return snapshotsEnabled() && process.env.LINKAPSI_ALPHA_EDITOR === 'true';
}

// Enable only after authorized 005 + real Storage/Auth homologation.
export function uploadsEnabled(): boolean {
  return alphaEditorEnabled() && process.env.LINKAPSI_VERIFIED_UPLOADS === 'true';
}

// Additive theme/icon contract, enable only after migration 006 is homologated.
export function appearanceEnabled() {
  return alphaEditorEnabled() && process.env.LINKAPSI_EXTENDED_APPEARANCE === 'true';
}
