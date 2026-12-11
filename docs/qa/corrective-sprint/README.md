# Sprint corretiva — templates e imagens

Implementação incremental local de 11/12/2026. A aprovação visual definitiva é
do usuário. Nenhum push, deploy, SQL remoto ou ativação de gate foi executado.
As alterações preexistentes foram mantidas.

## Capturas principais e comparação individual

As imagens são capturas do renderer funcional, com dados fictícios, retrato
sintético e monograma demonstrativo. Não são recortes das pranchas. As pranchas
originais foram abertas e comparadas visualmente durante a implementação.

| Captura | Comparação com a prancha aprovada |
| --- | --- |
| [Elegance desktop](elegance-1440.png) | Retrato lateral dominante com borda curva, coluna editorial, frase em itálico, CTA terracota e links empilhados. Informações adicionais seguem abaixo para preservar conteúdo real. O recorte e a botânica vetorial são aproximações, não cópias fotográficas da prancha. |
| [Elegance mobile](elegance-375.png) | Retrato em arco no topo, painel creme sobreposto, nome/credenciais centralizados e links editoriais. Descrições e textos longos aumentam a altura; não truncamos conteúdo para caber no telefone da referência. |
| [Minimal desktop](minimal-1440.png) | Composição central, retrato circular ampliado, nome editorial, CTA ameixa e cards claros. Ramo lateral e ondas inferiores. Logo fornecido aparece adicionalmente; a prancha não exemplifica esse caso. |
| [Minimal mobile](minimal-375.png) | Mesma hierarquia central, círculo fotográfico, espaçamento e lista de ações. Bio e demais propriedades fornecidas continuam abaixo das ações, embora não estejam visíveis na prancha original. |
| [Essence desktop](essence-1440.png) | Hero em duas colunas, retrato com curva orgânica, credencial em cápsula e quatro cards em linha. Card verde usa tom escuro para contraste. Seção sobre mantém conteúdo profissional; não insere fotografia de consultório fictícia na página de uma usuária. |
| [Essence mobile](essence-375.png) | Foto superior ampla, painel orgânico sobreposto, frase central, cards compactos e seção sobre. Sem largura fixa ou overflow nas cinco larguras verificadas. |

Referências: [Elegance](../../design/product-experience/templates-v3/references/elegance-approved.png),
[Minimal](../../design/product-experience/templates-v3/references/minimal-approved.png),
[Essence](../../design/product-experience/templates-v3/references/essence-approved.png).

## Limites visuais para revisão humana

Georgia é o fallback editorial aprovado disponível no projeto; não foi instalada
uma fonte nova. Fotografias, nomes, textos e monograma da demonstração diferem
dos da prancha. Folhagens/ondas são vetores próprios, sem textura fotográfica
extraída das referências. Não há propriedade de título profissional independente
nem fotografia adicional de ambiente no contrato atual: não foram inventados
esses dados ou criadas propriedades fora do escopo de foto profissional/logo.
A segunda fotografia da seção sobre do Essence permanece uma diferença em
relação à prancha e exige definição de conteúdo/contrato se for indispensável.
Portanto, estas capturas não constituem homologação visual ou equivalência pixel a pixel.

## Editor e upload

- [Editor com fotografia](editor-fotografia-1440.png).
- [Seleção e recorte](upload-recorte-1440.png).
- [Fotografia processada](upload-concluido-1440.png).
- [Logotipo carregado](upload-logotipo-1440.png).
- [Preview desktop](editor-preview-desktop-1440.png).
- [Preview mobile](editor-preview-mobile-375.png).
- [Estilo original restaurado](editor-estilo-original-1440.png).
- [Remoção no rascunho](upload-remocao-375.png).

Os testes de navegador usam a aplicação real com Auth/Storage/RPC simulados
em memória, exclusivamente em localhost. Verificam envio binário e recorte no
servidor, substituição, logo transparente, salvamento, preservação da publicação,
aplicação de preset, cancelamento de confirmação, restauração e publicação.
O preview e a página pública continuam usando PublicPage; o endpoint privado
somente acrescenta autenticação para leitura de imagens não publicadas.

As larguras 320, 375, 768, 1024 e 1440 foram capturadas para cada template.
Os relatórios JSON registram scrollWidth e inputs sem label; não houve overflow
da página ou controles sem label nos cenários capturados. Isso não equivale a
auditoria completa de leitor de tela/WCAG ou homologação de combinações arbitrárias.

## Segurança e liberação

Consulte [procedimento de upload verificado](../../verified-uploads.md) e
`supabase/pending/20261211000500_verified_assets.sql`. A migration local adiciona
atestado privado de arquivos e papel escritor restrito; as policies de bloqueio
dos clientes comuns continuam ativas. PGlite verifica essas permissões, rejeição
de paths estrangeiros/não atestados e preservação dos snapshots ao remover imagens.

Ainda exigem intervenção autorizada: staging real, drift de policies, emissão e
rotação da credencial restrita, aplicação de SQL pendente, testes com duas contas
reais e aprovação visual. Testes locais não homologam banco remoto nem Storage real.

## Artefatos de demonstração

O retrato foi gerado com a ferramenta integrada ImageGen e salvo em
`public/demo/professional-synthetic.png`. Prompt e procedência estão em
[public/demo/README.md](../../../public/demo/README.md). O monograma de teste foi
rasterizado a partir de texto; nenhum asset oficial foi substituído.
