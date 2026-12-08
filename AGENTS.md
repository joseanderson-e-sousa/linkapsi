<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Linkapsi — execução do Alpha

- Projeto existente: não reinicializar. Decisões atuais em `docs/product.md` e
  `docs/decisions.md` prevalecem sobre requisitos antigos incompatíveis.
- Preservar alterações do usuário e a migration inicial; evoluir incrementalmente.
- Ciclo 01: infraestrutura, persistência, validações e testes; sem Design System/editor.
- Uma página por conta. profiles/links serão rascunhos privados; published_pages
  será a única fonte pública após a transição. Publicar somente campos permitidos.
- Autenticar ações no servidor; ownership via auth.uid() e RLS. Não expor segredos.
- Não conectar telas a tabelas/RPCs ainda não homologadas. Não aplicar SQL remoto,
  fazer push/reset/clean ou executar ações destrutivas sem autorização específica.
- `supabase/pending/` contém a troca incompatível com a aplicação atual: seguir
  os gates em `docs/database.md`; não aplicar automaticamente junto à expansão.
- Imagens privadas e imutáveis, validadas e normalizadas no servidor; nunca
  sobrescrever/excluir arquivos referenciados pela publicação.
- Verificar lint, typecheck, test, build e test:routes. Registrar limites:
  testes locais não comprovam o banco remoto.

## Identidade visual e Design System — fonte oficial

- `docs/design/` é a fonte oficial das decisões de identidade visual e Design
  System. Estas diretrizes integram `docs/design/AGENTS.design.md` e complementam,
  sem substituir, as regras técnicas acima. `docs/product.md` e
  `docs/decisions.md` continuam regendo produto, arquitetura, segurança e gates.
- Antes de editar interfaces, ler `docs/design/design-system.md`,
  `docs/design/design-tokens.json`, `docs/design/design-decisions.md`,
  `docs/design/templates.md` e `docs/design/acceptance.md`; consultar também
  `docs/design/brand-guidelines.pdf` para aplicação da marca.
- O manual rege a marca; o Design System rege a UI. Para valores de UI,
  `design-tokens.json` prevalece sobre cores das imagens e valores históricos,
  inclusive hover e borda ainda presentes no manual. `docs/design/archive/`
  é histórico, não fonte de tokens atuais. Preservar os materiais oficiais.
- Auditar o código antes de implementar; reaproveitar componentes, rotas,
  autenticação, banco e RLS. Não reconstruir a aplicação nem ampliar o MVP.
- Usar `public/brand/logos/logo-horizontal-principal.svg` como marca principal
  e os assets oficiais de `public/brand/`. Não redesenhar a marca nem inventar
  elementos de identidade. Respeitar proporções, proteção e redução do manual.
- Respeitar as versões instaladas de Next.js, React, TypeScript, Tailwind e
  Supabase. `docs/design/integration/tokens.css` é referência: auditar e adaptar
  ao Tailwind instalado, sem duplicar temas. Usar Lucide React quando compatível
  e disponível no escopo autorizado; esta documentação não autoriza instalação.
- Aplicar Inter nos pesos 400/500/600/700, cores e estados oficiais; ações com
  roxo sólido e gradientes apenas em grafismos institucionais, conforme o DS.
- Separar UI administrativa e estilos públicos. As páginas públicas dos
  profissionais não devem exibir marca/assinatura Linkapsi nem receber paleta
  institucional obrigatória. A adequação do legado fica para etapa visual
  autorizada; não alterar agora publicação, autenticação ou gates do banco.
- Não introduzir endosso visual PsicoMachine sem aprovação. Não implementar
  Premium, pagamentos, analytics, domínio próprio ou captação de leads.
- `docs/design/references/landing-page-approved.png` rege a composição da
  landing; a prancha complementar não a substitui. A referência de autenticação
  é provisória: preservar fluxos e validações existentes; textos promocionais,
  senha mínima e opção de lembrar sessão não são requisitos técnicos aprovados.
- Não tratar imagens rasterizadas como interfaces editáveis, fotografias das
  pranchas como assets finais de usuários, ou layouts pendentes como aprovados.
  Seleção de template, assistente, dashboard, editor, prévia, publicação,
  configurações e layouts finais de Elegance/Minimal/Essence aguardam aprovação.
- Na implementação autorizada, validar os estados dos componentes, teclado,
  foco visível, labels, erros associados, contraste WCAG 2.2 AA e movimento
  reduzido. Testar 320, 375, 768, 1024 e 1440 px sem overflow, além dos fluxos
  existentes, recuperação/redefinição de senha e verificações técnicas acima.
  Reportar resultados reais, bloqueios e pendências, sem presumir homologação.
- Ciclo 03 (DEV-008) autorizado pelo usuário: implementar fundação visual,
  tokens, Inter, Lucide React, componentes com uso imediato, landing aprovada
  e adequação visual das interfaces existentes, preservando seus contratos.
  Adequar assinatura/metadados públicos, URL configurável e mensagens ao modo
  de publicação ativo. Esta autorização supera somente a restrição temporária
  de implementação visual do Ciclo 01. Editor completo, layouts finais dos
  templates, cutover e Ciclo 04 não estão autorizados; preservar todos os gates
  técnicos, de segurança, autenticação, banco e arquitetura.

- Sprint Alpha autorizada em 2026-12-07: implementar localmente onboarding,
  editor por propriedades, dashboard e versões provisórias dos três templates,
  além de migrations incrementais e testes. Esta autorização supera as restrições
  temporárias de UI/editor acima; layouts continuam provisórios. SQL remoto,
  cutover definitivo, push, deploy e disponibilização exigem autorização específica.
