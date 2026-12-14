"use server";
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { alphaEditorEnabled, appearanceEnabled, mutationsPaused } from '@/lib/release';
import { validateEditor, type EditorData } from '@/lib/domain/editor';
import { validateProfile } from './profile-data';

export type EditorState = { errors?: string[]; success?: string; revision?: number; saved?: string };
export async function saveEditor(_state: EditorState, form: FormData): Promise<EditorState> {
  let revision = _state.revision;
  let saved = _state.saved;
  const fail = (errors: string[]): EditorState => ({ revision, saved, errors });
  if (!alphaEditorEnabled() || mutationsPaused()) return fail(['Editor indisponível neste ambiente.']);
  try {
    const client = await createClient();
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return fail(['Sua sessão expirou. Entre novamente.']);
    const intent = form.get('intent');
    if (!['draft','publish','unpublish'].includes(String(intent))) return fail(['Ação inválida.']);
    if (intent !== 'unpublish') {
      const raw = form.get('editor');
      if (typeof raw !== 'string' || raw.length > 180000) return fail(['Editor excede o limite permitido.']);
      const data: EditorData = JSON.parse(raw);
      const errors = validateEditor(data, intent === 'publish');
      if (errors.length) return fail(errors);
      if (!appearanceEnabled() && (Object.keys(data.theme).length>4 || data.blocks.some(b=>!['none','link','phone','instagram'].includes(b.icon)))) return fail(['Personalização ampliada indisponível neste ambiente. Solicite a habilitação antes de salvar; seus valores foram preservados no editor.']);
      const expected = Number(form.get('revision'));
      if (!Number.isSafeInteger(expected) || expected < 0 || !form.has('revision')) return fail(['Recarregue o editor.']);
      const { is_published: _published, ...values } = validateProfile(data.values, false).data;
      void _published;
      const result = await client.rpc('save_alpha_draft', { payload: { ...data, values }, expected_revision: expected });
      if (result.error) return fail([result.error.code === '40001' ? 'Este rascunho mudou em outra aba. Copie suas alterações e recarregue antes de salvar.' : result.error.code === '23505' ? 'Este slug já está em uso.' : 'Não foi possível salvar. Nenhuma alteração parcial foi aplicada.']);
      revision = result.data;
      saved = raw;
    }
    if (intent !== 'draft') {
      const { data: profile, error } = await client.from('profiles').select('id').eq('user_id', user.id).single();
      if (error || !profile) return { revision, saved, errors: ['Não foi possível consultar sua página.'] };
      const result = await client.rpc(intent === 'publish' ? 'publish_alpha_page' : 'unpublish_page', { target: profile.id, ...(intent === 'publish' ? { expected_revision: revision } : {}) });
      if (result.error) return { revision, saved, errors: [intent === 'publish' ? 'Rascunho salvo; publicação não concluída. Confira os campos e a verificação das imagens.' : 'Não foi possível despublicar.'] };
    }
    revalidatePath('/dashboard');
    return { revision, saved, success: intent === 'draft' ? 'Rascunho salvo. A versão publicada foi preservada.' : intent === 'publish' ? 'Página publicada.' : 'Página despublicada.' };
  } catch { return fail(['Não foi possível confirmar a operação. Recarregue para verificar o estado salvo antes de tentar novamente.']); }
}
