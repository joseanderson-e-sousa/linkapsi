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

// Deliberately not configurable until binary attestation has been homologated.
export function uploadsEnabled(): boolean { return false; }
