# Elegance — especificação v3
Referência visual aprovada: references/elegance-approved.png. A prancha contém desktop e mobile; molduras de navegador e telefone não fazem parte da página.

## Composição
Desktop dividido: retrato vertical à esquerda com recorte curvo, conteúdo à direita; nome editorial, credenciais, frase, CTA terracota e links. Mobile: retrato superior em arco e painel creme sobreposto. Rodapé de atributos somente se fornecidos.

## Tokens propostos para reproduzir a prancha
Fundo #FAEEDF, texto #33241D, ação #934C30, superfície #F4E3D2, detalhe #D9B99D. São aproximações de implementação, não amostras exatas da imagem. Títulos Georgia (fallback local), corpo Inter, system-ui. Fonte editorial alternativa somente se licenciada e disponível. Nome 44–64 px desktop, 32–40 px mobile; corpo 16–18 px, credenciais 14–16 px; line-height 1.5 corpo, 1.12 títulos.

## Layout
Container máximo 1200 px, margem automática, padding 32–64 px desktop e 20–24 px mobile. Ações com altura mínima 48 px, gap 12–16 px, raio 12–20 px conforme prancha. Desktop >= 1024 px; tablet 768–1023 adapta colunas; mobile < 768 empilha sem overflow. Minimal limita conteúdo central a 640 px e retrato a 240 px desktop / 160 px mobile. Elegance usa 44/56% no hero e foto mobile 4:3; Essence usa 50/50% no hero e grade de cards 4/2/1 conforme espaço. Alturas fluidas, nunca fixar página à altura da tela.

## Assets
Usar grafismos opcionais em public/brand/templates-v3/elegance-decor.svg, decorativos e sem capturar cliques. Retrato real do profissional com object-fit: cover e posição ajustável se suportada. Recortes com CSS border-radius ou clip-path; fallback retangular arredondado. Sem foto: iniciais ou composição sem retrato, sem imagem fictícia. Logo somente se enviado pelo profissional.

## Dados e interação
Renderizar nome, CRP, bio, especialidade, links e blocos existentes; não inventar credenciais, serviços, frases ou imagens. CTA principal apenas se configurado; demais links preservam ordem e destino. Não duplicar ações. Se faltar seção, omitir e recompor espaçamento. Cores e fontes personalizadas somente conforme propriedades persistidas existentes. Validar contraste de combinações.
