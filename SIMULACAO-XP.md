# Simulação de XP — v1.16.52

Base: AUDITORIA-XP.md, custo atual de 267.300 XP, saldo inicial zero. Minutos inteiros efetivamente premiados, tarefas distintas e metas de hábitos premiadas. Cenários hipotéticos, não metas. 46 semanas ativas por ano (seis de pausa), sem penalidade.

| Perfil | Minutos/dia | Tarefas | Hábitos | Dias/semana | XP/dia | XP/ano | Anos (46 semanas) | Anos (52 semanas) | Horas de foco |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Casual | 30 | 1 | 2 | 3 | 50 | 6900 | 38.74 | 34.27 | 2673 |
| Moderado | 60 | 3 | 2 | 5 | 100 | 23000 | 11.62 | 10.28 | 2673 |
| Regular | 120 | 5 | 5 | 5 | 195 | 44850 | 5.96 | 5.27 | 2742 |
| Dedicado | 180 | 8 | 8 | 5 | 300 | 69000 | 3.87 | 3.43 | 2673 |
| Intensivo | 360 | 10 | 8 | 5 | 500 | 115000 | 2.32 | 2.06 | 3210 |

Anos são estimativas contínuas; horas de foco arredondam para dias ativos completos. Não representam horas totais de uso. Não garantem medalhas, insígnias ou emblemas; 11 emblemas ainda não possuem caminho normal de aquisição. O custo futuro dos salões é desconhecido. Não há mudança de preços, regras, interface ou JSON. Próxima etapa: avaliar alternativas de equilíbrio sem penalizar pausas nem incentivar registros artificiais.

Reprodução: `node scripts/simular-xp.cjs`.
