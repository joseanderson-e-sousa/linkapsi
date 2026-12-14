# Atualização RC1 — 14/12/2026

O histórico abaixo não comprova o estado remoto atual. O agente não acessou nem
alterou o banco remoto nesta sprint. A aplicação local já estava em snapshots e
editor Alpha; a presença remota de 005 precisa ser confirmada pelo PO.

Ordem de dependências: inicial existente → 001 → 002 → 003 → 004 → 005 → 006.
Não reaplicar arquivos já executados. `pending/20261214000600_rc1_appearance.sql`
é aditiva: cores opcionais button/buttonText/text/heading, catálogo de ícones,
validação do tema no rascunho e contraste na publicação. Mantém snapshots,
atestado, RLS, ownership e revisão. Não altera migrations anteriores.
O construtor de snapshot existente já transporta theme/icon; não há backfill.

`supabase/diagnostics/rc1_verify.sql` consulta somente metadados e policies.
Executar após 005/006 em staging autorizado e revisar policies extras. Resultados
verdadeiros não comprovam aceitação do JWT dedicado pelo gateway Storage.
Habilitar `LINKAPSI_EXTENDED_APPEARANCE=true` somente após homologar a 006.
Procedimento operacional atual: `alpha-release-status.md`.

---

# Banco e homologação

## Estado e migrations

A migration inicial 20260929000000_initial_schema.sql está intacta. Contém
profiles/links/events e leitura pública de linhas publicadas. Esse modelo LEGADO
não isola rascunho/publicação. O PO forneceu diagnóstico compatível (1 perfil, 0 links/events, RLS e unicidades confirmadas); não reaplicar a inicial. Nenhum acesso remoto foi executado pelo agente.

1. migrations/20261128000100_alpha_expand.sql: template, tema, paths, ícone,
   published_pages, construtor privado de snapshot, trava dos blocos e backfill.
   Mantém policies legadas; snapshot fica inacessível a clientes nesta fase.
2. migrations/20261128000200_alpha_storage.sql: bucket privado, MIME/tamanho,
   inserção/leitura pelo dono, sem sobrescrita ou remoção.
3. pending/20261128000300_alpha_cutover.sql: reconcilia backfill, remove leitura
   pública dos drafts, habilita snapshots/assets publicados, RPCs e reserva de
   slugs. Incompatível com modo legacy: manter pendente até homologação. Staging depende de autorização.

Nenhuma foi aplicada remotamente. Só a expansão mantém a aplicação funcionando,
mas ainda não entrega publicação independente. Não cadastrar conteúdo privado
adicional antes do cutover.

## Contratos

profiles.user_id UNIQUE mantém uma página por conta. published_pages.profile_id
é PK/FK, sem duplicar ownership privado. UNIQUE mantém slugs exclusivos em cada
tabela; trigger/RPC reservam também o slug publicado enquanto outro é editado.
ID/proprietário não podem ser transferidos. Cascade existente é preservado.
is_published permanece por compatibilidade; deixa de ser autoridade após a troca.

Snapshot v1: content com nome, CRP, bio, listas, cidade, canais, CTA e URL legada
da foto; template/tema, photo_path/logo_path/assets e blocos ativos ordenados.
Não contém user_id, email, flags internas ou timestamps de rascunho. Nulos
legados são mantidos. Backfill preserva páginas incompletas já publicadas; CTA
sem texto ganha “Entrar em contato” apenas no snapshot. Novas publicações são
validadas, inclusive chamadas diretas à RPC. Dados legados não são truncados.

Limites: nome/cidade/título 120, CRP 30, slug/rótulo 80, bio 3000, URL 2048;
listas até 20 itens de 80; 50 blocos; posição 0–1000. Tema: cores hexadecimais,
sans/serif, rounded/square. SQL aceita subconjunto conservador HTTP(S) com host
ASCII; futuras APIs normalizarão IDN para punycode e apresentarão erros da RPC.

## Diagnóstico recebido e próximo gate

O diagnóstico solicitado foi entregue pelo PO no Ciclo 02. Seguir o
[procedimento completo de staging e rollback](cycle-02.md).
Nova coleta somente para confirmar ausência de drift antes de aplicação autorizada.

## Gates de promoção — produção não autorizada

- Comparar diagnóstico com a inicial. Schema/policies/grants inesperados impedem
  aplicação sem revisão. Policies permissivas extras de Storage podem anular o
  isolamento: não removê-las automaticamente. Confirmar backup/restauração.
- Homologar em Supabase staging, incluindo serviços Auth/Storage reais. Aplicar
  remotamente exige autorização explícita, inclusive para expansão.
- Aplicar somente 001/002 após revisão. Confirmar backfill e ausência de acesso
  de clientes a published_pages. Colisão de bucket aborta, não muda bucket existente.
- Preparar release compatível: leitor usa snapshot após cutover, selecionado explicitamente por
  LINKAPSI_PUBLICATION_MODE=snapshots. Modo legacy é exclusivo da fase anterior. Nunca fallback ao draft por snapshot
  ausente. Escritor novo salva draft e chama RPC separadamente; status vem de
  published_pages, não de is_published. Homologar antes da troca.
- Manter leitura pública; pausar brevemente mutações e drenar instâncias antigas.
  Revisar slugs: snapshots antigos podem conflitar com slugs editados após expansão.
  Resolver em staging antes da troca; não apagar páginas para contornar colisões.
- Promover 003 de pending para migrations apenas após homologação e autorização de produção. Executar troca
  transacional, habilitar escritor e testar isolamento/publicação/despublicação.
  Backfill é atualizado sob trava. Falha aborta tudo; manter leitor legado até corrigir.
- Após commit, não voltar à aplicação antiga nem reabrir SELECT dos drafts.
  Corrigir adiante ou usar release compatível anterior. Monitorar e liberar edições.
  Não há SQL destrutivo de rollback automático.

PGlite testa SQL/RLS localmente; não substitui esses gates nem o Storage real.

## Sprint Alpha — extensão pendente 004

`pending/20261207000400_alpha_editor.sql` depende integralmente de 001/002/003.
Não faz parte das migrations automáticas e não foi aplicada remotamente.
Adiciona positioning/approach (300 caracteres), description dos blocos (500),
editor_revision e RPC save_alpha_draft. Preserva IDs, dados e snapshots anteriores.
Salvar substitui apenas os blocos do próprio rascunho conforme edição explícita,
na mesma transação do perfil. Revisão evita sobrescrita entre abas do editor;
publish_alpha_page confirma a revisão sob trava antes de chamar publish_page.
Clientes SQL diretos continuam sujeitos a RLS e validação de publicação; revisão
é controle de concorrência do editor, não substitui autenticação/ownership.

A 004 também bloqueia INSERT/UPDATE/DELETE diretos em page-assets com policies
restritivas, e novos publish_page com photo_path/logo_path preenchidos. Não exclui
objetos nem reescreve snapshots existentes. Mantém upload indisponível até uma
arquitetura de atestado binário confiável ser homologada. A aplicação retorna 503
em POST /api/assets independentemente de variável. Não habilitar uploads alterando
apenas a UI. Referências antigas requerem avaliação, sem limpeza automática.

Editor novo exige `LINKAPSI_PUBLICATION_MODE=snapshots` e
`LINKAPSI_ALPHA_EDITOR=true`, somente após homologação da 004. Ambos continuam
desativados por padrão. Roteiro consolidado: [alpha-release-status.md](alpha-release-status.md).
