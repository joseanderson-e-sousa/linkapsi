# Linkapsi — pacote de handoff parcial v1.0
Extraia na raiz do repositório (onde está package.json), mesclando docs/ e public/. Antes, faça commit ou backup. Não sobrescreva arquivos existentes sem comparar. Este ZIP não contém código da aplicação, credenciais ou AGENTS.md de raiz para evitar substituição acidental.

1. Abra o repositório no VS Code/Codex.
2. Peça ao Codex para ler docs/design/AGENTS.design.md e incorporar suas regras ao AGENTS.md existente (ou criar um se não houver).
3. Peça auditoria antes de importar tokens.css e adaptar ao Tailwind instalado.
4. Priorize fundação visual e landing aprovada; autenticação é referência entregue; demais layouts pendentes.

## Prompt inicial
Leia LEIA-ME-LINKAPSI.md e todos os documentos em docs/design. Audite o repositório existente, preserve a arquitetura e funcionalidades, integre as regras de design ao AGENTS.md e use os assets de public/brand. Configure os tokens e componentes reutilizáveis conforme as versões instaladas. Implemente a landing aprovada, preserve os fluxos de autenticação e sinalize layouts ainda não aprovados. Não reconstrua o sistema nem amplie o MVP. Execute verificações técnicas e reporte alterações e pendências.

## Estrutura
- public/brand: logos, ícones, grafismos originais.
- docs/design: manual PDF, tokens JSON, documentação Markdown, referências PNG, CSS de integração e arquivos históricos.
- docs/design/archive: versões históricas preservadas, não usar como fonte de tokens atuais.

Este é um handoff para iniciar implementação, não a etapa 08 definitiva. Não inclui layouts ainda não produzidos, fonte binária ou fotos de profissionais para produção. Imagens de referência não são interfaces editáveis. Não houve inspeção do código existente.
