# Equilíbrio econômico — v1.16.53

Estudo comparativo, sem mudança nas regras de produção. Base: 267300 XP e 46 semanas ativas anuais. Preservar preços, patrimônio, saldo e XP vitalício anteriores.

Cenário A: economia atual. Cenário B: bônus hipotético de 100 XP por dia com alguma atividade elegível, sem sequência, prazo, perda ou obrigação de uso diário. Não há bônus em dias sem atividade. O bônus é simulado, não concedido pelo aplicativo. Reduzir todos os preços proporcionalmente encurtaria a jornada, mas não reduziria a razão entre durações e poderia desvalorizar compras anteriores. O cenário B reduz a disparidade relativa, porém pode estimular registros artificiais e visitas diárias; não deve entrar em produção sem revisão dos critérios e aprovação. Uma alternativa futura é recompensar marcos pessoais cumulativos sem calendário.

| Perfil | Atual (anos) | Cenário B (anos) |
|---|---:|---:|
| Casual | 38,74 | 12,91 |
| Moderado | 11,62 | 5,81 |
| Regular | 5,96 | 3,94 |
| Dedicado | 3,87 | 2,91 |
| Intensivo | 2,32 | 1,94 |

Reproduzir: `node scripts/equilibrar-xp.cjs`. Testes: `node --test tests/xp-balance.test.cjs`. Estimativas de aquisição, não de conclusão de todas as condecorações; demais salões não integrados. Nenhuma alteração na interface, JSON ou recompensas reais. Próxima etapa: revisão dos critérios de conquista.
