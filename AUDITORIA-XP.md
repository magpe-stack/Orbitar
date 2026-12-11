# Auditoria da economia — v1.16.51

Base: funções de catálogo e awardExperience da v1.16.50, sem alteração das regras.

| Fonte | XP |
|---|---:|
| Focar | 1 por minuto inteiro de cada novo registro |
| Fazer | 10 por tarefa concluída |
| Habituar | 5 por hábito e data ao atingir a meta |

O registro de recompensas impede repetição pela mesma chave. A gamificação deve estar ativa antes e depois da operação. Frações de minuto não são acumuladas entre sessões. Não há teto diário explícito nessa função; registros distintos podem gerar XP. Não se deve incentivar criação artificial de registros.

| Coleção | Itens | XP |
|---|---:|---:|
| Arsenal | 120 | 117150 |
| Elixires | 120 | 119550 |
| Pôsteres | 10 | 28500 |
| Vestimentas | 7 | 2100 |
| Total | 257 | 267300 |

São 5700 fragmentos a 5 XP. A vestimenta inicial custa zero. Medalhas (6) são concedidas por XP vitalício, última aos 2100 XP. Insígnias (12) dependem de novos registros em ferramentas específicas. Emblemas (12) dependem de coleções completas, mas somente Cosmos está associado a pôsteres; 11 emblemas ainda não têm caminho normal de aquisição.

267300 XP equivalem a 4455 horas de foco puro em minutos inteiros. Não equivalem ao tempo total de uso do aplicativo nem garantem todas as condecorações. Com 195 XP por dia, cinco dias por semana, são cerca de 5,27 anos (52 semanas/ano). O custo final é desconhecido enquanto os demais salões não forem integrados.

Compras consomem saldo, não XP vitalício. Não alterar preços, raridades ou dados salvos nesta etapa. Próxima etapa: simular perfis, incluindo dias sem uso, sem impor metas de tempo. Transcendência e Legado são propostas ainda não implementadas. Não reiniciar patrimônio nem penalizar descanso.

Verificação automatizada: tests/economy-audit.test.cjs. A auditoria é documental e não constitui teste de interface ou estudo de usuários reais.
