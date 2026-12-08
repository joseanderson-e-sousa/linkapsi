# Ciclo 02 — integração e homologação

## Estado e decisões

Branch feat/alpha-mvp; trabalho pré-existente do Ciclo 01 preservado.
Diagnóstico remoto fornecido pelo PO: 1 profile, 0 links, 0 events; RLS nas
três tabelas, 11 policies, 11 constraints validadas, user_id/slug únicos,
nenhum bucket e nenhuma published_pages. Informação recebida, não execução
remota pelo agente. Resumo compatível com a auditoria original; o JSON completo
e eventuais mudanças desde o diagnóstico devem ser conferidos antes de aplicar SQL.

Migration inicial e arquivos 001/002/003 preservados. Não há motivo para
recriar tabelas ou excluir o perfil. 001 adiciona colunas e faz backfill apenas
de perfis publicados, sem alterar campos antigos. 002 cria bucket privado,
abortando se já existir. 003 reconcilia snapshots legados sob trava e muda
policies/RPCs atomicamente. Nenhum SQL remoto executado neste ciclo.

## Release preparada

- LINKAPSI_PUBLICATION_MODE=legacy por padrão (ausente também mantém legado).
  Nenhuma consulta a published_pages/RPC nova nesse modo. Não é isolamento novo.
- LINKAPSI_PUBLICATION_MODE=snapshots somente no staging com 003 aplicada,
  e em produção apenas após homologação e autorização específica do cutover.
  Leitura pública exclusivamente de snapshot; erro/ausência/versionamento inválido
  resulta em 404, sem fallback ao rascunho.
- LINKAPSI_MUTATIONS_PAUSED=true bloqueia as ações de perfil e upload da aplicação.
  Não bloqueia clientes que chamem Supabase diretamente: a janela de manutenção
  deve também controlar esses clientes. Não substitui as travas transacionais.
- No modo snapshots, salvar não envia is_published. Publicar salva draft, revalida imagens e chama
  publish_page; erro informa que o draft foi salvo e a publicação falhou.
  Despublicar chama unpublish_page sem salvar os campos do formulário.
  Status e URL pública vêm de published_pages, inclusive durante alteração de slug.
- Links são incluídos pelo construtor SQL existente; editor de blocos/templates
  e UI de upload continuam fora do escopo visual. Nenhum Design System novo.
- Auth em servidor via getUser; RLS continua autoridade de ownership. Inputs de
  proprietário do navegador ignorados. Callback aceita apenas destino fixo de
  redefinição ou dashboard; sem redirect arbitrário.

## Imagens: contrato preparado

POST /api/assets?kind=photo|logo recebe corpo binário JPEG/PNG/WebP e Content-Type.
Exige modo snapshots, mutações liberadas, Origin igual à origem da requisição,
sessão validada e perfil existente do proprietário. Leitura do corpo limitada a
5 MiB inclusive sem Content-Length; prepareImage confere assinatura, decodifica,
limita dimensões/pixels, rejeita animação, remove metadados e reencoda WebP.
Armazena UUID novo, upsert:false e atualiza apenas o path do draft proprietário.
Falha após upload pode deixar objeto órfão privado: não há exclusão automática.

Antes de publicar, baixa os paths selecionados com a sessão do dono e os
normaliza novamente, criando objetos imutáveis. Update condicional detecta mudança
concorrente de seleção. A RPC trava o perfil e valida referências/ownership.
Há ainda intervalo entre normalização e RPC: clientes diretos podem substituir
o path. Não se declara atestado binário transacional na RPC. O GET sempre
decodifica/normaliza para proteger a entrega, mesmo nesse caso.

GET /api/assets?path=... usa cliente anon sem cookies: Storage RLS só permite
referências em snapshot vigente. Valida path, MIME, bytes e dimensões, reencoda
WebP e entrega no-store + nosniff; falha retorna 404. Não usa getPublicUrl,
service role, URL assinada persistente nem busca URLs externas pelo servidor.
Após despublicar, novos downloads devem falhar; bytes já baixados não são revogáveis.

Limite real: a policy de INSERT permite upload direto pelo dono e a RPC pública
não decodifica bytes. A API Storage direta pode servir bytes falsificados após
publicação direta. Antes de habilitar imagens para usuários, homologar o handler
e decidir um caminho de armazenamento com atestado confiável se for necessário
garantir normalização também fora da aplicação. Manter UI de upload desabilitada.
Não anunciar o bucket/RPC como fronteira de validação binária.

## Recuperação de senha

/recuperar-senha solicita email; /auth/callback troca código PKCE e só aceita
next=/redefinir-senha. /redefinir-senha exige usuário válido, confirma senha
de 8–128 caracteres e chama updateUser. Conta existente/inexistente recebe
mensagem neutra; rate limit recebe mensagem apropriada. Abrir link no mesmo
navegador que iniciou PKCE. Configurar LINKAPSI_SITE_URL com origem canônica.
Cadastrar exatamente ORIGEM/auth/callback e
ORIGEM/auth/callback?next=/redefinir-senha na allowlist Auth; configurar Site URL,
SMTP e template de recuperação usando o link de confirmação do Supabase.
Testar expiração, reuso e abertura em outro navegador. Sessões prévias e política
de revogação devem ser verificadas no Auth real, não inferidas dos mocks.

Referências: [Supabase recuperação](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail),
[PKCE SSR](https://supabase.com/docs/guides/auth/server-side/advanced-guide).

## Procedimento exato em staging (depende de autorização)

1. PO disponibiliza projeto Supabase STAGING isolado e autoriza explicitamente
   SQL nesse projeto. Confirmar project ref na interface e URL da aplicação.
   Não reutilizar credenciais de produção nem dados de pacientes.
2. Criar duas contas sintéticas A/B via Auth. Em staging vazio, aplicar
   20260929000000_initial_schema.sql uma única vez. Em clone com schema já
   existente, NÃO reaplicar inicial. Criar perfil fictício publicado de A e
   perfil draft de B pela aplicação legada. Incluir caso CTA legado sem rótulo.
3. Registrar backup/restauração testável do schema/dados e configuração Auth/
   Storage. Executar diagnostics/read_only.sql. Conferir policies/grants,
   unicidades e ausência de bucket/novas tabelas; resolver divergências antes.
4. Pausar edições de teste. Executar diagnostics/preservation_baseline.sql e
   guardar fingerprint/contagens em evidência privada. Na produção futura,
   o perfil real continua no projeto: não copiar conteúdo para fixtures.
5. No SQL Editor de STAGING, executar integralmente, nessa ordem:
   migrations/20261128000100_alpha_expand.sql e
   migrations/20261128000200_alpha_storage.sql.
   Cada arquivo contém BEGIN/COMMIT; não executar trechos.
   Se SQL Editor for usado em vez de CLI, registrar aplicação e hashes no
   histórico operacional. Não executar db push depois sem reconciliar
   explicitamente o histórico de migrations da CLI.
6. Executar diagnostics/staging_verify.sql. Fingerprint e contagem de profiles
   devem coincidir com baseline. Legado continua público; snapshots sem acesso
   anon/authenticated nessa fase. Bucket privado 5 MiB, MIME permitido.
   Validar pelo cliente anon e JWTs A/B reais, além de SQL administrativo.
7. Deploy desta release no STAGING com modo legacy; verificar login, dashboard,
   página pública legada e recuperação de senha. Rodar os checks descritos em testing.md.
   Pausar mutações com LINKAPSI_MUTATIONS_PAUSED=true, drenar instâncias antigas
   e interromper clientes diretos. Conferir colisões e backfill.
8. Executar INTEGRALMENTE pending/20261128000300_alpha_cutover.sql somente no
   STAGING autorizado. Ainda não mover esse arquivo para migrations automáticas
   nem executar cutover de produção. Falha aborta transação: investigar sem
   apagar registros. Existe reconciliação de snapshots (não de profiles).
9. Configurar LINKAPSI_PUBLICATION_MODE=snapshots no STAGING e reiniciar/deploy
   de todas as instâncias. Manter pausa até smoke tests de leitura. Executar
   staging_verify.sql novamente: anon_drafts_select=false,
   anon_snapshots_select=true, zero colisões, nenhum campo privado em snapshot.
10. Liberar mutações no STAGING. Com A: salvar draft sem mudar página publicada;
    alterar slug sem mudar URL publicada; publicar para trocar URL; URL antiga
    deve dar 404; despublicar duas vezes; republicar. Conferir preservação de ID
    e user_id. Com B: negar leitura/alteração de draft, links e assets de A,
    negar publish/unpublish do perfil de A e disputa de slug ainda publicado.
    Anon não lê drafts/events nem executa RPC. Escrita direta em snapshots negada.
11. Testar via API de upload com origem permitida e JWT A: PNG/JPEG/WebP reais,
    EXIF removido, MIME falso, truncado, SVG, GIF/animação, >5 MiB, dimensões
    excessivas e traversal. Testar corpo sem Content-Length e origem externa.
    B não lê imagem privada de A; anon só lê após publicação. Substituir imagem
    no draft preserva imagem publicada; despublicar revoga novo GET. Fazer
    também tentativas diretas à Storage/RPC e registrar limite descrito acima.
12. Testar Auth real: cadastro/confirmação, login/logout, expiração/renovação,
    recuperação válida/expirada/reutilizada e retorno sem código; proteção
    dashboard/redefinição e ausência de cache compartilhado em proxy/CDN.
    Fazer chamadas concorrentes de edição/publicação em conexões distintas.
13. Guardar evidências por caso, data, release e project ref sem tokens ou dados
    pessoais. Só declarar homologado o que foi executado com resultado esperado.
    Aprovação do PO/arquitetura antecede proposta separada de produção.

## Rollback e preservação

Antes de COMMIT, erro aborta o arquivo inteiro; não continuar a partir do meio.
Se 001 passou e 002 falhou, manter expansão e aplicação legada, investigar
a falha e aplicar apenas 002 depois; não repetir 001 nem remover colunas.
Antes do cutover, rollback de aplicação para release legada é compatível;
deixar expansão inativa. Não excluir perfil, bucket, objetos ou snapshots.

Depois do cutover, NUNCA voltar modo legacy nem restaurar SELECT público de
profiles/links. Pausar mutações e manter leitor snapshots. Reverter apenas para
release compatível com snapshots previamente homologada, ou corrigir adiante.
Snapshot inexistente permanece 404. Backups são último recurso, com procedimento
separado aprovado, ambiente isolado e avaliação de perda de alterações posteriores;
nenhum restore/destructive rollback automatizado foi executado.
A troca implica breve janela de manutenção; não há promessa de zero downtime.

## Bloqueios externos

Projeto/credenciais de staging, autorização SQL, SMTP/allowlist/deploy, execução
real de Auth/Storage/RLS/concorrência e aprovação do cutover. O resumo remoto
não substitui esses testes. Ausência de staging não impediu integração local.
UI de imagens e garantia binária contra uso direto exigem gate adicional antes
de exposição a usuários. Nenhum teste local comprova Supabase remoto.

## Próximo ciclo

Homologar esta release no staging com evidências, resolver o gate de imagens
diretas, preparar promoção controlada do cutover e só então liberar produção.
Editor, templates e trabalho visual permanecem no roadmap posterior.


## Arquivos desta entrega

Criados neste ciclo:
- src/lib/release.ts; src/lib/supabase/public.ts; src/lib/server/page-assets.ts.
- src/app/api/assets/route.ts; src/app/auth/password-form.tsx.
- src/app/recuperar-senha/page.tsx; src/app/redefinir-senha/page.tsx.
- tests/integration.test.cjs.
- supabase/diagnostics/preservation_baseline.sql; staging_verify.sql.
- docs/cycle-02.md; audit-before.json; audit-after.json; audit-plan.txt.

Alterados neste ciclo:
- .env.example, package.json e package-lock.json.
- src/app/auth/actions.ts, auth-form.tsx, callback/route.ts.
- src/app/dashboard/actions.ts e page.tsx.
- src/app/p/[slug]/profile.ts e page.tsx; src/proxy.ts.
- tests/database.test.mjs e tests/routes.test.mjs.
- docs/database.md, architecture.md, decisions.md e testing.md.

AGENTS.md, profile-data.ts, domínio, migrations e demais documentos já tinham
trabalho do Ciclo 01 ao início; isso foi preservado e não é atribuído a este ciclo.


## Resultado final local — 2026-12-01

| Verificação | Resultado |
| --- | --- |
| npm run lint | Aprovado |
| npm run typecheck | Aprovado |
| npm test | 15/15 aprovados |
| npm run build | Aprovado, Next 16.4.6 |
| npm run test:routes | 2/2 aprovados: legacy e snapshots |
| git diff --check | Aprovado |
| npm audit --json | 0 vulnerabilidades conhecidas |
| Migration inicial | Hash idêntico ao HEAD |

Auditoria anterior: 11 ocorrências (7 moderadas, 2 altas, 2 críticas).
Correções: Next/eslint-config-next, cross-spawn, source-map-js, zod e cadeia
typescript-eslint/minimatch. Nenhuma vulnerabilidade pendente no relatório final.
Detalhes, versões e limites em testing.md; evidência em audit-before.json e
audit-after.json. Não se usou --force, push, reset, clean ou SQL remoto.
Nenhuma homologação remota foi declarada aprovada.
