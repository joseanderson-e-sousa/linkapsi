// Local-only visual fixture. Never uses the real Supabase service or real users.
// Run separately from test:routes: node tests/visual-preview.mjs [legacy|snapshots]
import { createServer } from "node:http";
import { spawn } from "node:child_process";
const mode = process.argv[2] ?? "legacy";
if (!["legacy", "snapshots"].includes(mode)) throw new Error("Invalid local preview mode");
const user = { id: "11111111-1111-4111-8111-111111111111", aud: "authenticated", role: "authenticated", email: "visual@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
const profile = { id: "22222222-2222-4222-8222-222222222222", slug: "ana", professional_name: "Ana — demonstração local", crp: "00/00000", bio: "Perfil fictício para verificar a interface. Nenhum dado de profissional ou paciente real.", service_modes: ["Online"], areas_of_practice: ["Exemplo de área de atuação"], audience: ["Adultos"], city: "Cidade de demonstração", whatsapp: "", primary_cta_label: "Contato de demonstração", primary_cta_url: "https://example.invalid", photo_url: null, is_published: true };
const session = { access_token: `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 86400 })).toString("base64url")}.local-fixture`, refresh_token: "local-fixture", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
const stub = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3101");
  if (url.pathname === "/preview-session") {
    res.writeHead(302, { "Set-Cookie": `sb-127-auth-token=base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}; Path=/; HttpOnly; SameSite=Lax`, Location: "http://127.0.0.1:3100/dashboard" });
    return res.end();
  }
  res.setHeader("Content-Type", "application/json");
  if (req.method !== "GET") { res.statusCode = 403; return res.end(JSON.stringify({ message: "Visual fixture: mutations disabled" })); }
  if (url.pathname === "/auth/v1/user") return res.end(JSON.stringify(user));
  if (url.pathname === "/rest/v1/profiles") return res.end(JSON.stringify(profile));
  if (url.pathname === "/rest/v1/published_pages") return res.end(JSON.stringify(url.searchParams.has("slug") ? { snapshot: { version: 1, content: profile, photo_path: null } } : { slug: "ana" }));
  res.statusCode = 400;
  res.end(JSON.stringify({ message: "Visual fixture: writes and authentication mutations are disabled" }));
});
stub.listen(3101, "127.0.0.1");
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3100"], {
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3101", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-visual-fixture", LINKAPSI_SITE_URL: "http://127.0.0.1:3100", LINKAPSI_PUBLICATION_MODE: mode, LINKAPSI_MUTATIONS_PAUSED: "true", NEXT_TELEMETRY_DISABLED: "1" },
  stdio: "inherit", windowsHide: true,
});
function stop() { child.kill(); stub.close(); }
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", () => stub.close());
console.log(`Local visual preview (${mode}): http://127.0.0.1:3100; fixture session: http://127.0.0.1:3101/preview-session`);
