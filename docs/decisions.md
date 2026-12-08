# Decisões vigentes

2026-11-28 — Ciclo 01; base bca2efa, árvore inicialmente limpa; branch
feat/alpha-mvp criada. Sem alterações ou commits posteriores à auditoria.

1. Preservar Next/Supabase SSR e telas; sem novo projeto/framework.
2. profiles/links para edição; snapshot JSONB v1 em published_pages como única
   fonte pública após homologação. Publicar/despublicar via RPC transacional.
3. Expansão e cutover separados. Etapa incompatível fora das migrations automáticas
   até haver release preparado. Isolamento novo ainda não está ativo.
4. Uma página por conta; preservar IDs/slugs. Reservar slug publicado durante
   edição; impedir transferência de identidade e blocos entre perfis.
5. Imagens privadas, imutáveis e publicadas por referência/RLS; sem bucket público,
   exclusão pelo cliente ou URLs assinadas no snapshot.
6. Temas e ícones validados; sem HTML/CSS arbitrário no JSON.
7. CTA com URL exige rótulo. Backfill usa texto padrão apenas no snapshot legado.
   Não truncar nem apagar dados antigos para atender novos limites.
8. PGlite só em desenvolvimento para PostgreSQL/RLS; Sharp direto para processamento
   de imagens no servidor. Sem alteração do banco remoto para testes.
9. Estas decisões prevalecem sobre documentos antigos: analytics fica inativa;
   marca pública será removida em ciclo visual posterior.

Sem autorização para migrations remotas, push, ações destrutivas ou expansão de escopo.


2026-12-01 — Ciclo 02: integração de snapshots atrás de gate explícito no servidor,
legacy por padrão até homologação. Sem fallback de snapshot ausente para draft.
Diagnóstico remoto recebido do PO é compatível, não equivale à homologação.
Next atualizado na linha 16; sem mudança de produto/identidade. Procedimentos,
limites de imagens e rollback detalhados em cycle-02.md.

2026-12-07 — Sprint Alpha autorizada: interfaces administrativas e templates
provisórios, editor por propriedades e contrato aditivo pendente 004. Layouts
não são homologação visual. Gate separado LINKAPSI_ALPHA_EDITOR; manter legacy
por padrão. Upload desabilitado; não introduzir chave privilegiada ou contornar
atestado binário. SQL remoto, cutover definitivo, push/deploy e disponibilização
continuam dependentes de autorização específica. Status em alpha-release-status.md.
