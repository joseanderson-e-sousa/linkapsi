# RC1 — checklist de produção e retomada

Atualização: 14/12/2026. **Não liberado.** Nenhum deploy/push/SQL remoto realizado.
Fonte de resultados: [alpha-release-status.md](alpha-release-status.md).
001–006 já executadas pelo PO; não reaplicar. Estrutura confirmada pelo PO não
substitui testes reais de Auth, Storage, PostgREST e isolamento.

Verificações desta etapa: 33/33 testes (9 domínio, 19 integração com mocks/fetch
interceptado, 4 renderer, 1 cenário PostgreSQL/PGlite com múltiplas asserções RLS).
Build, lint, typecheck e diff check aprovados; audit sem vulnerabilidades.
`npm run test:routes`: 3/3 aprovados após isolar os gates e a credencial da fixture
do `.env.local`; histórico das duas tentativas iniciais registrado no status.
Chrome real com backend simulado: 96 medições/capturas e 9 fluxos gerais; ciclo
corretivo com 8 fluxos aprovado, inclusive zoom/X/Y na reexecução. Nenhuma dessas
evidências constitui teste em produção. Capturas nas pastas `docs/qa/rc1/` e
`docs/qa/product-experience/`; seis larguras, sem overflow detectado. Revisão
visual humana e acessibilidade completa permanecem pendentes.

## P0 — assinatura e ciclo das imagens

- [x] Restaurar retorno do path depois de upload + atestado.
- [x] Validar transporte do token pelo SDK instalado sem expor credenciais.
- [x] Diagnóstico local revela token expirado; Storage real rejeita assinatura.
- [ ] Comparar assinatura com o segredo correto e conferir estado da chave.
- [ ] Homologar INSERT do escritor e RPC de atestado reais.
- [ ] Homologar foto/logo, preview, recarga e publicação nos três templates.
- [ ] Comprovar isolamento real A/B/anônimo e snapshot independente.
- [ ] Aprovar e implantar renovação automática da credencial antes de produção.

### Procedimento único de diagnóstico seguro

No terminal do projeto: `node scripts/diagnose-asset-writer.mjs --verify-secret`.
Abrir Supabase → Project Settings → JWT Keys → Legacy JWT Secret **do mesmo
projeto configurado na aplicação**. Colar somente na entrada oculta do terminal;
Enter encerra, Ctrl+C cancela. Não usar argumento, chat, log, variável pública ou
site de decodificação de JWT. Limpar clipboard/histórico do clipboard depois.
O script só mantém o segredo em memória; JavaScript não garante apagar cópias
anteriores do heap. Não há persistência ou geração de credencial.

Resultados compartilháveis: `localSignatureMatches`, `secretTooShort`,
`secretHasOuterWhitespace` e estado HS256 no painel. `false` na assinatura indica
que **o token não foi assinado com os bytes fornecidos**; conferir projeto/cópia
antes de atribuir causa. `true` não comprova que o Supabase ainda confia nessa
chave. Expiração é independente da comparação HMAC. Não decodificar o segredo
como base64 nem remover whitespace silenciosamente.

`node scripts/diagnose-asset-writer.mjs --probe` consulta somente leituras no
projeto Supabase configurado; token vai exclusivamente ao serviço de destino,
nunca o segredo original. Redirects proibidos. Adicionar `--production` para
precedência de env de produção. Em rede com CA corporativa, usar o Node com
`NODE_OPTIONS=--use-system-ca`; nunca desabilitar TLS. HTTP 403/permission denied
é esperado para leitura do escritor e não justifica ampliar grants. HTTP 400
signature indica autenticação, não RLS. O probe não testa escrita nem atestado.

Após assinatura esclarecida, provisionar credencial válida pelo processo
administrativo aprovado; atualizar somente `LINKAPSI_ASSET_WRITER_TOKEN`,
reiniciar Next e repetir envio pela aplicação. O script não modifica `.env.local`.
Não acrescentar `sub`, `kid`, `aud` ou `iss` por tentativa e erro. `kid` identifica
uma chave; não transforma HMAC incorreto em assinatura válida. A chave ECC criada
pelo Supabase não permite exportar a chave privada para emissão local.

### Emissão sustentável — proposta para decisão do Tech Lead

O token manual atual não se renova. A aplicação falha fechada (503) quando
ausente/expirado; não tenta service_role. Uma validade maior apenas adia o problema.

Proposta ainda **não implementada nem aprovada**: emissor administrativo separado,
com chave assimétrica importada no projeto e custodiada fora do runtime da aplicação,
preferencialmente em serviço de assinatura/KMS compatível. Emissor autentica a
identidade de workload do backend e fixa `role=linkapsi_asset_writer`, algoritmo,
issuer/audience homologados, `kid`, `iat` e expiração curta. Nunca aceita papel,
claims arbitrários ou dados de usuário enviados pelo cliente. App obtém somente
JWT restrito, renova antes de expirar, com cache limitado e falha fechada.

Risco: a chave aceita pelo projeto pode assinar outros papéis; comprometimento do
emissor é crítico. Exige isolamento, identidade forte, auditoria, alarmes de
renovação/expiração, rotação e teste de indisponibilidade. Não armazenar Legacy
Secret na Vercel como solução. Não criar endpoint de assinatura público.

Migração proposta: aprovar desenho → ambiente de homologação → importar chave
com autorização específica → testar gateway/INSERT/atestado/negações A/B → integrar
renovação server-side → canário → remover token manual após sobreposição validada.
Manter RLS/grants atuais. Reversão desliga novos uploads e preserva leitura e
snapshots. Não revogar chaves usadas por sessões reais automaticamente.

Não está comprovada incompatibilidade do papel dedicado com Supabase gerenciado.
Documentação suporta custom roles e publishable + JWT customizado. Não substituir
a arquitetura apenas por causa deste erro.

## Vercel — configuração exata, somente após autorização de deploy

Project Settings → Build and Deployment: framework Next.js, raiz do repositório,
Node.js 22.x, instalação `npm ci`, build `npm run build`, output padrão Next.js.
Não fazer upload de node_modules Windows: Sharp precisa da distribuição Linux
instalada no build. `/api/assets` já usa runtime Node.js. Homologar Sharp no Preview
depois de autorizado; build Windows não comprova execução Linux.

Project Settings → Environment Variables: separar Development/Preview/Production.
Preview deve usar projeto de homologação e origem estável próprios. Não conectar
branch a deploy automático antes da autorização. Nunca copiar credencial de
produção para ambientes de teste.

| Nome | Visibilidade / valor a configurar |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Pública; URL do projeto correspondente ao ambiente |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Pública; publishable do mesmo projeto |
| LINKAPSI_SITE_URL | Servidor; origem HTTPS canônica, sem path/barra final |
| LINKAPSI_PUBLICATION_MODE | Servidor; `snapshots` no banco com cutover executado |
| LINKAPSI_ALPHA_EDITOR | Servidor; `true` após homologação do editor |
| LINKAPSI_EXTENDED_APPEARANCE | Servidor; `true` após homologação 006 |
| LINKAPSI_VERIFIED_UPLOADS | Servidor; `false` até resolver e homologar upload |
| LINKAPSI_ASSET_WRITER_TOKEN | Segredo server-only; provisório em homologação, não solução de renovação |
| LINKAPSI_MUTATIONS_PAUSED | Servidor; `false` normal, `true` em manutenção coordenada |

Variáveis NEXT_PUBLIC entram no build. Alterações na Vercel devem ser aplicadas
em novo deployment autorizado; restart local após mudanças de token. Nenhuma
variável SMTP/Legacy Secret/service_role é necessária à aplicação.

Upload: corpo binário limitado a 4 MiB, sem base64; output normalizado também
4 MiB. Vercel documenta limite de payload de 4,5 MB; não aumentar o teto do app.
Objetos legados podem ter até 5 MiB e precisam de teste real de entrega: resposta
grande também está sujeita ao limite da plataforma. Não declarar esse caso aprovado.
Confirmar memória/tempo sob imagens 4096 px antes da liberação. Origin do POST
deve corresponder a LINKAPSI_SITE_URL. Não liberar wildcard CSRF/allowedOrigins.

## Supabase / SMTP — ações agrupadas do responsável

1. Project Settings → JWT Keys: conferir estado e identidade da chave, sem rotacionar
   ou revogar. Storage → page-assets: privado, 5 MB, JPEG/PNG/WebP. Não mudar grants.
2. Authentication → URL Configuration: Site URL = origem canônica HTTPS.
   Redirect URLs: `ORIGEM/auth/callback` e
   `ORIGEM/auth/callback?next=/redefinir-senha`; testar a representação gerada
   pela SDK. Localhost somente no ambiente de desenvolvimento. Sem wildcard geral.
3. Authentication → Email/SMTP Settings: SMTP próprio, host/porta/usuário/senha,
   remetente e domínio verificados. Configurar DNS exigido pelo provedor e limites
   de envio adequados. Manter confirmação de e-mail; conferir senha mínima de
   acordo com os 8 caracteres exigidos pelo app. Testar e-mails reais; mensagem
   neutra de recuperação não confirma envio.
4. Preparar duas contas sintéticas A/B com caixas controladas. Usar sessões
   isoladas e registrar evidências sem cookies, tokens, senhas ou dados pessoais.

## Matriz de homologação real pendente

| Fluxo | Evidência exigida |
| --- | --- |
| Auth | Cadastro, e-mail, confirmação, login inválido/válido, logout, sessão expirada, recuperação e senha nova; rotas privadas bloqueadas |
| Foto/logo | POST 200 com path, atestado existente, GET privado 200/WebP/no-store/nosniff; alpha do logo e ausência de EXIF |
| Editor | Crop/zoom/X/Y; preview decodificado; salvar e recarregar; templates e cores/fontes/botões/ícones/blocos persistentes |
| Snapshot | Publicar em A, abrir anônimo; substituir/remover apenas no draft não muda página antiga; republicar atualiza; despublicar revoga entrega |
| Isolamento | B não lê draft/asset privado de A, não salva referência estrangeira, não edita/publica A; anônimo não lê draft |
| Escrita direta | Usuário comum não insere/atualiza/exclui objetos nem atesta; testar somente objetos sintéticos autorizados |
| Visual | 320/375/390/768/1024/1440, três templates; teclado, foco, labels, contraste, zoom e movimento reduzido; aprovação humana |
| Hospedagem | Smoke test no Preview autorizado: origem, callback, cookies, Sharp Linux, payload, erro de credencial e rollback |

Nenhum teste local substitui esta matriz. SMTP, duas contas e deploy não foram
homologados nesta etapa. Capturas locais usam navegador real e backend simulado.

## Rollback e operação

Antes de promover, guardar release compatível com schema 001–006 e variáveis de
cada ambiente no gestor de segredos. Em incidente: desabilitar uploads; se necessário
pausar mutações; preservar leitura pública. Reverter somente para build compatível
com snapshots. **Não voltar a legacy**, excluir imagens ou desfazer migrations.
Tokens embutidos em deployments anteriores podem estar expirados: conferir antes
de rollback. Validar leitura pública e fluxos autenticados depois da reversão.
Monitorar taxas de 401/403/502/503, categoria storage/attestation e expiração sem
logar tokens. Objetos órfãos privados não são excluídos automaticamente (P2).

## Fontes oficiais consultadas em 14/12/2026

- [Custom roles no Storage](https://supabase.com/docs/guides/storage/schema/custom-roles).
- [JWT customizado com publishable e accessToken](https://supabase.com/docs/guides/auth/jwts).
- [Estados, importação e rotação de signing keys](https://supabase.com/docs/guides/auth/signing-keys).
- [SMTP próprio](https://supabase.com/docs/guides/auth/auth-smtp).
- [Limites das Vercel Functions](https://vercel.com/docs/functions/limitations).
- Guia instalado Next.js: `node_modules/next/dist/docs/01-app/02-guides/environment-variables.md`.
