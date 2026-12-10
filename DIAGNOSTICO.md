# Diagnóstico técnico — v1.13.1

Base: v1.12.16. Sem mudanças na lógica funcional, CSS ou esquema de backup. O cache PWA acompanha version.js.

## Evidências e prioridades

| Prioridade | Evidência | Estado | Etapa |
|---|---|---|---|
| Alta | app.js: inicialização mescla JSON local sem validateBackup; records/tags nulos são aceitos | Reproduzido em VM | 1.13.2 |
| Alta | app.js: save serializa o estado integral de cada aba; duas cópias independentes sobrescrevem alterações | Reproduzido em VM | 1.13.3 |
| Alta | applyOrbitarUpdate avisa que alterações não registradas serão descartadas | Inspeção estática | 1.13.4 |
| Média | save retorna false e sinaliza falha de gravação | Verificado em VM com exceção simulada; revisar chamadores | 1.13.6 |
| Média | dimensionChanges compara pelo nome | Inspeção estática | 1.13.8 |

## Critérios de aceitação

- Persistência: dados locais inválidos não podem ser sobrescritos silenciosamente; oferecer recuperação.
- Concorrência: alterações de uma aba não devem apagar as de outra; conflito deve ser comunicado.
- Rascunhos: inventariar formulários e testar restauração pelo JSON geral.
- Armazenamento: simular falhas e verificar feedback e preservação do estado.

## Limitações

Testes de diagnóstico em Node VM, com armazenamento simulado, não equivalem a testes completos de navegador. Chromium foi iniciado, mas a navegação localhost foi bloqueada (ERR_BLOCKED_BY_ADMINISTRATOR). Não houve validação visual dos temas, auditoria de segurança ou teste offline real. Os dois testes TODO são defeitos conhecidos, não correções; remover TODO após corrigir e verificar. Nenhum dado real do usuário foi utilizado.

## Atualização v1.13.2
Os dois testes TODO foram convertidos em regressões aprovadas. O bloqueio entre abas detecta alterações sequenciais, mas não é uma transação atômica. A validação inicial é estrutural básica; a abertura de backup mantém a validação completa existente.

## Atualização v1.13.3
Validação local completa, aviso de conflito, rollback de preferências brutas, flush de mapas antes da atualização, redução de gravações idênticas e aviso de viés nas correlações. Não foi implementada transação atômica, migração IndexedDB, identificação permanente de dimensões, criptografia ou persistência universal de formulários.
