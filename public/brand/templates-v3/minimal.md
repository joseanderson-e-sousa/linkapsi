# Minimal — especificação v3
Referência visual aprovada: references/minimal-approved.png. A prancha contém desktop e mobile; molduras de navegador e telefone não fazem parte da página.

## Composição
Centralizado, retrato circular, nome e credenciais, frase em itálico, CTA ameixa e links em cartões suaves. Ondas discretas nos cantos, ramo lateral no desktop e inferior no mobile.

## Tokens propostos para reproduzir a prancha
Fundo #FCF7F9, texto #26232E, ação #68264F, superfície #F4E8EF, detalhe #E8D6E2. São aproximações de implementação, não amostras exatas da imagem. Títulos Georgia (fallback local), corpo Inter, system-ui. Fonte editorial alternativa somente se licenciada e disponível. Nome 44–64 px desktop, 32–40 px mobile; corpo 16–18 px, credenciais 14–16 px; line-height 1.5 corpo, 1.12 títulos.

## Layout
Container máximo 1200 px, margem automática, padding 32–64 px desktop e 20–24 px mobile. Ações com altura mínima 48 px, gap 12–16 px, raio 12–20 px conforme prancha. Desktop >= 1024 px; tablet 768–1023 adapta colunas; mobile < 768 empilha sem overflow. Minimal limita conteúdo central a 640 px e retrato a 240 px desktop / 160 px mobile. Elegance usa 44/56% no hero e foto mobile 4:3; Essence usa 50/50% no hero e grade de cards 4/2/1 conforme espaço. Alturas fluidas, nunca fixar página à altura da tela.

## Assets
Usar grafismos opcionais em public/brand/templates-v3/minimal-decor.svg, decorativos e sem capturar cliques. Retrato real do profissional com object-fit: cover e posição ajustável se suportada. Recortes com CSS border-radius ou clip-path; fallback retangular arredondado. Sem foto: iniciais ou composição sem retrato, sem imagem fictícia. Logo somente se enviado pelo profissional.

## Dados e interação
Renderizar nome, CRP, bio, especialidade, links e blocos existentes; não inventar credenciais, serviços, frases ou imagens. CTA principal apenas se configurado; demais links preservam ordem e destino. Não duplicar ações. Se faltar seção, omitir e recompor espaçamento. Cores e fontes personalizadas somente conforme propriedades persistidas existentes. Validar contraste de combinações.
