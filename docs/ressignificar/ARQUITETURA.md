# Ressignificar — arquitetura funcional e inventário
**Marco 1/25 · Orbitar v1.19.74 · Magpe Stack · 26/12/2026**

Este documento define a implementação progressiva; **o cadastro privado inicial está disponível**, enquanto as seis etapas do percurso continuam em apresentação. O domínio privado permanece isolado dos registros das ações existentes. O inventário verificável em [integracoes.json](integracoes.json) vincula esta especificação aos pontos existentes do código, com testes de referência.

## 1. Propósito e limites

Ressignificar será a nona entrada do menu Ações, após Avaliar. É um caderno de investigação pessoal, sem classificação clínica. Preserva a frase inicial e permite examinar a origem, reunir fatos e formular uma descrição contextualizada; não exige pensamento positivo, certeza sobre lembranças, mudança de convicção, exposição a situações difíceis nem conclusão de que a crença é falsa.

**Fonte indicada pelo idealizador:** [vídeo de João, residente em psiquiatria, conforme descrição fornecida por Naldo Magpe](https://www.youtube.com/watch?v=b4XEHUTnI4w). Referências de tempo fornecidas: origem 14:37–16:00; testemunha de defesa 16:01–17:24; contextualização 17:25–18:19. O vídeo não foi verificado diretamente nesta etapa; a especificação usa o resumo detalhado fornecido pelo idealizador. Referência complementar consultada no planejamento: [NHS — Thought record](https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/). Experiências voluntárias, revisão longitudinal e integração orbital são propostas próprias do Orbitar, não prescrições do vídeo. Não afirmar que a ferramenta trata doenças nem que substitui acompanhamento profissional.

## 2. Estado real da base v1.19.73

- `app.js` declara sete tipos de registros (`pages`) e oito entradas em Ações (`actionPages`, incluindo Orbitar). O menu Dados é explícito. A mera inclusão de um nome na lista não implementa um novo tipo: roteamento, cartões, validações, filtros e notificações têm ramificações próprias.
- O estado usa o JSON `orbitar.v1` em localStorage. `save()` compara a versão local previamente lida (`storageBaseline`), bloqueia divergências entre abas, valida a gravação e notifica a interface orbital. A restauração valida, prepara o cofre e substitui o estado. O backup geral inclui os conteúdos portáveis, com limite de abertura de 20 MB. O JSON comum **não é criptografado**.
- O cofre existente (`orbit/vault.js`) usa AES-GCM e PBKDF2 para credenciais do Orbit e tem limite próprio de tamanho. Não se deve reutilizar o formato de credenciais para textos, sessões e anexos de Ressignificar. A opção `includeVaultInBackup` controla apenas o cofre de credenciais; não deve excluir as fichas privadas involuntariamente.
- `temporal.js` aceita sessões dos cinco tipos com taxas de XP existentes. O agregador `summarize` usa intervalos com ordenação de bordas e prioridade entre atividades simultâneas. `dayTimeline` combina intervalos e marcações pontuais. A nova ação precisa de um adaptador temporal explícito; inserir indiscriminadamente o tipo em `rates` afetaria o jogo e não resolveria os registros sem duração.
- `renderMyDay` usa `dailyData`, `summarize`, `dayTimeline`, filtros de etiquetas e gráficos. Meu Dia deve receber os eventos autorizados diretamente das fichas, inclusive com análise pessoal geral desativada. Eventos de coleta analítica opcional não são a fonte do diário.
- A gamificação usa unidades inteiras (`3.600.000` unidades = 1 XP), créditos de tempo e `completionCredits` estáveis. O contador de fases é derivado de tempo creditado. Ressignificar terá 1 XP por sessão/revisão concluída, mas nenhum crédito de horas ou avanço de fase artificial.
- `orbitOverviewRows`, `orbitCardStatus`, `openOrbitalControl` e os agrupamentos orbitais projetam registros existentes. Gravidade Zero usa a projeção em `gravidade-zero.js`; não deverá manipular o conteúdo da crença.
- `activeActionEntries`, `warnActiveActionsBeforeUnload` e `dailyReminderRows` tratam ações ativas e lembretes. Revisão opcional deve ter data/hora real, e jamais lembrete para obrigar uma mudança emocional.
- `orbit/architecture.js` reúne conhecimento institucional e contexto analítico; o provedor configurado pode ser externo. Nenhuma descrição privada será enviada por padrão.
- A versão PWA é centralizada em `version.js`; o service worker carrega uma lista explícita de recursos. Os novos módulos e os auxílios precisam funcionar offline depois da instalação. A v1.19.74 altera somente metadados de versão e documentação.

## 3. Fronteiras de módulos (contrato para as próximas versões)

| Módulo proposto | Responsabilidade |
|---|---|
| `ressignificar/model.js` | Validação pura do domínio, IDs, eventos, migração e regras de transição. Nenhum DOM, rede ou acesso direto ao storage. |
| `ressignificar/vault.js` | Envelope criptográfico separado, codificação, autenticação, abertura e recriptografia. Nenhuma lógica de UI. |
| `ressignificar/store.js` | Fila de transações, cópia de trabalho na memória desbloqueada, persistência atômica junto ao estado e invalidação das projeções. |
| `ressignificar/help.js` | Catálogo de auxílio por identificador semântico, texto, exemplo e referência; cobertura testável de campos/controles. |
| `ressignificar/ui.js`, CSS próprio | Fichas, abas, busca, controles, navegação por teclado, confirmação e estado de salvamento. |
| `ressignificar/projections.js` | Projeções descartáveis para Meu Dia, Dados, Orbitar, Gravidade Zero, jogo e integrações. Sem exportar textos por padrão. |
| `ressignificar/analytics.js` | Cálculos puros de intervalos, contagens e séries; separação dos eventos operacionais e medidas opcionais. |

Nomes e divisão são contratos de projeto; podem ser refinados na etapa de protótipo desde que as fronteiras se mantenham. Não incluir scripts vazios no carregamento da PWA. Cada módulo só entra no service worker quando funcional e testado.

## 4. Modelo de domínio proposto (versão interna 1)

Todos os IDs são opacos, únicos e estáveis, gerados com fonte criptográfica; não conterão título, etiqueta, nome ou data. A ficha não é uma sessão, e uma sessão não é uma crença superada. Todo conteúdo do domínio, inclusive título, vínculo, histórico, opções pessoais e horário, deve estar no envelope protegido em repouso. A tabela abaixo especifica os campos conceituais, não o JSON final.

| Entidade | Mínimo e invariantes |
|---|---|
| Ficha | id, título, crença original, createdAt, updatedAt, situação/contexto, emoções opcionais, consequências percebidas, etiquetas por ID, arquivamento opcional. |
| Origem | Quatro respostas independentes, cada uma com texto opcional, desconhecido ou não respondido; hipótese explícita em vez de afirmação da intenção alheia. |
| Evidência | id, cardId, momento do registro, data do fato quando conhecida, descrição, local, comportamento, circunstâncias, referência opcional a outro registro/ocorrência. Nunca inventar fatos nem exigir certeza temporal retroativa. |
| Reinterpretação | id, cardId, instante, descrição contextualizada, referência à versão anterior. Preservar frase original e histórico de versões. |
| Experiência | id, cardId, descrição voluntária, relação opcional com outra ação, data de observação, resultado e observação. Nenhum resultado obrigatório. |
| Sessão | id, cardId, tipo reflexão/revisão, startedAt, lista de intervalos reais opcionais, estado operacional, completedAt ou pausedAt quando cabível, token de XP opaco. |
| Revisão | id, cardId, recordedAt, texto, convicção anterior/atual opcional (valor inteiro de 0 a 100, ou null), próxima revisão opcional com timestamp. Referenciar a sessão única; não gerar dois XP para a mesma revisão. |
| Evento | id, tipo, cardId e referência da entidade, recordedAt real, possível occurredAt histórico distinto; os eventos visíveis derivam da entidade, não de renderizações ou cliques não confirmados. |
| Preferências | Visibilidade genérica/individual, controles de análise local, lembretes e permissão de consulta pontual pelo Orbit. Padrão restritivo. |

A exclusão de uma ação vinculada não elimina uma reflexão: marcar referência indisponível, preservando as observações pessoais. Não copiar automaticamente o texto da ação original; mostrar somente no contexto desbloqueado e quando explicitamente escolhido. Excluir etiqueta deve limpar referências ou sinalizá-las numa transação, sem corromper o domínio protegido. Arquivar preserva a ficha e sessões; excluir remove seu conteúdo e projeções após confirmação. Não conceder novamente XP ao reabrir ou editar uma sessão anterior.

### Estados operacionais e eventos

- Uma ficha nova fica disponível como pendente, sem estabelecer que a crença esteja errada.
- Sessão: rascunho → executando ↔ pausado → concluído; cancelamento encerra sem recompensa. Sessões sem cronômetro podem ser concluídas diretamente com horário de conclusão e sem duração atribuída. Rascunho não equivale a atividade em andamento.
- Revisão futura é opcional; quando chega a data, pode sugerir pendência. Nunca exibir um semáforo emocional, nem cobrar que a convicção diminua. Uma sessão concluída pode gerar nova sessão futura com ID distinto.
- O semáforo reflete o estado operacional da sessão/revisão, não saúde, valor pessoal, progresso terapêutico ou intensidade da crença. Para várias sessões numa ficha, priorizar execução/pausa e, depois, revisão pendente, sem duplicar a ficha na visão geral.
- Registro de evidência/versão/revisão deve gravar o instante no commit. Se o fato histórico for de outro dia, o registro permanece no dia de inserção; apenas a data do fato informa a investigação. Não adivinhar horário histórico.

## 5. Projeto de privacidade e persistência

A etapa de segurança antecede a entrada de dados reais. O envelope novo será um campo dedicado no estado/backup (nome proposto `ressignificarVault`); não persistir projeções textuais em `state.records`, eventos analíticos, caches, logs, console, drafts em localStorage, histórico do Orbit, notificações, etiquetas públicas ou URL.

- Criptografar com Web Crypto e AES-GCM, chave dedicada derivada de segredo do usuário com sal independente, IV novo por gravação e versão autenticada do formato (AAD). Parâmetros KDF e limites fixados após teste da etapa 3. Não usar a chave do cofre de credenciais nem inventar uma criptografia própria. Segredo forte deve ser recomendado: PIN curto existente não garante resistência adequada a tentativa offline. Definir explicitamente a experiência de proteção e desbloqueio na etapa 3 antes de coletar dados, sem enfraquecer o login atual.
- Só materializar conteúdo em memória após desbloqueio, com falha fechada para autenticação, chave incorreta, JSON interno/schema inválidos ou envelope ausente/incompatível. Não substituir dados ilegíveis por vazio. Limpar projeções e telas privadas no bloqueio, troca de arquivo, falha de importação ou sessão encerrada.
- Mudança de senha e restauração exigem estratégia de abertura/recriptografia/falha atômica validada. Uma gravação assíncrona será serializada; se outra aba alterou o estado, preservar a versão válida, avisar e não sobrescrever. O commit somente confirma depois da persistência verificada. Backup/impressão/fechamento não podem afirmar êxito se o commit pendente falhou.
- `Salvar` com um clique inclui o envelope como conteúdo normal, independentemente da escolha de incluir credenciais da IA. Não criar segunda confirmação obrigatória nem exportar o conteúdo aberto. A criação de backup de texto claro, se vier a existir, será uma operação separada, explícita e avisada.
- Validar tamanho do envelope e do backup completo (limite atual de 20 MB), versão, IDs e inteiros antes da substituição. Backups antigos sem Ressignificar abrem como ausência legítima da nova área; aviso de substituição existente permanece. Backups mais novos que não podem ser lidos devem ser preservados, não truncados. Nunca prometer leitura por versões anteriores sem teste. Recuperação com senha do backup, autenticação, validação interna, possível recriptografia e commit precisam ocorrer antes da troca definitiva.
- Nenhuma transmissão ao provedor de IA por padrão. Autorização pontual, prévia, com prévia exata do trecho escolhido; consulta não deve inserir o conteúdo no histórico do Orbit, nos logs nem na análise de rotina. Revogar acesso a qualquer momento, sem prometer exclusão remota. Um manual explicará que criptografia em repouso não protege uma sessão desbloqueada, dispositivo comprometido ou cópia já exportada.
- Projeções genéricas (sessão, revisão, evidência) ocultam textos e títulos; o usuário escolhe se deseja a consulta detalhada na página dedicada ou impressão. Estatísticas e horários podem revelar padrões pessoais; informar isso e oferecer controle de exibição. Excluir, arquivar, restaurar e redefinir preferências têm consequências diferentes. XP agregado e token opaco do crédito podem permanecer no jogo; não incluir IDs reconhecíveis da ficha nem conteúdo no ledger público.

## 6. Integração com a matemática temporal e Meu Dia

A linha cronológica é requisito primário, com funcionamento mesmo se a coleta analítica geral estiver desligada. A página especializada é alimentada pelo domínio, não por eventos duplicados da análise geral.

- Registrar horário real de inserção de evidência, conclusão de reflexão, revisão e atividade temporizada. Se não houver duração, usar `null` e apresentar travessão; zero não representa duração desconhecida. Timestamps são inteiros em ms desde epoch, convertidos às preferências regionais na apresentação. Não usar minutos presumidos.
- Para sessão com duração, os intervalos reais são semiabertos [início, fim); pausas e tempo futuro não entram no total. Intervalo válido: início < fim ≤ instante atual. Quando cruzar meia-noite local, recortar em cada dia civil real (inclusive alteração de fuso/horário de verão). Usar data e horário completos em edição; não calcular manualmente.
- Dentro de um dia, o total consolidado é a medida da união dos intervalos, não a soma bruta. Exemplo: Fazer 09:00–09:25, Ressignificar 09:15–09:35; o total é 35 minutos, e não 45. Manter atribuição existente entre os cinco tipos; a Ressignificar recebe somente o tempo exclusivo quando houver sobreposição no quadro consolidado. A duração real individual da sessão pode ser mostrada separadamente e identificada. Não recalcular crédito temporal do jogo.
- Eventos pontuais aparecem com horário e duração ausente, sem alterar o total de tempo. Não exibir duas linhas de sessão quando o mesmo registro é visto por intervalo e conclusão no mesmo dia, salvo marcação distinta claramente identificada. Usar identificadores sem dependência de ordenação, e ordenação estável por instante + ID. No caso de uma sessão que atravessa dias, uma fatia identificada por sessão/dia; apenas um XP na conclusão final.
- `renderMyDay` integrará a projeção com `OrbitarTemporal.dayTimeline` e o total, gráficos diários e filtros. Se o detalhe de etiquetas estiver protegido, resolvê-lo apenas com domínio desbloqueado. A impressão será genérica por padrão e não exportará textos sensíveis sem opção expressa. A mesma fonte temporal será reutilizada pelos relatórios.
- Na página **Dados > Ressignificações**: abas Panorama, Crenças, Origens, Evidências, Evolução, Experiências e Revisões. Contagem de fichas distintas, sessões concluídas distintas, evidências e revisões; distinguir arquivadas, omitidas e ausentes. Convicção opcional de cada ficha é autorrelato, não métrica clínica. Traçar os pontos observados (sem interpolação obrigatória); não criar valores para dias faltantes, não imputar 0 nem somar crenças como "melhora". Comparar apenas registros da mesma ficha e informar intervalo/amostra. Correlações exploratórias são opcionais e não demonstram causalidade. Evitar rankings, metas ou penalização por crença.
- Panorama, Evolução, Reflexões, Ritmos, Descobertas, Correlações, Relatórios, Gerenciamento e Privacidade podem consumir somente o recorte autorizado. Preservar significado das páginas Tarefas/Hábitos/Ferramentas/Dimensões; não classificar reflexão como tarefa, hábito ou progresso psicológico automático.

## 7. XP e ligações com o ecossistema

- Reusar a unidade do jogo: 3.600.000 unidades internas = 1 XP. Por sessão concluída, `creditGameCompletion` com token opaco persistido no envelope e chave idempotente. Revisão como sessão tem o mesmo token, não outro prêmio. Sem crédito por criação, ausência, exclusão, reedição, diminuição de convicção ou quantidade de evidências.
- Não incorporar as durações de Ressignificar ao motor de horas de fase da gamificação. A duração opcional é apenas dado temporal. Gamificação desligada não acumula crédito retroativo automaticamente. Abrir, renderizar, sincronizar, restaurar ou editar não recompensa novamente. Uma conclusão salva com XP deve ser transação única (estado antigo ao falhar).
- Fazer/Habituar/Focar/Agendar/Lançar/Capturar/Avaliar: referência explícita a registro/ocorrência existente, com seletores e possibilidade de desvincular. Capturar poderá criar nova ficha somente com confirmação; não converter automaticamente. Avaliar não diagnostica. Uma experiência poderá criar tarefa, hábito, foco ou agendamento mediante escolha; criar vínculo não conclui a tarefa. A fonte da evidência é o registro real escolhido, e não conclusão automática da crença.
- Orbitar e Gravidade Zero recebem somente projeção genérica de estado. A ação aparecerá imediatamente após criação, com status operacional e título genérico; clique Ir para abre a ficha protegida. Gravidade Zero permanece uma única página de bolinhas, sem paginação nem prioridade baseada na convicção. Revisões futuras alimentam lembretes genéricos e facultativos; sessão ativa entra no aviso de fechamento.
- Memorizadora: criação voluntária de cartão contextualizado, sem copiar texto para armazenamento comum por padrão. Mapeadora: vínculos/representação voluntária, não exportar conteúdo sensível automaticamente. Periodizadora: intervalos de reflexão genéricos escolhidos pelo usuário. Demais ferramentas mantêm independência; nenhuma precisa ser alterada artificialmente para simular integração.
- Orbit: instruções sem diagnóstico, sem sugestão de memórias como fatos, sem garantia, sem humor em sofrimento pessoal, sem compulsão para experimentar. O Orbit pode formular perguntas de orientação e localizar fatos quando autorizado, nunca avaliar o valor do usuário. Manter as referências Manual Oficial e FAQ quando a pergunta for sobre o aplicativo.

## 8. Contrato de experiência e auxílio

- Protótipo desktop antes do domínio funcional, segundo marco. Manter tema ativo, tipografia e padrões do app. Seletores, fichas retráteis e ações em sequência previsível, títulos legíveis, botões compactos e alinhados. Sem barra de rolagem interna de ficha/janela: abas, paginação de listas, modos de edição e ajuda contextual em espaço reservado. A navegação cronológica de Meu Dia preserva impressão contínua. Nenhum conteúdo é cortado para forçar a dobra.
- Ficha: abas Crença, Origem, Evidências, Reinterpretação, Experiências, Evolução. Ajuda relacionada ao campo ou comando, não parede de texto. Colocar botão de auxílio separado do controle principal (não aninhar botões) em todos os campos e botões próprios da ação, inclusive filtros, abas, editar, excluir, salvar, confirmar/cancelar, datas e ações de rodapé. Em controles genéricos, explicar finalidade e relação com a reflexão em vez de inventar fundamentação clínica. Tooltip não substitui texto de auxílio.
- Cada entrada do catálogo contém ID semântico estável, rótulo, resumo da teoria contextualizado, instrução, ao menos um exemplo concreto fictício e referência quando pertinente. Para rótulos operacionais, resumo do princípio e exemplo de uso. Auxílio fechado por padrão, um aberto por vez, com `aria-expanded` e `aria-controls`; teclado, foco preservado, Escape fechar quando aplicável. Não alterar campos, timers, status ou persistência ao abrir/fechar. O comando principal continua com um clique.
- Cobertura verificável: todo controle próprio e cada campo têm auxílio; as exceções são os próprios botões de ajuda (evitar recursão) e elementos sem interação. Testar a cobertura automaticamente, juntamente com nomes acessíveis, ordem de foco, contraste, leitura, comprimentos longos, oito temas/modos claro e escuro, zoom e diferentes larguras de desktop. Validar visualmente o protótipo real, não apenas testes estáticos, quando houver navegador disponível.
- Rascunhos salvos em repouso apenas criptografados; confirmação visível e discreta após commit. Não avisar sucesso antecipadamente. Usar confirmação distinta de lembrete e preservar botão Salvar de um clique.

## 9. Marcos e critérios de saída

**Marco 6 (v1.19.79):** cadastro inicial de crenças em [records-ui.js](../../ressignificar/records-ui.js), com cofre independente, desbloqueio, edição, arquivamento, reativação e exclusão confirmada. O adaptador [bridge.js](../../ressignificar/bridge.js) verifica baseline/estado e commit por save(true), usa Web Locks para as operações privadas quando disponível, preserva o envelope no backup e exige autenticação do conteúdo na importação. Bloqueio ao sair da ação e proteção contra fechamento com alterações pendentes. Nenhum dado textual é projetado para registros comuns, XP ou Orbit. Os seis exercícios ainda têm percurso demonstrativo; a etapa seguinte implementará Origem. Testes automatizados, sem auditoria externa ou execução visual em navegador real.

**Marco 5 (v1.19.78):** catálogo imutável [help.js](../../ressignificar/help.js) e componente nativo reutilizável. Cada campo demonstrado, aba e link de comando tem botão de auxílio independente; uma região de orientação por vez, com teoria, instrução, exemplo e referência quando pertinente. A região substitui o exemplo geral, em vez de aumentar fichas com vários painéis. Escape, botão de fechar e nova ativação recolhem a orientação. Controles futuros têm entradas preparadas, mas não são exibidos como funcionais até a etapa correspondente. O protótipo permanece independente e fictício.

**Marco 4 (v1.19.77):** menu Ações e barra lateral incluem Ressignificar após Avaliar. Rota isolada, seis abas acessíveis, exemplos fictícios, orientação retrátil por aba e acesso ao protótipo. A página não carrega o cofre nem coleta dados pessoais; integração transacional, restauração e XP ainda não liberados.

**Marco 3 (v1.19.76):** [estrutura e segurança dos dados](SEGURANCA.md), com módulos executáveis de domínio, envelope criptográfico e transações isoladas. A frase-senha privada é independente do PIN. Não há cadastro real no aplicativo nesta versão.

**Marco 2 (v1.19.75):** [protótipo interativo](prototipo.html), arquivo HTML independente, com seis abas, fichas fictícias, auxílios de exemplo, visualizações de Meu Dia e Ressignificações, temas e modo escuro. Nenhum conteúdo é persistido ou transferido ao aplicativo. A aparência final será refinada após avaliação; a segurança e o domínio funcional pertencem à etapa seguinte.

Os 25 marcos estão em integracoes.json e seguem a sequência aprovada. Cada versão cumulativa conterá mudanças reais correspondentes à etapa, relatório de testes e informação do que falta. A etapa 4 só libera armazenamento de dados reais depois do gate de segurança da etapa 3; funcionalidades incompletas não recebem falsas indicações de disponibilidade. A versão v1.20.0 exige offline, integridade de backups, senha/troca de senha, recuperação segura, XP idempotente, escopo de privacidade, testes funcionais de interface e regressões da versão anterior. Manual e FAQ explicam apenas recursos realmente disponíveis e atribuem a fonte teórica.

### Casos mínimos de validação

- Estado anterior sem a ação abre sem alterar registros, etiquetas, preferências, credenciais, históricos ou XP.
- Cenários de persistência: commit bloqueado, falha no meio da gravação, duas abas, reload, senha incorreta, envelope adulterado, importação cancelada/incompatível/antiga, exclusão e redefinição, backup sem credenciais mas com reflexão protegida.
- Dados: eventos sem duração; data do fato distinta do registro; horário de início/término; ordenação de empates; sobreposição; atravessar meia-noite; dia civil que não dura 24h; filtros de etiqueta; impressão; análise geral desativada; alteração de formato de data; nada duplicado após restaurar.
- Jogo: conclusão e revisão únicas, edição/arquivo/restauração sem duplicar; gamificação desativada; hora real não acrescenta horas de fase; falha de persistência não concede XP.
- Privacidade: busca, Orbitar, Gravidade Zero, lembretes, Meu Dia, relatórios, ferramenta associada, histórico da IA e backup não expõem texto por padrão. Bloqueio limpa tela. Explicitamente testar ausência de texto no armazenamento e no contexto remoto.
- Interface: ficha compacta, títulos sem quebra de palavra indevida, todos os auxílios com exemplo, abrir/fechar sem perda de estado, operações com teclado, modais sem barra de rolagem ou conteúdo fora da dobra, retorno do Ir para e mudança imediata de status.

**Resultado desta etapa:** arquitetura e rastreabilidade versionadas, sem modificar o comportamento do aplicativo.
