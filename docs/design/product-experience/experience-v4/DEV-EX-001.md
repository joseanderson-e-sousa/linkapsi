# DEV-EX-001 — Implementar os três templates V4 sobre o RC2 existente

Atue como engenheiro full stack sênior do Linkapsi. Execute esta tarefa incrementalmente na branch feat/alpha-mvp. Não crie outro projeto. Base de referência d391ac8 (core RC2 funcional, commit já enviado), confirme a base real e preserve alterações locais existentes. Leia AGENTS.md, documentos de produto/design e os arquivos diretamente relacionados aos templates e à renderização. Consulte as referências em docs/design/product-experience/experience-v4/README.md e templates/. O editor/ contém mockups para a etapa seguinte, não é autorização para redesenhá-lo inteiro agora.

## Objetivo
Substituir o visual dos três templates pelas composições V4 aprovadas, integrando o que já funciona na seleção, onboarding, editor, preview e página publicada. A experiência deve parecer uma página profissional de psicologia, não uma lista genérica de links.

## Requisitos
- Elegance: foto principal ampla, transição curva para conteúdo, composição editorial à esquerda com retrato à direita no desktop.
- Minimal: fotografia circular, leitura limpa, espaçamento generoso e blocos discretos; adaptar a composição desktop à respectiva referência.
- Essence: fotografia em arco, formas orgânicas discretas e acabamento acolhedor. Os três templates precisam ser estruturalmente diferentes.
- Implementar layouts reais usando React, CSS responsivo e dados existentes. Reutilizar renderer compartilhado; não duplicar regras de publicação/preview. Não usar imagens de referência como interface, fotos, fundos ou composição pronta.
- Respeitar valores personalizados já persistidos, incluindo foto, logo, texto, cores, links, fontes suportadas, ícones e controles de aparência. Manter IDs dos templates se compatíveis. Presets só para novos usos/redefinição explícita; não apagar dados existentes ao trocar template.
- Usar referências como direção visual; não inserir marca Linkapsi na página pública, menu/CTAs, métricas, credenciais fictícias ou recursos novos vindos do mockup. Não usar dados reais de pacientes. Garantir que foto ausente, textos longos, links ausentes e muitos blocos não quebrem o layout.
- Manter tokens administrativos do Design System isolados dos tokens dos templates; manter imagens seguras e existentes, rascunho independente da publicação e acessibilidade. Preservar contraste, foco, links válidos, navegação sem teclado preso.
- Atualizar seleção/onboarding e prévias/miniaturas/demos existentes com os mesmos layouts V4, evitando prometer um visual que não corresponda à página real.
- Manter a landing, autenticação e estrutura funcional do editor. Não criar editor livre, não implementar novos controles de fonte/recorte ou upload de background neste bloco. Apenas preservar as personalizações atuais e organizar estilos de modo que a próxima etapa possa ampliar essas opções.
- Preservar segurança: chave Supabase nativa exclusivamente server-side, validação de usuário/propriedade, Sharp/WebP, atestado, bucket privado e isolamento RLS. Não exibir/requisitar credenciais. Não alterar schema/RLS/Storage ou migrations existentes; se algo exigir alteração, documente e pare nesse ponto para aprovação. Não aplicar SQL remoto, não fazer deploy/commit/push. Não sobrescrever mudanças locais nem adicionar screenshots de QA antigos sem necessidade.
- Não instalar dependências sem necessidade. Evitar reauditoria de todo o sistema, pesquisa ampla ou refatorações alheias. Não repetir bateria extensa de navegador em todas as larguras quando não houver regressão; priorizar matriz objetiva abaixo.

## Aceite deste bloco
1. Prévia fiel e diferenciada de cada template, sem marca da plataforma.
2. Renderização mobile a 320 e 390 px e desktop a 1440 px, sem overflow; validar pelo menos um caso de conteúdo longo e foto ausente.
3. Com testes/fixture existentes, verificar mudanças de template sem perda de dados, foto e logo, edição e links, correspondência preview/página pública e preservação do snapshot publicado quando há alteração no rascunho.
4. Executar os comandos existentes de lint, typecheck, testes relevantes e build; corrigir erros desta tarefa e informar regressões preexistentes. Capturar uma evidência por template a 390 e 1440 px, em pasta específica docs/qa/experience-v4/, sem regravar capturas antigas; se os testes existentes exigirem outro fluxo, rodar as verificações focadas disponíveis.
5. Atualizar a documentação de status com diferença entre testes simulados/locais e Supabase remoto. Não declarar pronto para produção sem validação real.

## Relatório final (curto)
- O que foi alterado e arquivos principais.
- Testes executados, resultado e evidências.
- Pendências e passos manuais, se houver.
- Se houve alteração de banco ou dependência (esperado: não).
- Estado do git sem tokens ou variáveis privadas.
Pare após concluir esta tarefa. A próxima será DEV-EX-002 (Editor V2 e Background Studio).
