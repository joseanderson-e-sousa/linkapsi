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
