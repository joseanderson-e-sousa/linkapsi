# Continuidade — 14/12/2026

O upload agora usa `SUPABASE_SECRET_KEY` somente no módulo server-only
`src/lib/server/asset-writer.ts`. A sessão do usuário continua obrigatória na
rota, incluindo origem, autenticação, finalidade e proprietário; Sharp continua
normalizando para WebP antes do Storage e a RPC de atestado continua obrigatória.
O navegador mantém apenas a chave publicável e as policies existentes continuam
bloqueando escrita direta. A migration pendente
`supabase/pending/20261214000700_native_secret_upload.sql` revoga o papel JWT
legado e concede o atestado somente a `service_role`; ela não foi executada
remotamente. Configurar `SUPABASE_SECRET_KEY` no ambiente server-side e remover
`LINKAPSI_ASSET_WRITER_TOKEN`; não registrar o valor nem incluí-lo no Git.

# Diagnóstico RC1 atual — 14/12/2026

001–006 executadas pelo responsável; não reaplicar. Configuração atual possui
gate e token, diferentemente do histórico abaixo. Token HS256 expirado e probe
real de Storage com HTTP 400 / signature. Causa criptográfica ainda pendente
da comparação segura do segredo. `node scripts/diagnose-asset-writer.mjs
--verify-secret` recebe segredo somente em terminal com entrada oculta. Não gera
tokens nem grava segredos; `--probe` opcional faz somente leituras no Supabase.
Não usar `auth.getUser()` como validador conclusivo do escritor sem usuário.

Retorno do path restaurado após edição de diagnóstico ter removido esse retorno.
Logs mantêm categorias fixas (signature/credential/authorization/storage/attestation),
sem imprimir mensagens arbitrárias do provedor. SDK usa `accessToken`, com teste
de transporte para Storage e RPC. Isso não corrige uma assinatura inválida.

Procedimento de diagnóstico, renovação proposta e gates de produção:
[rc1-production-checklist.md](rc1-production-checklist.md).
Resultados atuais: [alpha-release-status.md](alpha-release-status.md).

---

# Histórico: Atualização RC1 — 14/12/2026

Novos envios e bytes normalizados: **4 MiB**, abaixo do limite padrão de payload
da hospedagem. Leitura/validação de objetos antigos mantém 5 MiB. A UI recebe a
disponibilidade do servidor e seleciona a referência somente após atestado e
decodificação da entrega privada no navegador. Falha preserva a seleção anterior.
Não muda publicação até publicar explicitamente. Neste checkout, gate de uploads
e token restrito estavam ausentes; 005 remota não verificada. Procedimento atual:
[alpha-release-status.md](alpha-release-status.md). O histórico abaixo descreve
o fluxo original com teto de 5 MiB.

---

# Upload verificado — sprint corretiva, 11/12/2026

Implementação local; nenhuma alteração remota executada. Depende dos gates
001–004 já documentados em database.md e da migration pendente
`supabase/pending/20261211000500_verified_assets.sql`.

O mecanismo de papel via JWT segue a [documentação oficial de custom roles no
Storage](https://supabase.com/docs/guides/storage/schema/custom-roles).
Aqui os grants são explícitos e mínimos: não herdamos anon/authenticated, pois
as policies restritivas da 004 precisam continuar bloqueando esses papéis.

## Fluxo implementado

O browser envia o arquivo original por POST autenticado, com origem canônica
verificada. O servidor limita a leitura a 5 MiB, valida assinatura e decodifica
JPEG/PNG/WebP estático com Sharp (até 4096 por eixo e 16 megapixels). Aplica
orientação, recorte validado e normaliza para WebP sem EXIF/GPS. Logo mantém
transparência e proporção; fotografia oferece zoom e deslocamento horizontal/vertical.

Cada envio recebe UUID novo no caminho `user-id/photo|logo/uuid.webp`.
O cliente do usuário não escreve em Storage. O papel dedicado
`linkapsi_asset_writer` pode somente inserir em page-assets e chamar a RPC
de atestado. Não recebe leitura dos perfis, UPDATE/DELETE de objetos, BYPASSRLS,
service_role ou acesso direto à tabela privada de atestados.

O servidor registra SHA-256 dos bytes normalizados, dono e finalidade depois
do upload. Só retorna o path após o atestado. Falhas podem deixar objetos órfãos
privados; não há limpeza automática. O hash é evidência de processamento; a
imutabilidade do Storage impede troca dos bytes após o atestado. Isso pressupõe
que a credencial restrita permaneça exclusivamente no backend confiável.

Enviar não salva o perfil. Salvar rascunho seleciona/remove paths pela RPC
transacional existente, com revisão, conferindo dono, finalidade e atestado.
Trocar template só modifica template/tema. Publicar valida novamente os paths.
Remover significa retirar a referência do rascunho, nunca excluir o objeto.
Snapshots anteriores permanecem intactos. Referências antigas não atestadas
precisam de novo envio antes de republicar; não são apagadas nem migradas silenciosamente.

GET público continua sem cookies e sujeito à RLS dos snapshots. GET com
`draft=true` exige sessão válida e path do próprio usuário; ambos são no-store,
nosniff e revalidam/normalizam os bytes. Nenhuma URL assinada é persistida.

## Intervenção manual necessária — não executar sem autorização

1. Autorizar staging, comparar drift/policies/grants e confirmar backup, conforme
   database.md. Não aplicar o diretório pending automaticamente.
2. Homologar 001–004 e aplicar a 005 em staging autorizado. A 005 cria um papel
   novo e falha em colisão; não reutilizar papel existente sem auditoria.
3. Provisionar um JWT de curta duração com `role=linkapsi_asset_writer`, `exp`
   e audience/issuer compatíveis com o projeto. A emissão deve acontecer no
   ambiente administrativo seguro que já controla a assinatura do projeto.
   Não copiar o segredo de assinatura para a aplicação nem usar service_role.
   Validar que o gateway Auth/Storage/PostgREST do projeto aceita esse papel.
   Esta compatibilidade ainda não foi comprovada pelo simulador local.
4. Guardar somente esse token restrito como `LINKAPSI_ASSET_WRITER_TOKEN`, em
   segredo server-side; nunca NEXT_PUBLIC, repositório, chat ou logs. Definir
   rotação antes da expiração; credencial ausente/expirada falha fechada.
5. Configurar `LINKAPSI_SITE_URL` com a origem HTTPS canônica, além dos gates
   snapshots e alpha editor. Habilitar `LINKAPSI_VERIFIED_UPLOADS=true` somente
   após homologação; é falso por padrão. Não houve mudança em .env.local.
6. Testar duas contas reais: inserir via app, proibir escrita direta, tentativa
   de path estrangeiro, leitura privada/anon, logo transparente, arquivo falso,
   imagem animada, excesso de bytes/pixels, recorte, substituição, remoção,
   publicação, despublicação e conflito entre abas. Confirmar que policies extras
   não concedem UPDATE/DELETE ao papel escritor e que snapshots não mudam ao salvar.
7. Produção, cutover e deploy exigem autorização separada e aprovação visual.

Desabilitar o gate interrompe novos envios; não remove objetos nem publicações.
Não existe rollback destrutivo automático.

## Reproduzir localmente

`node tests/visual-preview.mjs alpha` sobe Next em 3100 e simulador em 3101.
`node tests/corrective-browser-qa.mjs` usa Chrome headless local e grava capturas
em `docs/qa/corrective-sprint/`. Os tokens do simulador são deliberadamente falsos,
apenas para localhost. O simulador não prova Auth/Storage reais; os testes PGlite
executam a migration e verificam SQL/RLS independentemente.
