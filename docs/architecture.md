# Atualização RC1 — 14/12/2026

O escritor vigente usa o papel restrito `linkapsi_asset_writer` e a 005;
clientes autenticados não inserem diretamente em Storage. Novos uploads têm teto
de 4 MiB, confirmação de atestado e decodificação privada no browser. 006 amplia
tema/ícones sem alterar o renderer compartilhado, ownership ou snapshots.
Consultar `verified-uploads.md` e `alpha-release-status.md` para os gates atuais.
As seções históricas abaixo não substituem o contrato de assets verificados.

---

# Arquitetura

Next.js 16.4.6 App Router, React, TypeScript e Tailwind; manter a estrutura atual.
Server Actions autenticam via Supabase getUser; SSR mantém cookies e proxy.ts
renova sessão. Cliente público sem cookies e sem cache persistente.
Variáveis locais identificadas: URL e publishable key. Nenhuma conexão
administrativa disponível ou verificação administrativa remota realizada.

- profiles: identidade, proprietário, slug desejado e conteúdo em edição.
- links: blocos/links em edição, posição e ícone. Cards reutilizam título/URL;
  outros blocos exigirão contrato explícito em ciclo posterior.
- published_pages: uma linha por perfil, slug publicado e snapshot JSONB v1.
- events: preservada, sem coleta ou escrita de clientes.
- Storage: bucket privado page-assets, caminhos por usuário/tipo/UUID.

Publicação é RPC transacional: autentica proprietário, valida conteúdo, seleciona
campos permitidos e substitui snapshot. Não recebe JSON arbitrário. Rascunhos
não têm leitura pública após cutover. Escrita em blocos trava o perfil; publicação
usa a mesma trava. Operações concorrentes podem exigir retry limitado por deadlock.

Ciclo 02 prepara leitor/escritor de snapshots sob gate server-only
LINKAPSI_PUBLICATION_MODE. Padrão legacy não consulta novas tabelas/RPCs;
snapshots só será ativado em ambiente homologado. Salvar draft preserva publicação,
status/URL vêm de published_pages e publish/unpublish usam RPC autenticada.
Recuperação de senha usa Supabase PKCE e destinos internos fixos.
Contrato, limites, rollout e rollback em [cycle-02.md](cycle-02.md).

## Imagens

JPEG/PNG/WebP até 5 MiB; sem SVG, GIF ou animação. prepareImage, no servidor,
verifica assinatura, decodifica, limita a 4096 por eixo/16 megapixels, remove EXIF
e reencoda WebP. O handler preparado envia resultado com MIME image/webp, UUID
novo e upsert:false. MIME/tamanho também são restritos pelo bucket.

Dono insere/lê seu diretório, sem UPDATE/DELETE. Apenas paths do snapshot vigente
ganham SELECT público. Download público usa handler sem cache, cliente
anon e Storage download; nunca getPublicUrl no bucket privado ou URL assinada
duradoura no snapshot. Handler verifica MIME/tamanho e nosniff; está preparado em /api/assets, desabilitado no modo legacy.
Arquivos já baixados não podem ser revogados.

RLS e limites do bucket não decodificam bytes: um cliente autenticado pode chamar
Storage diretamente e falsificar MIME. Antes de habilitar a UI, o fluxo de
publicação deverá baixar e normalizar cada imagem selecionada com prepareImage,
salvar o resultado em novo path imutável e só então publicar esse path. O handler
de entrega também valida/normaliza bytes, sem confiar apenas no MIME.
Validação binária via API Storage real permanece um gate de integração.

Trocar foto cria outro objeto; anterior continua disponível enquanto publicado.
Limpeza automática fica pendente: verificar referências em drafts/snapshots e
usar API Storage, nunca apagar só metadados SQL. URLs externas legadas são
preservadas, mas disponibilidade continua dependente do provedor externo.

Referências: [RLS do Storage](https://supabase.com/docs/guides/storage/security/access-control),
[downloads privados](https://supabase.com/docs/guides/storage/serving/downloads).


No Ciclo 02, revalidação/normalização antes da publicação está integrada.
Isso não é uma garantia binária transacional para clientes que chamem Storage/
RPC diretamente; ver gate de imagens e concorrência em cycle-02.md.
