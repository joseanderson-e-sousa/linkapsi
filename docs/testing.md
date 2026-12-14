# Testes — RC1, 14/12/2026

Lint, typecheck e build aprovados; `npm test` 31/31; `test:routes` 3/3;
`npm audit` zero vulnerabilidades reportadas; `git diff --check` aprovado.
Migration incremental 006 e diagnóstico RC1 executados em PGlite descartável.
Nenhum teste escreveu no Supabase remoto.

`node tests/visual-preview.mjs alpha` inicia o simulador local. Em outro terminal:
`node tests/corrective-browser-qa.mjs --editor-only` valida imagens realmente
decodificadas, recarga, personalização, publicação e cinco larguras; resultados
em `docs/qa/rc1/`. Fixtures sintéticas, sem dados reais.
`node tests/browser-qa.mjs --functional-only` executa regressões existentes sem
reescrever capturas históricas; `--layout-only` verifica zoom 200% da landing.
O primeiro teste de zoom detectou overflow no cabeçalho; corrigido e retestado.
O Chrome precisou executar fora do sandbox gráfico do Windows na regressão.
Encerrar o simulador antes de rodar test:routes ou build.

Os testes de navegador usam HTTP simulado; PGlite verifica SQL/RLS, mas não
substitui Auth/SMTP/Storage reais. Roteiro de duas contas e limites:
[alpha-release-status.md](alpha-release-status.md).

---

# Testes — Ciclo 02

Checks locais desta release em 2026-12-01:
- npm run lint: aprovado.
- npm run typecheck: aprovado.
- npm run build: aprovado, Next 16.4.6.
- npm test: 15/15 aprovados.
- npm run test:routes: 2/2 aprovados (legacy e snapshots).
- git diff --check: aprovado.
- Migration inicial: hash Git a2f891ff850e6923664304e6a43221d7e4b55a7d
  idêntico ao HEAD.

Testes novos executam as ações reais com Supabase simulado: allowlist do draft,
ownership derivado da sessão, publicação/RPC após normalização, falha de RPC
preservando draft, despublicação sem salvar formulário, pausa de mutações e
sessão ausente. Auth cobre recuperação neutra, redirect canônico, validação de
sessão e callback com destinos fixos. Imagem pública testa bytes corrompidos e
PNG real entregue como WebP com no-store/nosniff.

PGlite agora compara integralmente os campos legados antes/depois da expansão
e executa os novos diagnósticos read-only antes/depois do cutover, além da
cobertura RLS existente. O runner HTTP inicia dois servidores sequencialmente,
um legacy e outro snapshots, com Supabase local simulado. Verifica ausência
de consulta à nova tabela no legado e ausência total de consulta a drafts no
leitor público novo, inclusive para snapshot inexistente. Inclui rotas de senha,
sessão ausente e bloqueio de upload cross-origin/gate desativado.

Não rodar test:routes junto com outro next dev neste diretório. Variáveis
NEXT_PUBLIC_* do runner apontam exclusivamente ao stub local; nenhuma escrita
de teste foi enviada ao Supabase remoto. Falhas intermediárias de codificação
de texto e regra de lint do harness foram corrigidas antes da execução final.

Auditoria: docs/audit-before.json registrou 11 ocorrências agregadas
(7 moderadas, 2 altas, 2 críticas). docs/audit-after.json registrou ZERO.
Next/eslint-config-next 16.3.6 → 16.4.6; cross-spawn 7.0.6 → 7.1.2;
source-map-js 1.2.1 → 1.3.0; zod 4.6.5 → 4.6.7;
typescript-eslint e subpacotes 8.70.1 → 8.74.0, incorporando minimatch
11.0.10 na cadeia corrigida. A atualização transitiva é declarada pelo pacote
pai compatível; não houve override forçado de major. Sem audit fix --force.
Zero ocorrências no catálogo consultado não comprova ausência de falhas.
[Release oficial Next](https://github.com/vercel/next.js/releases/tag/v16.4.6).

Limites: testes locais não homologam Auth/SMTP, PostgREST/Storage, RLS em Supabase
real, concorrência entre conexões, CDN ou deploy. Seguir cycle-02.md.
O histórico do Ciclo 01 abaixo permanece como registro, não resultado atual.

---

# Testes — Ciclo 01

Resultado final em 2026-11-28: lint, typecheck, build, os 7 testes de domínio/banco
e o teste HTTP de rotas aprovados. Migration inicial sem alterações e git diff
--check sem erros. Nenhuma homologação remota declarada.

Executar na raiz com Node 22 e dependências instaladas:

| Comando | Cobertura |
| --- | --- |
| npm run lint | ESLint |
| npm run typecheck | TypeScript sem emissão |
| npm test | 7 testes de domínio, imagens, PostgreSQL/RLS e diagnóstico |
| npm run build | Build de produção e compilação das rotas existentes |
| npm run test:routes | 1 teste HTTP de regressão com Next dev e Supabase simulado local |

Banco em PGlite descartável: migration inicial intacta + expansão + Storage +
cutover pendente. Testa backfill, atualização de backfill, isolamento de dois
usuários/anon, uma página por conta, slug publicado reservado, ausência de escrita
direta em snapshots, eventos inativos, URLs/tema/listas/limites na RPC, falhas sem
alterar publicação, edição independente e despublicação idempotente. Testa também
assets privados/publicados, proteção contra path de outro usuário no backfill e
impossibilidade de excluir imagem publicada. O diagnóstico SQL é executado e
verificado contra esse banco local, incluindo contagens exatas.

Domínio: CTA com/sem rótulo, WhatsApp, campos obrigatórios, URLs, listas, limites,
ownership de blocos/tema. Imagens: assinatura, MIME incompatível, tamanho,
traversal, arquivo truncado, dimensões e reencodificação PNG → WebP sem EXIF.

Rotas: /, /login, /cadastro, redirect /dashboard sem sessão, callback sem código,
slug inválido/inexistente e página pública com fixture. Confirma que o leitor
continua usando profiles/is_published e não acessa tabela ainda não homologada.
O runner sobe/encerra seus próprios serviços locais e não altera .env.local.
Não executar simultaneamente com outro next dev na mesma pasta.

Limite importante: NEXT_PUBLIC_* é incorporado no build. Uma tentativa inicial
de rodar regressão com next start e trocar apenas o ambiente falhou (404 da fixture)
e não isola o endpoint original. Foi substituída pelo teste com recompilação dev;
essa tentativa NÃO constitui homologação remota. O build de produção foi verificado
separadamente. Nenhuma escrita de teste foi enviada ao Supabase remoto.

Não homologados: Auth real (cadastro/email/login/logout), sessão autenticada no
dashboard, API Storage real, concorrência entre conexões Postgres, CDN e deploy.
PGlite simula schemas/roles de Auth e Storage, não seus serviços. A conferência
manual de Auth existente em auth-testing.md continua necessária em staging.

Achados: Docker local indisponível; PGlite permitiu testar SQL real sem remoto.
A instalação exigiu certificados do sistema e permissão de cache; nenhum TLS foi
desabilitado. Erros do harness de testes foram corrigidos (interop Sharp e chave
do resultado do diagnóstico), sem falha residual nas verificações finais.

Auditoria adicional de dependências em 2026-11-28: npm audit --json retornou
16 ocorrências agregadas (7 moderadas, 8 altas, 1 crítica), incluindo Next 16.3.6,
source-map-js, zod e minimatch/cadeias de ferramentas. Next/Tailwind/ESLint vieram
da base e não foram atualizados neste ciclo. O comando de instalação apresentou
contagem diferente; este registro usa a auditoria explícita posterior. Não foi
executado audit fix --force. Tratar atualização/homologação antes de produção;
build e lint aprovados não significam ausência de vulnerabilidades.
