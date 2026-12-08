"use client";

import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/fields";
import { Alert } from "@/components/ui/feedback";
import { publicPagePath } from "@/lib/site-url";
import { useActionState, useState } from "react";
import { saveProfile } from "./actions";
import { textFields, type Profile, type ProfileValues } from "./profile-data";

const listHints: Record<string, string> = {
  areas_of_practice: "Ansiedade\nRelacionamentos\nAutoestima",
  audience: "Adultos\nAdolescentes",
  service_modes: "Online\nPresencial",
};

export function ProfileForm({ profile, publicationMode, publicOrigin }: { profile: Profile | null; publicationMode: "legacy" | "snapshots"; publicOrigin: string | null }) {
  const [state, action, pending] = useActionState(saveProfile, {});
  const [values, setValues] = useState<ProfileValues>(() => Object.fromEntries(
    textFields.map(([field]) => {
      const value = profile?.[field];
      return [field, Array.isArray(value) ? value.join("\n") : value ?? ""];
    }),
  ) as ProfileValues);
  const snapshots = publicationMode === "snapshots";

  return (
    <form action={action} noValidate className="grid gap-6" aria-describedby={state.errors ? "profile-errors" : undefined}>
      <p className="text-sm text-text-secondary">Para salvar um rascunho, escolha um slug válido. Para publicar, preencha nome profissional, CRP, apresentação, modalidade e WhatsApp ou URL do CTA principal.</p>
      <fieldset disabled={pending} className="grid gap-4 disabled:opacity-60">
        {textFields.map(([field, label]) => (
          <Label key={field}>
            <span className="font-medium">{label}</span>
            {field === "bio" || field in listHints ? (
              <Textarea name={field} aria-describedby={field in listHints ? `${field}-hint` : undefined} rows={field === "bio" ? 5 : 3}
                placeholder={listHints[field]} value={values[field]}
                onChange={(event) => setValues({ ...values, [field]: event.target.value })} />
            ) : (
              <Input name={field} aria-describedby={field === "slug" || field === "whatsapp" ? `${field}-hint` : undefined} value={values[field]}
                type={field.endsWith("_url") ? "url" : field === "whatsapp" ? "tel" : "text"}
                autoCapitalize={field === "slug" ? "none" : undefined}
                spellCheck={field === "slug" ? false : undefined}
                onChange={(event) => setValues({ ...values, [field]: event.target.value })} />
            )}
            {field in listHints && <span id={`${field}-hint`} className="text-sm text-text-secondary">Digite um item por linha.</span>}
            {field === "slug" && <span id="slug-hint" className="break-all text-sm text-text-secondary">Endereço desejado: {publicOrigin ?? ""}{publicPagePath(values.slug || "seu-slug")}. Use letras minúsculas, números e hífens entre palavras.</span>}
            {field === "whatsapp" && <span id="whatsapp-hint" className="text-sm text-text-secondary">Com DDD, ex.: (11) 99999-9999. Números brasileiros sem código recebem 55; internacionais devem começar com + e código do país.</span>}
          </Label>
        ))}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" name="intent" value="draft" variant="outline">Salvar como rascunho</Button>
          <Button type="submit" name="intent" value="publish">{profile?.is_published ? "Salvar e publicar" : "Publicar"}</Button>
          {profile?.is_published && <Button type="submit" name="intent" value="unpublish" variant="ghost">Despublicar</Button>}
        </div>
      </fieldset>
      <p className="text-sm leading-6 text-text-secondary">{snapshots
        ? "Salvar como rascunho preserva a página e o endereço publicados. As alterações só ficam públicas após publicar."
        : "Salvar como rascunho retira a página do ar. Para atualizar o conteúdo público, use Salvar e publicar."} Despublicar não salva alterações nos campos.</p>
      {pending && <p role="status">Salvando…</p>}
      {state.errors && <Alert id="profile-errors"><ul className="list-inside list-disc">{state.errors.map((error) => <li key={error}>{error}</li>)}</ul></Alert>}
      {state.success && <Alert tone="success">{state.success}</Alert>}
    </form>
  );
}
