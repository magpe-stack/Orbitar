# Orbitar v1.20.5 — Revisão de lançamento

## Validação automatizada

- 443 testes da suíte incremental aprovados em cópia de validação com os arquivos-base e ativos do projeto.
- Teste integrado: cadastrar crença, registrar origem e evidência, reinterpretar, planejar e observar experiência, revisar, associar ação e ferramenta, medir sessão com pausa, concluir sessão sem duração, calcular XP, consultar indicadores, consolidar tempo sem sobreposição, exportar e restaurar cofre.
- Teste de alternância Registros/Tempo: seleção exclusiva, manutenção dos filtros de Tempo e atualização de consultas.
- Teste de documentação: 25 marcos completos e 185 perguntas no FAQ.

A leitura do arquivo no teste integrado usa o validador estrutural simulado; a verificação SHA-256 e o cofre usam os módulos reais. Testes separados da suíte cobrem a validação estrutural e restauração. Não houve teste visual em navegador real nesta revisão nem auditoria de segurança independente.

A suíte histórica completa apresentou 733 aprovações em 746 testes (13 falhas). A execução da mesma suíte na v1.20.4.2 apresentou 730 aprovações em 743 testes e as mesmas 13 falhas, em verificações de versões, cache, menus, importação e módulos antigos. Assim, os três testes adicionados foram aprovados; não se observou nova falha nessa comparação. As falhas anteriores continuam abertas.

## Antes da publicação

1. Faça um backup do estado atual e preserve-o sem substituir.
2. Extraia o ZIP incremental cumulativo sobre a pasta do repositório Orbitar, preservando os demais arquivos e ativos.
3. Publique pelo GitHub Desktop e confirme que Sistema > Verificar apresenta a versão esperada.
4. Na versão instalada, confira o cofre e as janelas de senha: PIN de Ressignificar separado do acesso geral e da senha do backup.
5. Em uma ficha de teste, percorra as seis abas; verifique o tamanho da interface e as janelas de ajuda em diferentes temas e dimensões de tela.
6. Confira a Biblioteca, o retorno de uma ficha e os lembretes opcionais.
7. Conclua uma sessão sem duração e compare o saldo de XP, depois experimente uma sessão com pausa. Confira o Meu Dia e as consultas de Ressignificações.
8. Verifique se Dados continua apenas consultivo; campos de filtro e autenticação são permitidos, mas cadastros e edição de conteúdo pertencem a Ações, Ferramentas ou Configurações.
9. Exporte um backup de teste, restaure-o em ambiente separado e confira a reconstrução do índice privado após desbloquear o cofre. Preserve o backup real durante o teste.
10. Verifique abertura offline após a atualização do cache.

Publicação e validação visual no dispositivo do usuário permanecem pendentes.
