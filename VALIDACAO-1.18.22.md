# Validação 1.18.22 — Persistência
- Recarrega Calculadora e Datadora após importação, evitando estado antigo em memória.
- Preserva preferências ausentes em backups parciais antigos; valores nulos explícitos continuam removendo a preferência.
- Recuperação idêntica limpa sinalizador de armazenamento inválido.
- Node: 343 testes, 341 aprovados, duas falhas legadas (Galeria e catálogo emocional). Sem testes de navegador.
- Assets congelados. Não certifica todos os rascunhos de formulários de ações nem restauração visual completa.
