import { AdminHeader } from "@/components/admin-header";
import { Card, Alert, Badge } from "@/components/ui/feedback";
import { publicSiteOrigin } from "@/lib/site-url";
import { brandMetadata } from "@/lib/brand-metadata";
export const metadata = { ...brandMetadata, title: "Minha página | Linkapsi", robots: { index: false, follow: false } };
import { snapshotsEnabled, alphaEditorEnabled, uploadsEnabled, appearanceEnabled, mutationsPaused } from "@/lib/release";
import { assetWriterConfigured } from '@/lib/server/asset-writer';
import { DashboardExperience } from './experience';
import { editorDefaults, type EditorData } from '@/lib/domain/editor';
import { templatePresets } from '@/lib/template-presets';
import { CopyLink } from '@/components/copy-link';
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";
import { ProfileForm } from "./profile-form";
import { textFields, type Profile } from "./profile-data";

export default async function Dashboard() {
  const supabase = await createClient();
  // Validate with Auth on the server, including whether the session was revoked.
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select([...textFields.map(([field]) => field), "id", "is_published", ...(alphaEditorEnabled() ? ['template','theme','positioning','approach','editor_revision','photo_path','logo_path'] : [])].join(","))
    .eq("user_id", user.id).returns<(Profile & { id: string; template: EditorData['template']; theme: EditorData['theme']; positioning: string; approach: string; editor_revision: number; photo_path: string|null; logo_path: string|null })[]>().maybeSingle();

  let blocks: EditorData['blocks'] = [];
  let blocksError = false;
  if (alphaEditorEnabled() && profile) {
    const result = await supabase.from('links').select('id,title,description,url,icon,is_active').eq('profile_id',profile.id).order('position').order('id');
    blocks = result.data ?? []; blocksError = Boolean(result.error);
  }
  const initial: EditorData = { ...editorDefaults, theme: templatePresets.minimal.theme,
    values: Object.fromEntries(textFields.map(([field]) => { const value = profile?.[field]; return [field, Array.isArray(value) ? value.join('\n') : value ?? '']; })) as EditorData['values'],
    ...(alphaEditorEnabled() && profile ? { template:profile.template, theme:profile.theme, positioning:profile.positioning, approach:profile.approach, photo_path:profile.photo_path, logo_path:profile.logo_path, blocks } : {}) };

  let publishedSlug = profile?.is_published ? profile.slug : null;
  let publicationError = false;
  if (snapshotsEnabled()) {
    publishedSlug = null;
    if (profile) {
      const { data, error } = await supabase.from("published_pages").select("slug").eq("profile_id", profile.id).maybeSingle();
      publicationError = Boolean(error);
      publishedSlug = data?.slug ?? null;
      profile.is_published = Boolean(data);
    }
  }

  if (alphaEditorEnabled() && !profileError && !publicationError && !blocksError) {
    return <DashboardExperience uploadsAvailable={uploadsEnabled() && !mutationsPaused() && assetWriterConfigured()} extendedAppearance={appearanceEnabled()} initial={initial} revision={profile?.editor_revision ?? 0} isNew={!profile} publishedSlug={publishedSlug} publicOrigin={publicSiteOrigin()} email={user.email ?? ''}/>;
  }

  return (
    <div className="institutional min-h-dvh">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <AdminHeader><LogoutButton /></AdminHeader>
      <main id="conteudo" className="px-4 py-8 sm:px-6 sm:py-12">
      <div className={`mx-auto grid ${alphaEditorEnabled() ? 'max-w-7xl' : 'max-w-2xl'} gap-6`}>
        <div><p className="mb-2 text-sm font-medium text-primary">Sua presença profissional</p><h1 className="text-lk-h1">Minha página</h1></div>
        {profileError || publicationError || blocksError ? (
          <Alert>Não foi possível carregar seu perfil. Recarregue a página para tentar novamente.</Alert>
        ) : (
          <>
            <h2 className="text-lk-h2">{profile ? "Editar dados profissionais" : "Seus dados profissionais"}</h2>
            <Badge tone={profile?.is_published ? "success" : "neutral"}>Status: {profile?.is_published ? "Publicado" : "Rascunho"}</Badge>
            {publishedSlug && (
              <div className="flex flex-wrap items-start gap-4"><Link href={`/p/${publishedSlug}`} className="lk-link w-fit py-2 text-sm font-medium">Ver página publicada</Link><CopyLink path={`/p/${publishedSlug}`} origin={publicSiteOrigin()}/></div>
            )}
            <details className="rounded-lk-lg border border-border p-4"><summary className="cursor-pointer py-2 font-medium">Configurações da conta</summary><p className="my-3 break-all">{user.email}</p><Link href="/redefinir-senha" className="lk-link">Alterar senha</Link></details>
            <Card><ProfileForm profile={profile} publicationMode={snapshotsEnabled() ? "snapshots" : "legacy"} publicOrigin={publicSiteOrigin()} /></Card>
          </>
        )}
      </div>
      </main>
    </div>
  );
}
