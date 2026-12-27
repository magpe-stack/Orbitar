# Orbitar v1.20.6 — Filtros da órbita

- A barra-resumo substitui o formulário permanente. A janela nativa usa as cores do tema, campos alinhados e seletores em duas colunas nos tamanhos de desktop. Os rótulos não são partidos; em espaços reduzidos, as seções se alternam por abas.
- Período, direção temporal, etiqueta, oito ações e sete status são conservados. O período Personalizado conserva os campos De e Até e a validação temporal.
- Os filtros são editados como rascunho. Aplicar filtros confirma; X e Esc descartam. Limpar filtros restaura os padrões no rascunho e, quando aplicado, retorna à visão geral.
- O seletor universal de etiquetas permanece reutilizado. O estado de status já persistido continua com o mesmo esquema; falhas de gravação não alteram a seleção previamente aplicada. O fluxo de backup, as fichas, a gamificação e o cofre não tiveram alteração de esquema.

Validação: 446/446 testes da suíte incremental aprovados; a suíte histórica completa teve 736 aprovações em 749 testes, com as mesmas 13 falhas da v1.20.5. Os testes verificam a aplicação e cancelamento, a atualização orbital ao vivo, os filtros de ação e status, etiquetas, período personalizado, falhas de gravação e as regras de layout. A validação visual em navegador real permanece pendente.

Após publicar, verificar o alinhamento no desktop, temas claros e escuros, tamanho de letra e dimensões de janela diferentes, seleção de etiquetas, datas personalizadas, cancelamento e aplicação. ZIP incremental cumulativo para sobrepor ao repositório existente, preservando os ativos.
