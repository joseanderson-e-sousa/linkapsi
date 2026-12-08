# Linkapsi — Design System v1.0
Human Tech / Flow. Essência: Profissionalismo sem complexidade. Slogan: Sua presença digital profissional em um único link.

## Fundamentos
Inter (SIL OFL 1.1; obter via next/font ou fonte oficial https://rsms.me/inter/). Pesos 400/500/600/700. Consulte design-tokens.json para valores completos; integration/tokens.css é referência de integração, não arquivo de aplicação instalado. Interface clara, roxo sólido nas ações, bordas discretas e sombras moderadas. Gradientes apenas em grafismos institucionais. Não incluir fonte binária neste pacote.

## Componentes
| Componente | Especificação |
|---|---|
| Button | Primary sólido, secondary lavanda clara, outline roxo, ghost neutro, destructive vermelho; 36/44/52 px; raio 10 px |
| IconButton | 44 × 44 px, nome acessível |
| Input / PasswordInput / Textarea | label permanente, borda input-border, raio 10 px, fonte 16 px mobile, erro associado, mostrar/ocultar senha |
| Select / Checkbox | teclado, label, foco visível, área de toque 44 px |
| Card / TemplateCard | superfície branca, borda decorativa, raio 12–16 px, padding 16–24 px |
| Dialog | máximo 480 px, raio 24 px, foco contido e restaurado, Escape, confirmação para ações destrutivas |
| Tabs | seleção com texto e indicador, teclado e semântica |
| Alert / Toast / Badge | cores semânticas, ícone e texto; anúncio acessível quando necessário |
| Avatar | circular, iniciais como fallback |
| Sidebar / Header / MobileNav | 248/64/64 px; safe area mobile; editor com navegação própria |
| Skeleton / EmptyState | preservar layout; orientar próxima ação |
| ColorPicker / ImageUpload | entrada acessível, validação de contraste/arquivo e feedback de erro |
| Tooltip / DropdownMenu / Accordion | complementares, apenas quando necessários |

Estados: default, hover, pressed, focus-visible, disabled, loading, error, success conforme aplicável. Foco com contorno visível e contraste adequado; loading impede envio duplicado. Lucide React 16/20/24 px, traço 1,75–2 px. Respeitar prefers-reduced-motion.

## Responsividade
Mobile-first, 320 px mínimo, grid 4/8/12 colunas, margens 16/24/32 px. Sidebar desktop a partir de 1024 px como referência de integração; navegação inferior mobile. Não reduzir desktop proporcionalmente. Formulários até 420 px. Landing até 1280 px.

## Acessibilidade
Meta WCAG 2.2 AA: texto normal 4,5:1, grande 3:1, controles e foco com contraste aplicável; teclado, labels, erros associados, texto alternativo, sem depender apenas de cor. Testar na implementação. Personalização pública deve orientar correção de contraste.
