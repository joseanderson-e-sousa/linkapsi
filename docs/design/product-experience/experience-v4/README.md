# Linkapsi — Sprint Experience 1.0 | Referências V4

## Estado e precedência
- Base informada: branch feat/alpha-mvp, commit d391ac8 (RC2 core funcional).
- Os três templates V4 foram aprovados pelo responsável do produto; o comparativo mobile é a referência principal.
- As imagens individuais desktop e o painel conjunto detalham composição e proporções. O segundo Elegance é complementar.
- Editor V2: mockups produzidos para orientar a próxima etapa; aprovação visual final fica pendente.
- As especificações oficiais do Design System e decisões do produto prevalecem sobre detalhes incidentais dos mockups.
- A interface pública jamais mostra logotipo, assinatura ou marca-d'água Linkapsi. Menus, ícones ou texto de exemplo da referência não são requisitos de novas funções.
- NÃO usar as screenshots como interface, background ou foto de perfil real. São referências de direção visual.

## Templates
- Elegance: foto predominante em faixa superior no mobile, curva de transição suave para o conteúdo; desktop com composição editorial assimétrica (texto à esquerda, foto à direita), personalidade refinada. Priorizar contraste.
- Minimal: retrato circular, área de respiro, tipografia limpa, conteúdo organizado; no desktop, texto e fotografia podem dividir uma composição horizontal conforme referência, com alinhamentos consistentes.
- Essence: retrato em moldura de arco, formas orgânicas discretas, estética acolhedora. Composição natural, botões arredondados.

Cores sugeridas pelas imagens são presets iniciais, não cores fixas das páginas públicas. Foto, texto e links provêm dos dados reais da conta. Sem foto, usar o fallback acessível existente. Não exibir CRP, descrição, CTA, prova social ou link fictício em páginas reais. Separar a decoração do fundo personalizável.

## Ordem
1. DEV-EX-001 — Templates V4 e integração do renderer com preview/editor/landing.
2. DEV-EX-002 — Editor V2, alinhamento, fontes, crop e fundos personalizados (com controle de escopo; imagem de fundo exige validar domínio, Storage, atestado, snapshots e migration incremental segura).
3. DEV-EX-003 — QA Supabase real A/B, mobile, fluxo completo e implantação piloto na Vercel.

Use o prompt DEV-EX-001.md agora. Não executar as etapas 2 e 3 neste mesmo bloco.
