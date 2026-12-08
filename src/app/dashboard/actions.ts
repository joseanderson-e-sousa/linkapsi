"use server";

import { revalidatePath } from "next/cache";
import { snapshotsEnabled, mutationsPaused } from "@/lib/release";
import { normalizeDraftAssets } from "@/lib/server/page-assets";
import { createClient } from "@/lib/supabase/server";
import { textFields, validateProfile, type ProfileValues } from "./profile-data";

export type ProfileState = { errors?: string[]; success?: string };

export async function saveProfile(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const failure = { errors: ["Erro ao salvar. Tente novamente."] };
  if (mutationsPaused()) return { errors: ["Edições temporariamente pausadas para manutenção."] };
  const intent = formData.get("intent");
  if (!["draft", "publish", "unpublish"].includes(String(intent))) return failure;

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { errors: ["Sua sessão expirou. Entre novamente para salvar."] };

    if (snapshotsEnabled()) {
      if (intent !== "unpublish") {
        const values = Object.fromEntries(textFields.map(([field]) => [field,
          typeof formData.get(field) === "string" ? String(formData.get(field)).trim() : "",
        ])) as ProfileValues;
        const { errors, data } = validateProfile(values, intent === "publish");
        if (errors.length) return { errors };
        const draft = Object.fromEntries(Object.entries(data).filter(([key]) => key !== "is_published"));
        const existing = await supabase.from('profiles').select('id').eq('user_id',user.id).maybeSingle();
        if (existing.error) return failure;
        const { error } = await supabase.from("profiles").upsert({ ...draft, ...(existing.data ? { id: existing.data.id } : {}), user_id: user.id }, { onConflict: "user_id" });
        if (error) return { errors: [error.code === "23505" ? "Slug já está sendo utilizado." : "Não foi possível salvar o rascunho."] };
      }
      if (intent !== "draft") {
        const { data: profile, error } = await supabase.from("profiles").select("id,photo_path,logo_path").eq("user_id", user.id).single();
        if (error || !profile) return failure;
        try {
          if (intent === "publish") await normalizeDraftAssets(supabase, user.id, profile);
          const { error: rpcError } = await supabase.rpc(intent === "publish" ? "publish_page" : "unpublish_page", { target: profile.id });
          if (rpcError) throw rpcError;
        } catch {
          return { errors: [intent === "publish" ? "Rascunho salvo, mas a publicação não foi concluída. Confira campos e imagens e tente novamente." : "Não foi possível despublicar. Tente novamente."] };
        }
      }
      revalidatePath("/dashboard");
      return { success: intent === "publish" ? "Página publicada." : intent === "unpublish" ? "Página despublicada." : "Rascunho salvo. A publicação foi preservada." };
    }

    if (intent === "unpublish") {
      // Only change publication status; do not persist unsaved form edits.
      const { data, error } = await supabase.from("profiles")
        .update({ is_published: false }).eq("user_id", user.id).select("id").single();
      if (error || !data) return failure;
    } else {
      // Explicit allowlist: ownership and status never come from browser fields.
      const values = Object.fromEntries(textFields.map(([field]) => {
        const value = formData.get(field);
        return [field, typeof value === "string" ? value.trim() : ""];
      })) as ProfileValues;
      const { errors, data } = validateProfile(values, intent === "publish");
      if (errors.length) return { errors };

      // Conflict only on the authenticated owner's unique user_id, never slug.
      const { error } = await supabase.from("profiles").upsert(
        { ...data, user_id: user.id }, { onConflict: "user_id" },
      );
      if (error) {
        if (error.code === "23505") return { errors: ["Slug já está sendo utilizado."] };
        return failure;
      }
    }
  } catch {
    return failure;
  }

  revalidatePath("/dashboard");
  return { success: intent === "publish" ? "Perfil publicado." : intent === "unpublish" ? "Perfil despublicado." : "Perfil salvo." };
}
