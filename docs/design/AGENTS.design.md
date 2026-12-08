# Instruções permanentes de design — Linkapsi
Integre estas instruções ao AGENTS.md existente na raiz, sem substituir regras anteriores.
- Antes de editar interfaces, leia docs/design/design-system.md, design-tokens.json, design-decisions.md, templates.md e acceptance.md.
- Audite o código existente; reutilize autenticação, banco, RLS, rotas e componentes. Não reconstrua o projeto.
- Use public/brand/logos/logo-horizontal-principal.svg como marca principal. Não redesenhe a marca.
- Tokens atuais prevalecem sobre o JSON histórico e sobre cores das imagens. Manual rege a marca; Design System rege a UI.
- Next.js, React, TypeScript, Tailwind e Supabase: respeite versões instaladas. Use Lucide React quando compatível.
- Separe UI administrativa e estilos públicos. Nunca exiba marca Linkapsi nas páginas públicas.
- Não implemente Premium, pagamentos, analytics, domínio próprio ou captação de leads.
- Não trate referências rasterizadas como interface nem layouts pendentes como aprovados.
- Teste lint, typecheck, build, responsividade e fluxos existentes; reporte resultados reais e pendências.
