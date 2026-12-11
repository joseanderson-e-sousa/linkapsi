# Handoff templates v3 — aprovado visualmente
Este complemento substitui somente as referências e especificações visuais dos templates em docs/design/templates.md e product-experience/02-templates.md e as seções de templates de preview.html v2. Requisitos funcionais anteriores e DS administrativo continuam vigentes. Não alterar arquivos históricos nem inventário v1. Atualizar AGENTS.md com essa precedência após autorização.

## Execução
1. Auditar renderer público, preview, schema, snapshots e propriedades persistidas. Mapear cada controle existente; reportar lacunas sem migração automática.
2. Implementar três composições distintas compartilhando componentes semânticos (identidade, links, foto, blocos). Usar mesmo renderer no preview e público, com fonte de dados apropriada a cada contexto. Isolar CSS dos templates.
3. Preservar edição estruturada, ordenação, visibilidade, URLs, sanitização, publicação e despublicação. Não alterar RLS, banco, auth ou arquitetura. Não adicionar Premium.
4. Não renderizar assinatura Linkapsi/PsicoMachine no público; metadados devem refletir profissional e regras de SEO existentes.
5. Não usar a prancha como background ou recortar fotografia fictícia para produção. Grafismos SVG são propostas independentes, opcionais; podem ser ajustados para fidelidade.
6. Entregar capturas reais de cada template em 375 e 1440 px com dados de teste autorizados, comparar lado a lado com prancha e reportar desvios.

## Aceite
- Três estruturas reconhecíveis, sem simples troca de cores.
- Testar 320/375/768/1024/1440 px; nomes longos, sem foto, sem logo, zero links, muitos links, bio longa e cores customizadas. Sem overflow, recortes de texto ou elementos vazios.
- Contraste WCAG AA, foco visível, teclado, semântica, alt de foto, alvo mínimo 44 px, decoração aria-hidden, movimento reduzido.
- Preview e página publicada consistentes para mesmo snapshot; alterações não publicadas não vazam.
- Executar lint, typecheck, test, build e test:routes conforme scripts; verificar fluxos reais quando ambiente autorizado.
- Não declarar homologação visual sem revisão humana.
