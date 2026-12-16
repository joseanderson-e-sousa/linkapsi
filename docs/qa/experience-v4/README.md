# DEV-EX-001 — Templates V4

Implementação local sobre `feat/alpha-mvp`, base `d391ac8` (RC2). Referências:
`docs/design/product-experience/experience-v4/README.md` e `templates/`;
comparativo mobile aprovado como referência principal, com desktop individual
de Essence centralizado. Aguardando validação visual do responsável pelo produto.

## Alterações

- `src/components/public-templates.css`: Elegance com foto ampla e transição curva,
  texto à esquerda/foto à direita no desktop; Minimal circular, sem decoração e
  composição horizontal no desktop; Essence centralizado, fotografia em arco e
  decoração orgânica discreta. CSS público isolado e responsivo por container.
- `src/components/public-page.tsx`: cards arredondados V4, preservando a opção reta.
  Renderer, filtros de links, imagens privadas e contratos de snapshot mantidos.
- `src/lib/template-presets.ts`: paletas V4 para novos usos e redefinição explícita;
  fontes suportadas mantidas. Nenhuma regravação de temas antigos.
- `src/app/dashboard/editor.tsx`: trocar composição preserva tema salvo; restaurar
  estilo continua sendo ação explícita, com confirmação quando há personalização.
  Após salvar o onboarding, a seleção também preserva o tema recém-salvo.
- Seleção, onboarding, dashboard, prévia e demos recebem V4 pelo renderer existente.
  Landing e estrutura do editor mantidas. Sem imagens das referências em produção,
  credenciais fictícias em páginas reais ou marca Linkapsi nas páginas públicas.
- Fixture e teste corretivo existentes atualizados para a nova semântica de seleção.
  QA focado em `tests/experience-v4-browser-qa.mjs`, sem dependências adicionais.

## Verificação local

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | Passou |
| `npm run typecheck` | Passou |
| `npm test` | 33/33; domínio, integração, renderer e PostgreSQL/RLS simulado com PGlite |
| `npm run build` | Passou |
| `npm run test:routes` | 3/3: legacy, snapshots e alpha, com stub local |
| Chrome, três templates a 320/390/1440 px | Sem overflow; foto e logo decodificados |
| Textos longos/20 blocos e ausência de foto/logo/links | Três templates, mesmas larguras, sem overflow |
| Teclado e contraste | Foco visível nos links; testes de contraste AA das paletas passaram |
| Edição/troca de template | Nome, cor personalizada, imagens e links preservados; snapshot publicado independente |
| Prévia/publicação | DOM semântico equivalente após republicar, normalizando apenas query privada de imagem e serialização SSR |
| Onboarding | Preset aplicado antes do primeiro salvamento; tema salvo preservado nas trocas seguintes |

Os testes de navegador usam `node tests/visual-preview.mjs alpha` e
`node tests/experience-v4-browser-qa.mjs`. `--functional-only` repete somente os
fluxos funcionais e conserva as evidências da matriz visual anterior.
`--onboarding-only` verifica apenas a seleção inicial e a preservação após salvar.

A primeira comparação literal de HTML apontou diferença de serialização SSR;
o teste foi corrigido para comparar estrutura, atributos, estilos e conteúdo.
O Chrome precisou de execução fora do sandbox para inicializar seu processo
gráfico. Nenhum teste acessou Supabase remoto. As fotografias e logotipos nas
capturas pertencem à fixture sintética existente.

## Evidências

| Template | Mobile 390 px | Desktop 1440 px |
| --- | --- | --- |
| Elegance | [Captura](elegance-390.png) | [Captura](elegance-1440.png) |
| Minimal | [Captura](minimal-390.png) | [Captura](minimal-1440.png) |
| Essence | [Captura](essence-390.png) | [Captura](essence-1440.png) |

Também disponíveis: capturas a 320 px, `editor-preview-1440.png`,
`onboarding-templates-390.png` e métricas em [browser-results.json](browser-results.json).
Capturas mobile/desktop revisadas visualmente; revisão humana continua pendente.

## Limites e estado

Sem alterações em banco, migrations, RLS, Storage, autenticação ou dependências.
Sem commit, push, deploy ou operação remota. Alterações e capturas preexistentes
do usuário preservadas; novas capturas restritas a esta pasta.

Testes locais/simulados não homologam Supabase remoto nem prontidão de produção.
A validação visual do produto e a homologação real A/B continuam pendentes.
DEV-EX-002 e DEV-EX-003 não executadas.
