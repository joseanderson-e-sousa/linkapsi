# DEV-EX-001 — Templates V4, 16/12/2026

Implementação local sobre RC2 `d391ac8`, branch `feat/alpha-mvp`. Elegance,
Minimal e Essence seguem as referências aprovadas em `experience-v4`, com
renderer compartilhado, personalizações preservadas e snapshot independente.
Sem alterações de banco/dependências ou ações remotas. Mudanças locais anteriores
preservadas. Aguardando validação visual do PO; sem declaração de produção.

Resultados, limites e capturas: [relatório DEV-EX-001](qa/experience-v4/README.md).
Testes locais não homologam Supabase remoto. DEV-EX-002/003 não executadas.

# Sprint RC1 — investigação de assinatura, 14/12/2026

Base real: `02933fc`, branch `feat/alpha-mvp`. Única alteração preexistente:
logs em `src/lib/server/page-assets.ts`, que também removeram `return path`.
Retorno restaurado; intenção dos logs preservada com categorias fixas, sem
mensagens arbitrárias do upstream. `asset-writer.ts` usa `accessToken` e rejeita
estrutura inválida, algoritmo não permitido, expiração e `nbf` futuro.

**Estado atual: em desenvolvimento; P0 remoto aberto.** O histórico abaixo não
descreve a configuração atual. PO informou 001–006 aplicadas e verificações
estruturais 005/006 aprovadas. Não reaplicar migrations; nenhuma foi executada.

Evidências novas:
- `@next/env` carrega token HS256 de três partes, assinatura de 32 bytes, papel
  correto, sem whitespace, sem `kid`, já expirado; gate de uploads ligado.
- Probe real somente de leitura: Storage HTTP 400 / categoria `signature`;
  PostgREST HTTP 401 inconclusivo. Nenhum objeto/RPC de escrita foi criado.
- Expiração é bloqueio atual comprovado; não explica por si só a rejeição de
  assinatura. Segredo incorreto versus chave não aceita ainda não distinguidos.
- SDK instalado preserva Authorization explícito. Teste novo com SDK real e
  fetch interceptado comprova transporte exato via `accessToken` para Storage e
  RPC, sem rede. Chave publishable + JWT customizado é padrão documentado.
- `npm test`: 33/33 passaram (domínio, integração com mocks, PGlite e renderer).
  Não equivale a homologação remota.
- `npm run build`, `npm run lint`, `npm run typecheck`: aprovados em Node 22.18.0.
  `npm audit`: zero vulnerabilidades. `git diff --check`: aprovado.
- Chrome real + simulador: corrective QA completo, 37 capturas/medições e 8
  verificações funcionais; general browser QA, 96 capturas/medições e 9 verificações
  funcionais. Sem overflow/controles sem nome detectados em 320/375/390/768/1024/1440.
  Capturas em `docs/qa/rc1/` e `docs/qa/product-experience/`. Inspeção visual por
  amostragem dos três templates realizada; aprovação humana permanece pendente.
  Reexecução do editor com zoom 1,5, X=30 e Y=70 aprovada: mais 19 capturas/
  medições e os mesmos 8 fluxos; `docs/qa/rc1/browser-results.json` contém essa
  execução mais recente (as 18 capturas de templates da execução completa permanecem).
- Primeira execução de `test:routes` falhou 0/3 por concorrência com o servidor
  de fixtures deste próprio QA (lock Next dev). Segunda execução isolada passou
  2/3: Alpha herdava `LINKAPSI_VERIFIED_UPLOADS=true` do `.env.local` apesar de
  testar gate desativado (403 em vez de 503 esperado). Fixture corrigida para
  gates explícitos, origem local e token vazio, sem remover asserções.
  Terceira execução sequencial: **3/3 aprovados**, zero falhas. Lint novamente
  aprovado após correção da fixture. Servidores e Chrome deste QA encerrados.
- Token atual não encontrado em arquivos versionados, patches de todo o histórico
  Git ou `.next/static`; só `.env.example` é versionado. Esta busca específica
  não certifica ausência de qualquer segredo desconhecido em todo o histórico.
- Teste local adicional descartou assinatura com segredo de um único byte para
  o token atual (256 candidatos, nenhum caractere/segredo impresso). Isso não
  confirma que as tentativas posteriores usaram o segredo correto.

Próxima ação manual exata: `node scripts/diagnose-asset-writer.mjs --verify-secret`
no terminal local. Copiar Legacy JWT Secret do projeto para entrada oculta,
nunca para chat/argumentos/env/repositório. Informar apenas os três booleanos
de assinatura/tamanho/whitespace e estado da chave HS256 no painel. Script não
gera tokens, não escreve arquivos e não usa rede sem `--probe`. A expiração
não impede comparar a assinatura criptográfica local. Não repetir emissão
antes desse resultado. Reiniciar Next depois de futura alteração autorizada da
credencial; processo antigo pode manter configuração anterior.

Arquivos desta etapa: writer, page-assets, diagnóstico local, testes de integração,
matriz de browser com 390 px, isolamento de env em routes.test, `.env.example`,
este status, verified-uploads e checklist de produção.
Não houve push, commit, deploy, mudança de `.env.local`, RLS ou grants.

## Fechamento deste bloco

- **P0:** assinatura aceita pelo Storage ainda não resolvida; token expirado;
  renovação automática de produção não implantada. Upload/publicação reais e
  isolamento remoto A/B ainda não comprovados nesta execução.
- **P1:** SMTP/cadastro/confirmação e recuperação reais, revisão visual humana,
  acessibilidade completa e smoke test Vercel/Linux após autorização.
- **P2:** estratégia operacional de objetos órfãos e observabilidade ampliada.
- Classificação: **Em desenvolvimento**, com suíte local aprovada. Sem aprovação
  para produção/homologação externa. Nenhum dado de paciente utilizado.
- Retomar com os booleanos do diagnóstico oculto + estado da chave; distinguir
  segredo incorreto de confiança/revogação da chave antes de emitir outro JWT.
  Checklist agrupa configuração Vercel/Supabase, matriz real e rollback.

---

# Histórico: Release Candidate 01 — 14/12/2026

Checkpoint local em `feat/alpha-mvp`, base `ba8d745`. Nenhum commit, push, deploy,
SQL remoto ou alteração em `.env.local`. Alterações anteriores preservadas.
**Classificação: RC1 local.** Build e suíte local aprovados. Ainda não homologado
para disponibilização externa: gates remotos e autorização de deploy pendentes.

## Diagnóstico e correções

- **Causa comprovada neste checkout:** `LINKAPSI_PUBLICATION_MODE=snapshots` e
  `LINKAPSI_ALPHA_EDITOR=true`, mas `LINKAPSI_VERIFIED_UPLOADS` e
  `LINKAPSI_ASSET_WRITER_TOKEN` ausentes. A seleção/recorte funcionava localmente,
  porém POST falhava fechado com 503. Não há evidência suficiente para afirmar
  a causa no ambiente remoto do PO; a aplicação remota da 005 não foi consultada.
- Com configuração sintética habilitada, o fluxo original funcionou localmente.
  Os testes anteriores conferiam sobretudo paths/snapshots; agora verificam
  `naturalWidth`, entrega privada/pública e recarga real no Chrome.
- UI informa upload indisponível antes da seleção. Credencial ausente/expirada
  retorna 503. Armazenamento/atestado indisponíveis recebem mensagem própria.
  Upload só seleciona imagem após atestado + decodificação; falha não substitui
  referência anterior. Retry privado em imagens indisponíveis, seleção repetida
  do mesmo arquivo e bloqueio de salvar/navegar durante envio.
- Novos arquivos e resultado normalizado: 4 MiB, 4096 por eixo, 16 megapixels,
  JPEG/PNG/WebP estático. Objetos antigos conservam limite de leitura de 5 MiB.
  O teto menor evita depender do beta de payloads maiores da Vercel.
- Bucket continua privado; UUID imutável; sem service_role, URLs públicas,
  exclusão automática ou alterações nas policies de assets.
- Preview fixo ao rolar formulários, altura mínima desktop, controles HEX e
  seleção visual de ícones. Zoom artificial adicional da foto Minimal removido
  para respeitar o recorte. Telefone deixa de usar desenho de calendário.
  Sucesso antigo de salvamento é ocultado ao fazer novas alterações.
- Cabeçalho da landing aceita quebra de linha sob zoom de 200%; composição
  normal e tokens oficiais preservados. Sem novos assets de marca.
- Cadastro prioriza origem canônica configurada para confirmação por e-mail.

## Personalização e compatibilidade

Cor principal/fundo, fonte dos títulos e formato permanecem disponíveis.
Após gate da 006: botões, texto dos botões, textos e títulos independentes;
restauração explícita dos padrões V3 com confirmação de substituição.
Temas antigos de quatro campos continuam válidos; snapshots existentes não são
reescritos. Baixo contraste personalizado pode ser salvo como rascunho, mas
publicação exige 4,5:1 em TypeScript e SQL. Texto de destaque derivado da cor
principal usa fallback legível quando necessário; valor escolhido é preservado.

Catálogo: sem ícone, link, telefone, Instagram (câmera da biblioteca existente),
WhatsApp/contato, agendamento, localização, site, e-mail, vídeo, conteúdo e
atendimento. IDs validados no servidor e SQL; URLs continuam HTTP(S) seguras.
Sem emojis, bibliotecas novas ou funcionalidades Premium.

## Verificações locais

- `npm test`: **31/31 aprovados**, domínio/SQL/RLS/ações/imagens/renderer.
- Chrome `corrective-browser-qa.mjs --editor-only`: upload/recorte/substituição,
  transparência, decodificação imediata e após recarga, troca/restauração de
  template, cores/ícone, publicar, remover do rascunho sem alterar snapshot e
  revogar entrega pública ao despublicar aprovados no simulador.
- Editor em 320/375/768/1024/1440: sem overflow e sem controles sem nome.
  Três templates com nomes/bios longos, vários links, sem foto/logo/conteúdo:
  sem overflow nas cinco larguras. Capturas novas em `docs/qa/rc1/`.
- `browser-qa.mjs --functional-only`: 84 medições, nove verificações funcionais
  aprovadas (blocos, onboarding, publicação, senha, recuperação, login inválido,
  teclado/movimento reduzido). Não repetiu as capturas históricas.
  Encontrou overflow no zoom de 200%; `--layout-only` passou após correção.
- `npm audit`: zero vulnerabilidades no catálogo consultado nesta execução.
- `npm run lint`, `npm run typecheck`, `npm run build`: aprovados.
- `npm run test:routes`: **3/3 aprovados**, legacy/snapshots/alpha com stub local.
- `git diff --check`: aprovado. Migrations 001–005 e lockfile preservados.

Simulador HTTP e PGlite são locais; não comprovam Auth/Storage/PostgREST remoto,
entrega de e-mails, gateway do papel dedicado, concorrência real ou CDN.
As capturas usam exclusivamente fixtures sintéticas de QA. Revisão visual humana
e avaliação completa com tecnologias assistivas continuam necessárias.

## Migrations — somente com autorização remota específica

1. Confirmar backup e comparar schema/policies/grants com `docs/database.md`.
   Consultar o histórico de migrations do projeto e executar os diagnósticos
   somente de leitura apropriados. Não reaplicar a migration inicial.
2. Confirmar dependências já homologadas: `20261128000100_alpha_expand.sql`,
   `20261128000200_alpha_storage.sql`, `20261128000300_alpha_cutover.sql`,
   `20261207000400_alpha_editor.sql`. A 003 exige troca coordenada; não presumir
   que o relato de publicação prova seu estado ou aplicar todo `pending/`.
3. Aplicar **se ausente e autorizada**, em staging,
   `supabase/pending/20261211000500_verified_assets.sql`. A criação do papel
   falha em colisão: investigar drift, não remover papel nem ignorar erros.
4. Aplicar `supabase/pending/20261214000600_rc1_appearance.sql` após a 005.
   Executar `supabase/diagnostics/rc1_verify.sql`: primeiro resultado todo true;
   papel sem login/superuser/BYPASSRLS/herança e somente INSERT em objects.
   Revisar todas as policies retornadas e grants administrativos adicionais.
5. Provisionar JWT curto, `role=linkapsi_asset_writer`, `exp` e issuer/audience
   compatíveis, no ambiente administrativo seguro do projeto. Guardar somente
   o token restrito no servidor. Não usar service_role nem copiar segredo de
   assinatura para a aplicação. Testar aceitação pelo gateway Storage/PostgREST;
   o PGlite não comprova essa integração. Planejar rotação antes de expirar.
6. Habilitar gates somente após os testes reais abaixo. Não há rollback
   destrutivo automático. Desabilitar uploads impede novos envios, mas preserva
   objetos/publicações. Não voltar ao leitor legacy após cutover.

## Variáveis (sem valores secretos)

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto homologado; incorporada ao build |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública/publicável do mesmo projeto |
| `LINKAPSI_SITE_URL` | Origem HTTPS canônica, sem caminho ou barra final |
| `LINKAPSI_PUBLICATION_MODE` | `snapshots` somente após cutover homologado |
| `LINKAPSI_ALPHA_EDITOR` | `true` após 004 homologada |
| `LINKAPSI_VERIFIED_UPLOADS` | `true` após 005 e Storage real homologados |
| `LINKAPSI_ASSET_WRITER_TOKEN` | JWT restrito, secreto, exclusivamente server-side |
| `LINKAPSI_EXTENDED_APPEARANCE` | `true` após 006 homologada |
| `LINKAPSI_MUTATIONS_PAUSED` | `true` durante troca coordenada; `false` para uso normal |

Não colocar credencial de escrita em variável NEXT_PUBLIC. O `.env.example`
contém nomes e defaults seguros. SMTP é configurado no Supabase, não no frontend.

## Homologação manual com duas contas sintéticas

Usar A e B, com caixas de e-mail controladas pelo PO e perfis fictícios,
em sessões isoladas. Nenhum dado real de paciente.

1. Supabase Auth: permitir cadastro por e-mail, manter confirmação ativada,
   configurar SMTP próprio/remetente autorizado e domínio conforme o provedor.
   Site URL = origem canônica. Allowlist exata: `ORIGEM/auth/callback` e
   `ORIGEM/auth/callback?next=/redefinir-senha`; adicionar localhost somente
   ao ambiente de desenvolvimento. Não liberar wildcard geral em produção.
2. Cadastrar A/B, confirmar recebimento e confirmação reais; antes de confirmar,
   login deve exigir confirmação. Testar senha incorreta, sessão renovada,
   logout e bloqueio de `/dashboard` depois de sair. Recuperar senha no mesmo
   navegador do pedido; testar link expirado e senha nova. Registrar evidência
   de entrega; sucesso neutro na UI não comprova envio de e-mail.
3. Em A enviar foto e PNG transparente; confirmar POST 200 e GET privado 200
   (`image/webp`, `no-store`, `nosniff`) no DevTools. Salvar/recarregar, trocar
   templates, cores, ícones, adicionar/reordenar/excluir blocos. Publicar e
   conferir anonimamente. Salvar substituição/remoção apenas no rascunho:
   publicação antiga deve permanecer igual até republicar.
4. Antes de publicar, B e anônimo não leem os paths privados de A nem seus
   profiles/links; a consulta pública retorna somente snapshot. Com a sessão B,
   tentativa de salvar path de A falha; publicar/despublicar perfil A falha.
   Chamadas diretas autenticadas de INSERT/UPDATE/DELETE ao bucket e RPC de
   atestado devem ser negadas. Não testar exclusão em dados reais.
5. Testar arquivo falso/truncado, animação, >4 MiB, dimensões >4096 e MIME
   incompatível; não deve selecionar nem publicar referência. Abrir duas abas
   e confirmar rejeição da revisão antiga. Despublicar: página pública e imagens
   sem outra referência pública devem retornar 404. Acesso do dono permanece.
6. Repetir os cinco tamanhos em navegador/dispositivo real e aprovar acabamento.
   Se POST 503: conferir gates/token/expiração. Se 502: verificar 005, papel e
   Storage/atestado. Se POST 200 seguido de GET 404: conferir sessão, policies,
   MIME/bytes e referência. Não tornar bucket público para corrigir entrega.

## Produção / próxima ação

Pendente: homologação real acima, aprovação visual do PO e autorização específica
para deploy. Configurar projeto Vercel existente como Next.js/Node, `npm run build`,
variáveis por ambiente e origem canônica; reconstruir ao mudar NEXT_PUBLIC.
Runtime Node da API de imagens e Sharp já existentes. Favicon institucional
oficial e metadados públicos sem marca preservados. 404 e erros controlados
continuam sem expor credenciais. Sem deploy ou conexão automática ao GitHub.

Antes de convidar clientes, o PO deve aprovar termos do acesso antecipado e aviso
de privacidade: responsável/canal de contato, finalidade dos dados de conta e
perfil público, fornecedores, retenção/exclusão e atendimento a solicitações.
Isso é pendência de conteúdo e revisão responsável, não documento legal aprovado.
Não foi criado aceite fictício, banner sem função nem promessa de conformidade.

Referências oficiais consultadas: [payload Vercel](https://vercel.com/docs/functions/limitations),
[SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp),
[Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).
O SMTP padrão do Supabase é restrito e não substitui homologação externa.

O histórico abaixo é preservado; não representa o estado final desta sprint.

---

# Sprint Alpha — 2026-12-07

**Classificação: Alpha local funcional, com integração ampliada sob gates e
validação local simulada. Não homologado; não disponível para teste externo.**
Branch feat/alpha-mvp. Alterações anteriores preservadas; nenhum commit, push,
SQL remoto, cutover ou deploy executado. Nenhuma dependência adicionada.

## Checkpoints

| Checkpoint | Entrega local / limite |
| --- | --- |
| A | Fundação existente reaproveitada: tokens Tailwind 4, Inter local, Lucide, assets/favicon, landing, cadastro/login/recuperação/redefinição. Senha mínima de oito caracteres e confirmação preservadas. Validação visual final pendente. |
| B | Dashboard com status real de snapshot, página publicada, copiar link, conta/e-mail, alterar senha e logout. Etapas de dados, template e personalização; rascunho salvo permite retomar. |
| C | Elegance editorial lateral; Minimal centralizado; Essence com identidade orgânica, contato e apresentação em posições diferentes. Renderer compartilhado com prévia, sem assinatura institucional. Layouts provisórios. |
| D | Editor de dados profissionais, posicionamento, abordagem, listas/modalidades/localização, CTA/WhatsApp/Instagram, cores principal/fundo, fonte, formato de cards/botões, template, blocos com título/descrição/URL/ícone/visibilidade. Adicionar/remover/subir/descer, salvar, prévia e publicar/despublicar. |
| E | RPC transacional de rascunho + blocos; ownership de sessão; revisão entre abas; publicação confere revisão; snapshot independente. Novo contrato depende da 004 pendente. Correção também no salvamento anterior por snapshots para preservar ID de perfil publicado. |
| F | Upload bloqueado na API (503), sem chave privilegiada. 004 prepara policies restritivas contra upload/alteração/exclusão direta e bloqueia nova publicação com paths de imagens. Estado seguro sem upload; atestado binário confiável NÃO implementado/homologado. |
| G | Procedimento de staging e diagnóstico alpha_verify.sql preparados. Auth, SMTP, Storage e isolamento remoto ainda não homologados. |
| H | Build Vercel preparado, URL centralizada, gates seguros, runtime Node para Sharp. Sem deploy/push. |

Editor/preview usam iniciais; não oferecem fotografia/logo como disponíveis.
Templates, onboarding, dashboard e editor são provisórios para validação do PO.
Não foram implementados Premium, analytics, leads, drag-and-drop ou dados de pacientes.

## Gates e compatibilidade

- Padrão preservado: `LINKAPSI_PUBLICATION_MODE=legacy` e `LINKAPSI_ALPHA_EDITOR=false`.
  **Nesse modo o editor ampliado não aparece e salvar rascunho não preserva publicação.**
  Não liberar a jornada nova à cliente nesse ambiente.
- Editor exige snapshots + `LINKAPSI_ALPHA_EDITOR=true` em ambiente homologado
  com 001/002/003/004. Não basta ligar variáveis contra o schema antigo.
- A 004 está em `supabase/pending/20261207000400_alpha_editor.sql`; não foi
  promovida para migrations automáticas. Adiciona colunas e RPCs; não remove
  registros nem reescreve snapshots existentes. Remover blocos no editor só
  altera o rascunho na gravação explícita; não remove a versão publicada.
- A revisão protege operações do editor; clientes SQL diretos continuam
  sujeitos a RLS/validação da RPC, não ao controle de abas da UI.
- Objetos antigos e referências publicadas são preservados. Perfil com paths
  antigos não pode republicar imagens com 004; avaliar antes da promoção.
  Não considerar objetos preexistentes atestados pelo bloqueio de novos uploads.
- Publicação e salvamento são operações separadas. Erro na publicação informa
  rascunho salvo e preserva snapshot anterior. Revisão impede publicar alterações
  de outra aba no intervalo entre salvar/publicar.

## Testes desta Sprint

- `npm test`: 21/21 aprovados (domínio, Sharp, ações com mocks, PostgreSQL/RLS PGlite).
- `npm run test:routes`: 3/3 aprovados (legacy, snapshots, Alpha autenticado com stub local).
- `npm audit --json`: zero vulnerabilidades reportadas; sem atualização de dependências.
- `npm run lint`, `npm run typecheck`, `npm run build`: aprovados na verificação final.
- `git diff --check`: aprovado. Migration inicial com hash idêntico ao HEAD.
- `.env.local` permanece ignorado; somente `.env.example` é versionado.
  Busca direcionada em src não encontrou chave privilegiada/privada.
- **Não executado:** inspeção visual em 320/375/390/768/1024/1440, teclado/foco
  em navegador, auditoria completa WCAG, Auth/SMTP/Storage reais, concorrência
  entre conexões e deploy. Host de abas indisponível; acesso nativo ao Chrome
  expirou aguardando autorização da ferramenta. Leitores locais de PDF não
  disponíveis para nova inspeção do manual; marca/assets existentes preservados.

Os testes HTTP e mocks não comprovam autenticação real. PGlite executa SQL/RLS,
mas simula schemas/roles de Auth/Storage. Texto público usa preto ou branco conforme
luminância do fundo/botão; isso não equivale a auditoria completa de acessibilidade.

## Execução local

Com Node e dependências instaladas: `npm run dev`, abrir http://localhost:3000.
Copiar `.env.example` para `.env.local` somente se ainda não existir, preencher
URL e publishable key do ambiente escolhido sem sobrescrever configuração atual.
Não habilitar snapshots/editor antes dos gates. `npm test` testa a nova persistência
local sem Supabase remoto. `npm run test:routes` sobe serviços simulados descartáveis;
não executar junto com outro `next dev` neste diretório.

Produção local: `npm run build` seguido de `npm start`. As variáveis NEXT_PUBLIC_*
são incorporadas no build; reconstruir quando mudar o projeto Supabase.

## Lista única de intervenção do PO — homologação e deploy

1. **Supabase Dashboard / projeto STAGING isolado:** disponibilizar projeto e
   autorizar expressamente SQL nele. Seguir `docs/cycle-02.md`, passos 1–8,
   com backup e `supabase/diagnostics/read_only.sql` + `preservation_baseline.sql`.
   Em banco vazio, inicial uma vez; em clone existente, não reaplicar inicial.
   Executar integralmente 001, 002 e 003 na ordem documentada. Esperado:
   dados/IDs preservados, anon sem drafts e snapshots públicos. Verificar com
   `staging_verify.sql`. Risco: 003 muda contratos; após commit não voltar a legacy.
2. **Mesmo SQL Editor, mutações pausadas:** revisar e executar integralmente
   `supabase/pending/20261207000400_alpha_editor.sql` (BEGIN/COMMIT).
   Executar `supabase/diagnostics/alpha_verify.sql`: todos os campos true.
   Conferir contagens/IDs e snapshots anteriores; comparar campos antigos,
   pois o fingerprint de linha inteira muda ao adicionar colunas. Risco: nova
   publicação com assets fica bloqueada. Rollback: pausar mutações, preservar
   schema/objetos/snapshots e corrigir adiante; nunca reabrir drafts ou upload.
3. **Vercel / projeto Preview, após autorização de deploy:** framework Next.js,
   instalação `npm ci`, build `npm run build`, Node compatível com Next 16/Sharp
   (usar Node 22 no projeto). Configurar NEXT_PUBLIC_SUPABASE_URL e
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY do staging, LINKAPSI_SITE_URL com a
   URL temporária estável, LINKAPSI_PUBLICATION_MODE=snapshots,
   LINKAPSI_ALPHA_EDITOR=true, LINKAPSI_MUTATIONS_PAUSED=true inicialmente.
   Não adicionar service role. Esperado: build e leituras funcionais. Verificar
   logs e ausência de erros de schema; liberar mutações apenas para homologação.
   Rollback: release compatível com snapshots; jamais legacy após 003.
4. **Supabase Auth / URL Configuration + SMTP:** Site URL igual à URL temporária;
   permitir exatamente ORIGEM/auth/callback e
   ORIGEM/auth/callback?next=/redefinir-senha. Configurar SMTP/templates reais.
   Testar com duas contas sintéticas no mesmo navegador do fluxo PKCE:
   cadastro/confirmação/login/logout, recuperação, link expirado/reutilizado,
   sessão renovada/revogada. Esperado: destinos fixos, mensagens corretas e
   sessão inválida sem acesso. Rollback: pausar liberação, restaurar configuração
   Auth anterior registrada; nunca enfraquecer allowlist para contornar falha.
5. **Aplicação Preview + clientes anon/A/B:** seguir casos 10–13 de cycle-02.md,
   substituindo upload positivo por expectativa de API 503 e Storage direto
   negado. Testar rascunho privado, todos os campos/blocos/templates após reload,
   URL/slug duplicado, salvar após publicar, falha de publicação, publicar,
   despublicar, aba concorrente e dados/IDs anteriores. Testar acesso direto às
   RPCs/drafts/assets entre contas e anon. Esperado: nenhum rascunho exposto e
   snapshot independente. Registrar evidências sem tokens. Falha: pausar
   mutações e corrigir antes de qualquer cliente.
6. **Navegador / PO:** validar 320/375/390/768/1024/1440, overflow, teclado,
   foco, erros, contraste, composição da landing e templates provisórios.
   Só depois autorizar expressamente teste acompanhado, informando ausência
   de upload. Nenhum domínio definitivo ou produção está autorizado.

## Checklist para primeira cliente

- [ ] Staging configurado, preservação conferida e SQL expressamente autorizado.
- [ ] Auth real, recuperação e persistência aprovadas com evidências.
- [ ] Duas contas/anon comprovam RLS, isolamento e ausência de drafts públicos.
- [ ] Publicação/despublicação, slug e independência do rascunho aprovados.
- [ ] Jornada e responsividade/teclado verificadas; nenhuma falha crítica conhecida.
- [ ] PO aceita templates provisórios e teste sem upload.
- [ ] PO autoriza disponibilização; ambiente externo validado.

**Próxima ação:** executar a lista de homologação em staging autorizado. A classificação só muda após evidência real.
