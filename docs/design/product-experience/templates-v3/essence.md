# Essence — especificação v3
Referência visual aprovada: references/essence-approved.png. A prancha contém desktop e mobile; molduras de navegador e telefone não fazem parte da página.

## Composição
Hero desktop em duas colunas com foto recortada organicamente; quatro cards em grade, CTA em terracota, card secundário verde; seção sobre em duas colunas quando houver conteúdo e foto adicional. Mobile: hero empilhado com onda, cards em lista e seção sobre.

## Tokens propostos para reproduzir a prancha
Fundo #F7EEDD, texto #34492B, ação #8A4C32, superfície #E4E9D8, detalhe #78865F. São aproximações de implementação, não amostras exatas da imagem. Títulos Georgia (fallback local), corpo Inter, system-ui. Fonte editorial alternativa somente se licenciada e disponível. Nome 44–64 px desktop, 32–40 px mobile; corpo 16–18 px, credenciais 14–16 px; line-height 1.5 corpo, 1.12 títulos.

## Layout
Container máximo 1200 px, margem automática, padding 32–64 px desktop e 20–24 px mobile. Ações com altura mínima 48 px, gap 12–16 px, raio 12–20 px conforme prancha. Desktop >= 1024 px; tablet 768–1023 adapta colunas; mobile < 768 empilha sem overflow. Minimal limita conteúdo central a 640 px e retrato a 240 px desktop / 160 px mobile. Elegance usa 44/56% no hero e foto mobile 4:3; Essence usa 50/50% no hero e grade de cards 4/2/1 conforme espaço. Alturas fluidas, nunca fixar página à altura da tela.

## Assets
Usar grafismos opcionais em public/brand/templates-v3/essence-decor.svg, decorativos e sem capturar cliques. Retrato real do profissional com object-fit: cover e posição ajustável se suportada. Recortes com CSS border-radius ou clip-path; fallback retangular arredondado. Sem foto: iniciais ou composição sem retrato, sem imagem fictícia. Logo somente se enviado pelo profissional.

## Dados e interação
Renderizar nome, CRP, bio, especialidade, links e blocos existentes; não inventar credenciais, serviços, frases ou imagens. CTA principal apenas se configurado; demais links preservam ordem e destino. Não duplicar ações. Se faltar seção, omitir e recompor espaçamento. Cores e fontes personalizadas somente conforme propriedades persistidas existentes. Validar contraste de combinações.
