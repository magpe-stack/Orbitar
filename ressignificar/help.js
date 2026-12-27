/* Ressignificar — catálogo imutável e orientação contextual reutilizável. */
(function(root){
'use strict';
const entry=(label,theory,how,example,source=false)=>({label,theory,how,example,source});
const H={
 privateTags:entry('Etiquetas privadas','Uma etiqueta agrupa investigações sem definir a pessoa.','Use Etiquetas na Biblioteca para criar ou edite na ficha. As etiquetas ficam dentro do cofre e nunca aparecem nas etiquetas comuns.','Organize crenças sobre estudos e trabalho.'),
 privateTagCreate:entry('Adicionar ou editar etiqueta','As etiquetas são categorias de organização escolhidas pelo usuário.','Escolha um nome breve. Criar uma etiqueta a torna disponível em todo o cofre; para relacioná-la, confirme a seleção e salve a ficha.','Crie a etiqueta Estudos.'),
 privateTagName:entry('Nome da etiqueta','O nome identifica um tema, não é uma avaliação psicológica.','Use uma palavra breve e distinta de outras etiquetas.','Estudos.'),
 privateTagFilter:entry('Filtrar etiquetas','A biblioteca pode reunir apenas fichas de determinado tema.','Selecione uma etiqueta ou Sem etiquetas; só aparecem registros da área protegida.','Consulte fichas sobre Estudos.'),
 privateSettings:entry('Configurações privadas','Preferências pessoais controlam avisos e consultas protegidas, sem alterar a investigação.','Configure lembretes ou prepare preferências para as páginas de Dados que serão liberadas nas próximas etapas.','Ative aviso 15 minutos antes de uma revisão.'),
 privateDataPreferences:entry('Preferências de Dados','Estatísticas e títulos podem revelar informações íntimas.','Mostrar títulos permite exibi-los no Meu Dia autenticado; a impressão continua genérica. A autorização de análises locais será usada nos próximos marcos. As preferências não enviam informações à IA nem constituem diagnóstico.','Autorize análises locais quando quiser consultar padrões próprios.'),
 privateReset:entry('Redefinição privada','Restaurar opções não deve apagar investigações.','Redefina para desligar lembretes, títulos em Dados e análise local. Fichas, etiquetas, sessões e senha são preservadas.','Desative os lembretes restaurando os padrões.'),

 orbitalPrivacy:entry('Privacidade orbital','O cofre protege textos, títulos, convicções, evidências e etiquetas. O índice operacional guarda fora do cofre somente identificadores opacos de fichas, status, dia de referência e horário da revisão quando programada.','As projeções genéricas aparecem em Orbitar e Gravidade Zero mesmo com o cofre bloqueado; para ver a ficha, informe seu PIN. O índice acompanha o backup; o conteúdo permanece criptografado.','Reflexão privada 1 · Sessão pausada, sem exibir a crença.'),
 reflectionSession:entry('Sessão de reflexão','O semáforo descreve uma atividade real, não o valor da pessoa nem uma mudança psicológica.','Inicie uma sessão voluntária. Pause, retome ou conclua quando terminar; fechar a janela não encerra a sessão.','Reserve um momento para investigar a origem da crença, sem obrigação de chegar a uma conclusão.'),
 sessionTiming:entry('Registrar duração','O tempo dedicado à reflexão é opcional e não representa melhora psicológica.','Marque antes de iniciar se quiser medir os intervalos efetivamente realizados. Pausas não entram no tempo.','Faça uma sessão sem cronômetro ou registre o tempo usado para escrever.'),
 sessionStart:entry('Iniciar','Iniciar indica que uma atividade começou.','Escolha se deseja medir o tempo e inicie quando estiver pronto.','Comece uma reflexão curta.'),
 sessionPause:entry('Pausar ou retomar','É possível interromper a investigação a qualquer momento.','Pause ao fazer uma interrupção; retome quando desejar.','Faça uma pausa para descansar.'),
 sessionComplete:entry('Concluir sessão','Concluir significa encerrar a atividade, não resolver definitivamente a crença.','Conclua depois de refletir; o registro pode ser retomado em outra sessão.','Termine uma reflexão mesmo sem encontrar uma resposta.'),
 sessionCancel:entry('Cancelar sessão','Cancelar permite desistir sem marcar uma realização.','Use cancelar quando não quiser concluir a sessão.','Interrompa uma atividade que não deseja continuar.'),
 privateReminders:entry('Lembretes de revisão','Revisões futuras são opcionais; lembretes não representam obrigação de mudar uma crença.','Ative para receber avisos genéricos de revisões programadas em Evolução. Desative a qualquer momento.','Um aviso de Revisão privada no horário escolhido.'),

 toolIntegration:entry('Ferramentas','Uma reflexão pode ser apoiada por cartões, mapas e horários.','Relacionar conserva apenas uma referência dentro do cofre. Ir para ou Novo bloqueia o cofre; o conteúdo das ferramentas fica fora dele.','Relacione um mapa existente, crie um cartão com suas próprias palavras ou reserve um horário genérico de reflexão.'),
 toolLink:entry('Relacionar','O vínculo organiza recursos sem duplicar uma sessão de reflexão.','Escolha um recurso existente e relacione. Apenas identificadores são gravados no cofre.','Relacione um baralho de estudo à investigação.'),
 toolUnlink:entry('Desvincular','Remover uma referência não apaga o recurso original.','Selecione um recurso marcado e desvincule.','Remova a referência ao mapa sem excluir o mapa.'),
 toolCreate:entry('Novo recurso','Uma prática voluntária pode ser planejada em outra ferramenta.','Abra o editor nativo e preencha manualmente. Para relacionar o novo recurso, volte ao cofre após salvá-lo.','Crie um cartão contextualizado ou uma atividade genérica de reflexão; evite informações íntimas fora do cofre.'),

 theme:entry('Tema','A interface deve acompanhar as preferências visuais do usuário.','Altere a paleta; nenhum registro é afetado.','Jade utiliza os tons verdes do Orbitar.'),
 dark:entry('Aparência','O modo claro ou escuro é uma preferência visual, não uma categoria de reflexão.','Clique para alternar o modo.','Use o modo escuro se preferir uma superfície mais escura.'),
 fichas:entry('Fichas','Cada crença é uma investigação independente, que pode ser retomada.','Na Biblioteca, escolha Crenças e clique no título; Nova abre uma ficha vazia.','Escolha “Não concluo nada” na lista de crenças.'),
 meudia:entry('Meu Dia','O diário descreve atividades reais com horário, sem supor duração.','Consulte a demonstração cronológica com títulos genéricos.','09:12 · Ressignificar · Revisão.'),
 dados:entry('Ressignificações','A visão de dados organiza registros e não avalia saúde mental.','Consulte as contagens e o histórico ilustrativos.','3 fichas, 2 sessões registradas.'),
 new:entry('Nova ficha','O ponto de partida é identificar uma crença limitante que pode estar dificultando escolhas ou objetivos.','Crie uma ficha para investigar uma crença limitante que você percebe como possível obstáculo.','“Não consigo manter uma rotina”.'),
 search:entry('Pesquisar','Investigações podem ser retomadas sem perder as demais.','Pesquise pelo título de uma ficha desbloqueada.','Digite “disciplina”.'),
 record:entry('Selecionar ficha','Uma crença pode reunir diferentes contextos e evidências.','Na Biblioteca, escolha Crenças e clique no título para abrir a ficha em toda a área. Voltar retorna à Biblioteca.','Abra a ficha “Não consigo manter a disciplina”.'),
 prevFields:entry('Anterior','Os exercícios são organizados em grupos de campos.','Volte aos campos anteriores sem perder o rascunho.','Revise o título após escrever o contexto.'),
 nextFields:entry('Próximo','O próximo grupo faz parte da mesma etapa.','Avance para os campos seguintes; salve a ficha inteira ao terminar.','Depois de registrar a crença, descreva seus impactos.'),
 prevList:entry('Anterior','A paginação evita listas muito longas.','Volte à página anterior da lista.','Da página 2, volte à página 1.'),
 nextList:entry('Próximo','A paginação mantém a lista compacta.','Avance para outras fichas, quando disponíveis.','Da página 1, avance à página 2.'),
 crença:entry('Crença limitante','Crenças limitantes são ideias ou interpretações sobre si e suas possibilidades, que podem ter se desenvolvido ao longo da vida e dificultar escolhas, ações ou objetivos. Não são necessariamente fatos nem a única causa das dificuldades.','Registre uma crença que você percebe como possível obstáculo, tal como costuma pensá-la. Não é um espaço para frases soltas, citações ou tarefas.','“Eu nunca termino nada.” Essa frase costuma aparecer quando abandono um projeto. Posso investigar o contexto sem me definir por ele. “Comprar pão” é uma tarefa, não uma crença limitante.',true),
 origem:entry('Origem','Uma frase sobre si pode ter surgido em uma relação e contexto específicos. Não é preciso reconstruir lembranças.','Responda o que souber; deixe vazio ou escreva “Não sei”.','“Lembro de ouvir essa frase na escola. Não sei exatamente a idade. Talvez fosse uma reação a uma tarefa que não entreguei.”',true),
 evidências:entry('Evidências','Experiências concretas podem ajudar a examinar interpretações, sem inventar ou selecionar somente fatos favoráveis.','Registre situações reais, recentes quando possível, e seus contextos.','Na semana passada, terminei um relatório em duas etapas, com uma lista curta de prioridades e tempo reservado.',true),
 reinterpretação:entry('Reinterpretação','Uma descrição contextualizada evita reduzir uma pessoa a um episódio.','Preserve os fatos e formule uma descrição específica, neutra ou realista.','Em vez de “eu nunca termino nada”, escreva: “Adiei aquele projeto durante um período de sobrecarga. Em outras situações, consegui concluir tarefas.”',true),
 experiências:entry('Experiências','Uma experiência voluntária pode informar a reflexão; seu resultado não mede seu valor.','Registre uma atividade simples que queira observar.','Dividir uma tarefa em duas partes, experimentar a primeira e registrar o que facilitou ou dificultou sua execução.'),
 evolução:entry('Evolução','Uma crença pode ser revisitada; a percepção não precisa mudar de forma linear.','Registre uma nova revisão ou consulte as anteriores.','Hoje a frase ainda aparece em situações difíceis, mas consigo reconhecer que o padrão não é igual em todas elas.'),
 title:entry('Título','Um título curto ajuda a reencontrar a investigação.','Escolha um nome que descreva a ficha; ele não é um diagnóstico.','Disciplina em projetos pessoais.'),
 phrase:entry('Crença limitante original','A frase expressa uma crença limitante que você pode ter desenvolvido ao longo da vida, sobre suas capacidades, identidade ou possibilidades. Ela pode interferir em objetivos, mas não define quem você é.','Escreva a crença na forma em que aparece no seu pensamento, sem tentar mudá-la de imediato. Escolha uma crença que talvez esteja limitando sua vida ou seus objetivos, não uma frase qualquer.','“Não consigo aprender inglês” pode levar alguém a evitar estudar. Não é uma conclusão sobre a capacidade real dessa pessoa.',true),
 conviction:entry('Grau de convicção','O percentual é apenas uma percepção autodeclarada, não uma escala clínica.','Se fizer sentido, informe quanto acredita na frase agora. Pode desativar a medida.','60% representa uma crença parcial, sem julgamento.'),
 useConviction:entry('Registrar convicção','Nem toda experiência precisa ser quantificada.','Marque somente se quiser registrar o autorrelato nesta sessão.','Desmarque se preferir escrever livremente.'),
 context:entry('Situações','O contexto pode ajudar a evitar uma interpretação generalizada.','Descreva quando a frase costuma surgir.','Quando interrompo uma atividade por falta de tempo.'),
 emotion:entry('Emoções','Reconhecer emoções é opcional e não implica diagnóstico.','Use palavras próprias, sem buscar uma resposta correta.','Frustração ou desânimo.'),
 effect:entry('Possíveis impactos na vida e nos objetivos','Uma crença limitante pode influenciar escolhas, comportamentos e metas; dificuldades também podem ter outras causas.','Observe quais objetivos, decisões ou atividades talvez estejam sendo dificultados por essa crença, sem presumir causalidade ou se culpar.','A crença “não consigo aprender inglês” pode estar associada a evitar aulas ou desistir antes de praticar.'),
 who:entry('Quem disse isso primeiro?','A primeira lembrança pode ser incerta. Uma frase pode ter surgido da perspectiva de outra pessoa.','Descreva o que lembra, ou escreva “Não sei”.','Acho que foi um professor, mas não tenho certeza.',true),
 age:entry('Que idade eu tinha?','O momento da experiência pode ajudar a contextualizar a frase.','Anote a idade aproximada, se souber; não tente recuperar uma lembrança à força.','Aproximadamente 12 anos.',true),
 situation:entry('Em que situação?','O mesmo comentário pode ter significados distintos conforme a circunstância.','Descreva o contexto conhecido, sem inventar detalhes.','Eu havia deixado de entregar uma atividade.',true),
 intent:entry('O que a pessoa poderia expressar?','Não é possível conhecer com certeza a intenção de outra pessoa apenas por uma lembrança.','Registre uma hipótese com palavras como “talvez”.','Talvez estivesse frustrada com o atraso.',true),
 fact:entry('Acontecimento','Uma evidência é um acontecimento concreto que põe em dúvida uma crença limitante, mesmo parcialmente. Não é uma opinião sobre seu valor, nem uma afirmação positiva inventada.','Descreva uma situação real, de preferência recente, em que agiu de outro modo. Se não lembrar de um fato, pode deixar a investigação para depois.','Para “nunca termino nada”, recordar que concluí a revisão de um texto na semana passada.',true),
 factDate:entry('Data do acontecimento','A data do fato é diferente do momento em que foi registrada a reflexão.','Informe a data, se souber; deixe vazia quando incerta.','22/12/2026.',true),
 place:entry('Local','O local ajuda a descrever a situação em vez de generalizar.','Descreva o ambiente, sem necessidade de dados identificáveis.','Em casa, durante uma tarde tranquila.',true),
 behavior:entry('O que você fez?','Observar comportamentos concretos torna a investigação mais precisa.','Descreva suas ações, sem adjetivos absolutos.','Separei o material e terminei a revisão.',true),
 conditions:entry('Circunstâncias','Condições diferentes podem facilitar ou dificultar uma atividade.','Registre fatores que observou.','Tive um tempo reservado e menos interrupções.',true),
 evidenceSelect:entry('Evidência','Uma ficha pode reunir vários acontecimentos independentes.','Selecione um exemplo para examinar ou editar.','Escolha “Organizei documentos”.'),
 addEvidence:entry('Adicionar evidência','Uma nova experiência pode acrescentar informação sem invalidar as anteriores.','Acrescente um acontecimento real; cada evidência tem seus próprios campos.','Registre uma tarefa que terminou.'),
 interpretationHistory:entry('Histórico de reinterpretações','Reinterpretar não exige apagar versões anteriores. Elas registram como você descreveu o episódio em diferentes momentos.','Abra o histórico para consultar as versões salvas, sem modificar a ficha.','Compare uma descrição de dezembro com outra registrada posteriormente.'),
 interpretationVersion:entry('Versão','Cada nova descrição ou observação alterada cria uma versão vinculada à anterior.','Selecione uma versão por número e data para lê-la; nenhuma versão é restaurada ou substituída automaticamente.','Consulte a versão 1 para lembrar como descreveu a situação originalmente.'),
 saveInterpretation:entry('Salvar reinterpretação','Uma descrição contextualizada preserva os fatos e não exige negar experiências reais.','Salve a descrição e, se desejar, uma observação. Alterações posteriores criam uma nova versão.','Registre o episódio de um semestre difícil sem transformar o atraso em identidade.',true),
 prevReading:entry('Página anterior','A leitura é paginada para manter a janela compacta.','Volte à página anterior do mesmo registro.','Retorne ao começo da descrição contextualizada.'),
 nextReading:entry('Próxima página','Descrições e observações longas podem ocupar várias páginas.','Avance para ler a próxima parte da mesma versão.','Leia as observações depois da descrição.'),
 revised:entry('Descrição contextualizada','Trocar definição absoluta por episódio situado preserva os fatos sem reduzir a identidade a eles.','Escreva o que aconteceu, em que época e circunstâncias.','“Interrompi um projeto durante um período de dificuldades, mas concluí outras tarefas”.',true),
 note:entry('Observações','A investigação pode permanecer aberta e incerta.','Anote nuances, dúvidas ou informações que não cabem na frase.','Quero examinar outras situações antes de concluir.'),
 experiment:entry('Experiência proposta','Uma experiência pode oferecer novas observações sem exigir um resultado específico.','Escolha uma pequena atividade voluntária.','Ler uma página de um livro.'),
 related:entry('Ação relacionada','Uma ligação com uma ação existente contextualiza uma evidência ou experiência.','Escolha uma ficha, se desejar; o vínculo guarda apenas identificadores no cofre. Ir para abre a ficha original e bloqueia o cofre; nenhuma ação, tempo, estado ou XP é alterado.','Vincular uma evidência à tarefa de Fazer “Ler um capítulo” que já existe.'),
 relatedOccurrence:entry('Ocorrência','Cada registro concreto pode ajudar a situar o que aconteceu, sem transformar a ação em prova automática contra a crença.','Escolha Ação inteira ou uma ocorrência real registrada em qualquer uma das sete ações. Registros antigos sem horário podem ser vinculados pela ficha inteira; registros removidos permanecem referenciados, mas indisponíveis.','Selecionar a presença confirmada em um compromisso ou uma avaliação registrada ontem.'),
 openRelated:entry('Ir para','Consultar a ficha original permite conferir o contexto sem copiar informações privadas para a ação.','Salve primeiro as alterações. Ir para abre a ficha existente e, quando disponível na ficha, o histórico ou dia correspondente. Ao sair, o cofre é bloqueado.','Abrir o histórico de Agendar na presença confirmada que você relacionou a uma evidência.'),
 planned:entry('Data de revisão','Agendar é uma escolha, não uma obrigação de mudar.','Defina uma data facultativa para retomar a experiência.','Revisar no próximo sábado.'),
 result:entry('Observação da experiência','Resultados variados ajudam a compreender circunstâncias; não são notas pessoais.','Descreva o que ocorreu, inclusive dificuldades ou interrupções.','Li uma página em um ambiente tranquilo.'),
 review:entry('Reflexão da revisão','A interpretação pode variar ao longo do tempo, inclusive sem diminuição da convicção.','Descreva o que percebeu nesta revisão: novas evidências, exceções, situações, dificuldades ou dúvidas. Não é preciso forçar uma conclusão.','Percebi que atividades menores foram mais fáceis de iniciar, mas ainda tenho dificuldade quando estou cansado.'),
 reviewDate:entry('Data da revisão','Uma revisão registrada pertence a um momento real.','O Orbitar grava data e horário automaticamente ao salvar uma revisão; não é um registro de duração.','26/12/2026 às 14:30.'),
 reviewSelect:entry('Histórico de revisões','Cada revisão representa uma reflexão situada no tempo, não um diagnóstico ou uma medição de sucesso.','Selecione uma revisão por data e horário para consultar ou corrigir. Nova revisão inicia um registro independente.','Retome uma revisão de dezembro para recordar o que observou.'),
 reviewBefore:entry('Convicção anterior','A convicção é um autorrelato, não uma medida da verdade da crença.','Informe de 0 a 100 se lembra da sua percepção anterior; caso não saiba ou não queira quantificar, deixe vazio. Zero é diferente de ausência.','70 significa que naquele momento acreditava bastante na frase.'),
 reviewAfter:entry('Convicção atual','A percepção atual pode diminuir, aumentar ou permanecer igual; não há resposta ideal.','Se desejar, informe de 0 a 100 quanto acredita na ideia neste momento. Deixe vazio para não quantificar.','70 antes e 70 agora é um registro válido; 80 agora também.'),
 nextReview:entry('Próxima revisão','Retomar a reflexão é uma decisão voluntária, não uma obrigação de mudar.','Se quiser, escolha data e horário futuros. Nesta versão a data é guardada, sem criar lembrete ou ação. Deixe em branco caso não deseje agendar.','Revisitar a ficha no sábado às 10h, se fizer sentido.'),
 saveReview:entry('Salvar revisão','Salvar uma revisão registra uma reflexão realizada, sem atribuir duração, exigir mudança de crença ou conceder XP nesta versão.','Escreva a reflexão e informe apenas os detalhes que desejar. Corrigir uma revisão anterior conserva seu horário e sua identificação.','Registre um acontecimento recente ou a percepção de que a crença permanece igual.'),
 addReview:entry('Adicionar revisão','Reflexões em diferentes momentos podem coexistir.','Abra uma revisão nova para registrar outra observação sem alterar as anteriores.','Retome a investigação depois de uma nova experiência.'),
 deleteReview:entry('Excluir revisão','Retirar um registro não invalida o acontecimento nem altera as demais revisões.','Confirme se quiser remover a revisão e sua sessão correspondente. Backups anteriores permanecem inalterados.','Retire uma revisão registrada por engano.'),
 prevStep:entry('Voltar','A investigação pode ser percorrida no ritmo do usuário.','Volte ao grupo anterior de campos, sem apagar respostas.','Revise os dados da crença antes de registrar o contexto.'),
 nextStep:entry('Avançar','Campos divididos em grupos evitam fichas extensas.','Avance para os próximos campos; não é preciso concluir a investigação.','Passe do acontecimento para as circunstâncias.'),
 save:entry('Salvar','Registrar a sessão preserva a informação sem afirmar uma mudança de crença.','Use Salvar para confirmar as alterações protegidas.','Edite o contexto e clique em Salvar.'),
 start:entry('Iniciar','Uma sessão em andamento indica apenas a realização de uma reflexão.','Quando disponível, inicie ou retome uma sessão; não há obrigação de usar cronômetro.','Inicie uma sessão enquanto escreve a origem.'),
 pause:entry('Pausar','O usuário pode interromper a atividade quando desejar.','Quando disponível, pause a sessão para interromper a atividade sem concluir.','Pause e volte mais tarde.'),
 finish:entry('Concluir','Concluir uma sessão não significa superar uma crença.','Quando disponível, conclua a sessão para registrar seu encerramento, independentemente do que sente.','Finalize uma sessão de revisão, mesmo mantendo a interpretação anterior.'),
 dayDate:entry('Dia','O diário apresenta registros no dia de realização.','Selecione o dia de interesse.','26/12/2026 mostra a sessão fictícia de hoje.'),
 history:entry('Registros de evolução','Valores de convicção são autorrelatos opcionais de uma única crença.','Compare somente observações registradas, sem meta obrigatória.','75% e 65% podem ser observações em dias diferentes.'),

 combinedEmotion:entry('Emoções e consequências','Uma interpretação pode estar associada a emoções e decisões; a relação merece ser examinada, não presumida.','Se desejar, descreva o que sente e o que percebe fazer quando a frase aparece.','Sinto desânimo e às vezes deixo de iniciar uma tarefa.'),
 factWhenWhere:entry('Quando e onde?','Um acontecimento situado no tempo e no espaço tem mais contexto do que uma generalização.','Registre a época e o lugar de que se lembra; deixe em aberto o que não souber.','Na semana passada, em casa, durante uma tarde tranquila.',true),
 episode:entry('Episódio específico','Uma ocorrência não define toda a identidade de uma pessoa.','Descreva uma ação ou dificuldade concreta, sem transformar o episódio em rótulo.','Deixei de entregar um relatório em determinado semestre.',true),
 reinterpretContext:entry('Contexto e circunstâncias','Circunstâncias ajudam a compreender um episódio sem apagar os fatos nem transferir culpa.','Identifique condições relevantes, apenas quando conhecidas.','Naquela época eu acumulava tarefas e tinha pouco tempo.',true),
 resources:entry('Condições e recursos','Experiências voluntárias podem ocorrer de maneiras diferentes conforme o ambiente e os recursos.','Escolha condições possíveis e seguras, sem se obrigar a testar a crença.','Reservar alguns minutos e separar o material com antecedência.'),
 learned:entry('O que aprendi','Uma observação pode acrescentar nuance sem exigir que sua crença mude.','Descreva uma descoberta, uma dúvida ou algo que deseja observar depois.','Uma lista curta ajudou; ainda não sei se funciona em outros contextos.'),
 newFacts:entry('Novas evidências','Uma revisão pode incorporar fatos que não estavam disponíveis antes.','Considere acontecimentos recentes sem apagar os registros anteriores.','Concluí uma atividade em etapas desde a última revisão.'),
 contextualReflection:entry('Reflexão contextual','A evolução da investigação não precisa ser linear. O percentual de convicção é facultativo.','Descreva o que mudou, o que permanece e as dúvidas; não há resposta ideal.','A frase ainda aparece quando estou sob pressão, mas reconheço exceções.'),
 prototype:entry('Protótipo','A demonstração permite explorar a futura experiência sem usar informações pessoais.','Abra em outra aba, experimente as fichas fictícias e não insira dados reais.','Explore a ficha de exemplo “Eu nunca termino nada”.'),
 source:entry('Fonte','Em 22 minutos vou destruir a imagem que você tem de si mesmo. O percurso foi inspirado nos três exercícios apresentados no vídeo; experiências, evolução e integrações são propostas do Orbitar.','Selecione e copie o endereço abaixo; cole-o no YouTube para consultar o vídeo.','O trecho de 16:01 a 17:24 apresenta a busca de uma situação concreta contrária à crença limitante.'),
 edit:entry('Editar','Investigações podem ser complementadas sem apagar o histórico que já foi confirmado.','Altere o campo necessário e confirme a gravação.','Corrigir uma data aproximada que agora é conhecida.'),
 archive:entry('Arquivar','Arquivar uma investigação permite retirá-la da lista ativa sem confundir isso com superar uma crença.','Arquive fichas que não pretende revisar agora.','Arquivar uma ficha depois de uma revisão, preservando o histórico.'),
 delete:entry('Excluir','A exclusão é uma operação sobre o registro, não sobre a história pessoal.','Revise a confirmação antes de excluir definitivamente a ficha.','Excluir uma ficha de teste que não deseja manter.'),
 confirm:entry('Confirmar','A confirmação autoriza a operação descrita na interface.','Confira o que será alterado antes de confirmar.','Confirmar a criação de uma nova ficha quando disponível.'),
 cancel:entry('Cancelar','Cancelar permite interromper uma operação sem aceitar a alteração proposta.','Use quando não quiser confirmar a alteração.','Cancelar a exclusão de uma ficha para preservá-la.'),
 tag:entry('Etiquetas','Etiquetas ajudam a organizar, mas não são classificações psicológicas.','Quando disponível, escolha somente etiquetas adequadas à privacidade da ficha.','Usar uma categoria genérica como “Reflexões”.'),
 lock:entry('Bloquear','O bloqueio restringe o acesso ao conteúdo privado durante a sessão.','Bloqueie ao terminar ou antes de compartilhar a tela.','Bloquear a área antes de se afastar do computador.'),
 unlock:entry('Desbloquear','O conteúdo privado exige um PIN ou senha próprios de Ressignificar.','Digite o PIN de quatro dígitos ou a senha longa usada anteriormente. Não compartilhe esse segredo.','Desbloquear a área para consultar uma ficha.'),
 passphrase:entry('PIN ou senha','O segredo exclusivo de Ressignificar protege o cofre criptografado. Um PIN de quatro dígitos tem apenas 10.000 combinações e é vulnerável a tentativas offline caso alguém copie o arquivo.','Use quatro números ou, para proteção mais forte, selecione senha longa (mínimo de 16 caracteres). Sem o segredo correto, não há recuperação.','Crie um PIN próprio ou use várias palavras aleatórias guardadas em segurança.'),
 currentPassphrase:entry('PIN ou senha atual','A autenticação do segredo anterior impede a troca inadvertida do cofre.','Digite exatamente o PIN ou a frase-senha que permite abrir o cofre atual.','Se a ficha estava protegida por uma senha longa, digite essa senha antes de configurar o novo PIN.'),
 credentialMode:entry('Usar senha longa','Uma senha forte tem maior resistência a tentativas de adivinhação que um PIN curto.','O PIN é o modo padrão. Marque esta opção se quiser uma frase-senha exclusiva com pelo menos 16 caracteres, não apenas dígitos.','Escolha várias palavras aleatórias; evite uma frase previsível ou reutilizada.'),
 reviewTime:entry('Horário da revisão','O horário deve refletir o instante real do registro ou uma revisão futura escolhida.','Informe o horário quando for necessário e conhecido.','Agendar uma revisão voluntária para sábado às 10h.'),
 timed:entry('Cronômetro','O tempo é facultativo e não estabelece a qualidade da reflexão.','Quando disponível, use o cronômetro somente se quiser medir o intervalo real.','Registrar uma reflexão sem cronômetro e sem inventar duração.'),
 filter:entry('Filtros','Filtros organizam a visualização e não alteram os registros.','Quando disponível, escolha uma condição para localizar as fichas que procura.','Mostrar apenas fichas ativas.'),
 changePassphrase:entry('Senha','A troca recriptografa o cofre com uma nova chave e preserva todas as fichas. Backups antigos continuam exigindo o segredo usado na exportação.','Com o cofre desbloqueado, informe o segredo atual e repita o novo PIN ou senha. Depois, faça um novo backup.','Trocar uma frase-senha antiga por um PIN de quatro números, sabendo que o PIN é menos resistente a tentativas offline.'),
 preview:entry('Percurso','Conheça as seis etapas por meio de exemplos fictícios. As seis abas reais Crença, Origem, Evidências, Reinterpretação, Experiências e Evolução estão nas fichas privadas que você abre pela Biblioteca ou pelo botão Nova. A integração com Dados, lembretes e XP ainda não foi liberada.','Escolha uma etapa e use o botão ? junto ao título ou aos campos para revelar teoria, instruções e exemplos. É uma ferramenta de reflexão pessoal, não substitui acompanhamento profissional.','Consulte Origem antes de decidir se deseja registrar uma investigação.'),
 back:entry('Voltar','Retornar à lista não conclui nem altera o conteúdo da investigação.','Volte às fichas; salve primeiro se tiver feito mudanças que deseja preservar.','Inspecionar o percurso e retornar à área de cadastro.'),
 passphraseRepeat:entry('Repetir PIN ou senha','A repetição ajuda a detectar erros de digitação antes de gravar a proteção.','Digite a mesma sequência de quatro números ou a mesma frase-senha no segundo campo.','Se os campos não coincidirem, corrija-os antes de salvar.'),
 createVault:entry('Criar cofre','O armazenamento privado usa um segredo próprio, independente do PIN geral do Orbitar.','Crie com PIN de quatro dígitos ou habilite uma senha longa para maior proteção. Guarde o segredo em segurança.','Criar o cofre antes de escrever a primeira crença.'),
 restoreArchive:entry('Reativar','Arquivar e reativar são escolhas de organização, não avaliações sobre a crença.','Reative uma ficha arquivada para retomá-la.','Retomar uma investigação que estava guardada.'),
 originTab:entry('Origem','A investigação da origem situa a frase em uma relação, circunstância e momento possíveis, sem afirmar que uma lembrança é exata.','Salve primeiro a crença original; responda às quatro perguntas sem buscar culpados ou forçar lembranças. Pode deixá-las em branco ou selecionar Não sei.','“Lembro de um comentário na escola, mas não sei quem disse primeiro”.',true),
 originState:entry('Estado da resposta','Não lembrar é diferente de não ter respondido. Uma investigação não exige certeza nem preenchimento completo.','Escolha Sem resposta para deixar em branco, Não sei para registrar incerteza ou Responder para escrever o que lembra.','Marque Não sei quando não conhecer sua idade naquele momento; não invente uma idade.',true),
 saveOrigin:entry('Salvar origem','Salvar uma resposta preserva a investigação e suas incertezas; não confirma uma lembrança como fato nem conclui a crença.','Confira as quatro respostas e grave a ficha. Respostas em branco e Não sei são válidas.','Registre uma situação lembrada e deixe a intenção da outra pessoa como Não sei.'),
 cardSearch:entry('Pesquisar fichas','Uma crença limitante pode ser retomada sem consultar todas as investigações. A busca é local e não classifica a pessoa.','Digite palavras do título, da crença original, do contexto ou dos possíveis impactos. Acentos e maiúsculas não alteram a busca.','Digite “projetos disciplina” para encontrar fichas com esses termos.'),
 cardStatus:entry('Exibir fichas','Arquivar ajuda a organizar as investigações, mas não significa que uma crença foi superada.','Escolha Todas, Ativas ou Arquivadas. A seleção não modifica os registros.','Escolha Arquivadas para localizar uma investigação que deseja retomar.'),
 cardSort:entry('Ordenar fichas','A ordem de exibição não indica importância, verdade ou intensidade da crença limitante.','Ordene por atualização mais recente, mais antiga ou pelo título em ordem alfabética.','Use a ordem alfabética para localizar rapidamente uma ficha.'),
 clearCardFilters:entry('Limpar filtros','A pesquisa e os filtros apenas alteram a lista visível; não modificam nem excluem crenças.','Clique em Limpar para voltar à busca vazia, todas as fichas e ordem de atualização recente.','Após pesquisar “inglês”, limpe os filtros para consultar toda a lista.'),
 library:entry('Biblioteca','Cada investigação pode reunir crenças e acontecimentos que ajudam a contextualizá-las.','Abra Crenças para pesquisar as fichas privadas ou Evidências para consultar os fatos de todas as fichas. A Biblioteca é a página inicial após desbloquear.','Pesquise uma crença sobre disciplina ou uma evidência de uma tarefa concluída.'),
 libraryCards:entry('Crenças','A busca reúne as investigações particulares já registradas, sem avaliar o usuário.','Pesquise títulos e contextos ou abra os filtros; clique no resultado para abrir a ficha completa.','Encontre uma crença sobre organização pessoal.'),
 libraryEvidence:entry('Evidências','Um mesmo acontecimento real pode ajudar a examinar mais de uma crença.','Consulte, abra, reutilize ou exclua evidências de todas as fichas; a busca pode considerar o título da crença e os detalhes do fato.','Localize um relatório concluído que possa ajudar a investigar uma crença limitante.'),
 librarySearch:entry('Pesquisar evidências','Buscar contextos concretos ajuda a reencontrar fatos sem depender de lembranças seletivas.','Digite palavras do acontecimento, local, circunstâncias ou da crença, com ou sem acentos.','Busque “relatório concluído”.'),
 libraryScope:entry('Filtrar por ficha','A investigação de cada crença tem um contexto próprio; separar os registros evita conclusões genéricas.','Escolha uma ficha específica, inclusive arquivada, ou mantenha Todas as crenças.','Consulte apenas as evidências de “Nunca termino nada”.'),
 librarySort:entry('Ordenação','A ordem do registro não demonstra força ou valor de uma evidência. A data do acontecimento pode ser diferente da data do registro.','Escolha registros mais recentes ou mais antigos, sem alterar os fatos.','Retorne à primeira evidência que registrou.'),
 libraryTarget:entry('Copiar para outra ficha','Um fato pode ajudar a questionar duas crenças diferentes, desde que seja pertinente a ambas.','Selecione uma ficha ativa distinta da origem e confirme a reutilização.','Uma apresentação concluída pode ser pertinente a “Não termino nada” e “Não consigo apresentar ideias”.'),
 libraryOpen:entry('Abrir evidência','Os detalhes contextualizam o acontecimento e evitam transformar um episódio em rótulo absoluto.','Abra o registro na ficha de origem para consultar os campos ou editar.','Leia as circunstâncias em que uma tarefa foi concluída.'),
 libraryCopy:entry('Reutilizar evidência','Uma evidência real não precisa ser recontada como se fosse um acontecimento novo, mas pode contribuir para outra investigação.','Escolha outro destino e confirme. A cópia ganha identificação e horário próprios; preserva a data do fato e não gera XP nesta etapa.','Copie um acontecimento ocorrido em dezembro para outra crença relevante.'),
 experienceSelect:entry('Selecionar experiência','Uma ficha pode conter observações de diversas experiências voluntárias.','Escolha uma experiência salva para consultar ou editar; Nova experiência abre um novo registro.','Retome a experiência de ler uma página.'),
 saveExperience:entry('Salvar experiência','Registrar o plano ou a observação não exige uma mudança de convicção nem um resultado positivo.','Grave a atividade proposta e os detalhes que desejar. Não conclui ações relacionadas nem concede XP.','Salve uma experiência para observar o que facilita começar uma tarefa.'),
 addExperience:entry('Adicionar experiência','Cada tentativa pode produzir informações diferentes sem substituir as anteriores.','Abra uma experiência nova; salve primeiro as alterações que deseja manter.','Registre uma atividade diferente da experiência anterior.'),
 deleteExperience:entry('Excluir experiência','Excluir um registro privado não altera o acontecimento nem a ação relacionada.','Confirme se deseja retirar somente esta experiência. Backups anteriores não são alterados.','Remova uma experiência duplicada.'),
 deleteEvidence:entry('Excluir evidência','A exclusão organiza o registro privado; não muda o que aconteceu nem torna a crença mais verdadeira.','Confirme somente se quiser retirar o registro da ficha. Cópias em outras fichas e backups anteriores permanecem.','Exclua um registro duplicado, mantendo o outro se desejar.'),
 evidenceTab:entry('Evidências','Reunir acontecimentos reais que contrariem parcialmente uma crença limitante permite considerar mais informações, sem negar dificuldades.','Salve a crença original primeiro. Registre um acontecimento real que a contrarie, ao menos parcialmente, sem inventar nem exagerar lembranças.','Para “não termino nada”, descreva uma tarefa que realmente concluiu.',true),
 saveEvidence:entry('Salvar evidência','Guardar um fato contextualizado permite voltar a ele posteriormente; não prova que uma crença seja falsa e não exige que a convicção diminua.','Confira o acontecimento e seus detalhes. A data do registro é automática; se não souber a data do fato, deixe-a vazia.','Salvar uma tarefa concluída na última semana e o que ajudou, mesmo sem a data exata.'),
};

const ranges=Object.freeze({
 evidenceTab:'16:01–17:24',originTab:'14:37–16:00',originState:'14:37–16:00',crença:'14:29–15:13',phrase:'14:29–15:13',origem:'14:37–16:00',who:'14:37–16:00',age:'14:37–16:00',situation:'14:37–16:00',intent:'14:37–16:00',
 evidências:'16:01–17:24',fact:'16:01–17:24',factDate:'16:01–17:24',place:'16:01–17:24',behavior:'16:01–17:24',conditions:'16:01–17:24',factWhenWhere:'16:01–17:24',
 reinterpretação:'17:25–18:19',saveInterpretation:'17:25–18:19',revised:'17:25–18:19',episode:'17:25–18:19',reinterpretContext:'17:25–18:19'
});
for(const [key,value] of Object.entries(H)){value.reference=value.source?'Vídeo indicado · '+(ranges[key]||'14:29–20:47')+' (conforme resumo fornecido)':null;Object.freeze(value);}
Object.freeze(H);
function get(key){if(!Object.prototype.hasOwnProperty.call(H,key))throw new Error('Orientação não catalogada: '+key);return H[key];}
let serial=0,currentWindow=null;
function node(tag,text,parent,cls){const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;parent.appendChild(n);return n;}
function createGuide(scope,host){
 const id='rs-help-'+(++serial),titleId=id+'-title';
 // Native top layer keeps the help independent of the workspace's scroll and stacking contexts.
 const guide=node('dialog',null,host,'rs-context-guide');guide.id=id;guide.setAttribute('role','dialog');guide.setAttribute('aria-modal','true');guide.setAttribute('aria-labelledby',titleId);guide.hidden=true;
 const header=node('div',null,guide,'rs-help-head'),title=node('strong','Orientação',header);title.id=titleId;
 const closeButton=node('button','×',header,'rs-help-close');closeButton.type='button';closeButton.autofocus=true;closeButton.setAttribute('aria-label','Fechar orientação');closeButton.title='Fechar orientação';
 const content=node('div',null,guide,'rs-help-body');content.setAttribute('aria-live','polite');
 const pager=node('div',null,guide,'rs-help-pages');pager.setAttribute('role','group');pager.setAttribute('aria-label','Partes da orientação');
 let active=null,activeToggle=false,defaultContent=null,parts=[],page=0,disposed=false;
 const labels=['Entenda','Como usar','Exemplo fictício'];
 const pages=labels.map((label,i)=>{
  const b=node('button',i===2?'Exemplo':label,pager,'rs-help-page');b.type='button';b.setAttribute('aria-controls',id+'-part-'+i);b.setAttribute('aria-label',label);b.addEventListener('click',()=>showPart(i));return b;
 });
 function showPart(index){
  page=Math.min(labels.length-1,Math.max(0,index));parts.forEach((part,i)=>part.setAttribute('data-active',String(i===page)));pages.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===page));b.classList.toggle('active',i===page);});
 }
 function release(){if(active){active.setAttribute('aria-expanded','false');if(activeToggle){active.textContent='?';active.classList.remove('rs-help-active');}active=null;activeToggle=false;}}
 function close(returnFocus=false){
  const previous=active;release();if(currentWindow===controller)currentWindow=null;
  if(guide.open&&typeof guide.close==='function')guide.close();
  else guide.removeAttribute?.('open');
  guide.hidden=true;
  if(defaultContent)defaultContent.hidden=false;
  if(returnFocus&&previous&&previous.isConnected!==false)previous.focus({preventScroll:true});
 }
 function section(label,text,parent,index){
  const part=node('section',null,parent,'rs-help-part');part.id=id+'-part-'+index;
  node('strong',label,part);node('p',text,part);return part;
 }
 function open(key,trigger,toggle=true){
  if(disposed)return;
  if(active===trigger){close(true);return;}
  const h=get(key);
  if(currentWindow&&currentWindow!==controller)currentWindow.close();
  release();active=trigger;activeToggle=toggle;currentWindow=controller;active.setAttribute('aria-expanded','true');if(toggle){active.textContent='−';active.classList.add('rs-help-active');}
  title.textContent='Orientação · '+h.label;if(defaultContent)defaultContent.hidden=true;content.replaceChildren();
  parts=[section(labels[0],h.theory,content,0),section(labels[1],h.how,content,1),section(labels[2],h.example,content,2)];
  if(h.reference)node('p',h.reference,content,'rs-help-reference');
  if(key==='source')node('p','<https://www.youtube.com/watch?v=b4XEHUTnI4w>',parts[1],'rs-help-source-address');showPart(0);
  guide.hidden=false;
  if(!guide.open){
   if(typeof guide.showModal==='function'){
    try{guide.showModal();}catch{guide.setAttribute('open','');}
   }else guide.setAttribute('open','');
  }
  closeButton.focus({preventScroll:true});
 }
 function attach(parent,key,label){
  const h=get(key),b=node('button','?',parent,'rs-help-toggle');b.type='button';
  b.setAttribute('data-rs-help',key);b.setAttribute('aria-label','Orientação: '+(label||h.label));b.title='Orientação: '+(label||h.label);
  b.setAttribute('aria-expanded','false');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',id);b.addEventListener('click',()=>open(key,b));return b;
 }
 function setDefault(el){close();defaultContent=el;if(el)el.hidden=false;}
 function onEscape(ev){if(ev.key==='Escape'&&active){ev.preventDefault();ev.stopPropagation();close(true);}}
 closeButton.addEventListener('click',()=>close(true));
 // Escape is intercepted even when the dialog is nested in the backup password dialog.
 guide.addEventListener('cancel',ev=>{ev.preventDefault();ev.stopPropagation();close(true);});
 guide.addEventListener('close',()=>{if(!guide.open&&active)close(true);});
 scope.addEventListener('keydown',onEscape);
 function destroy(){if(disposed)return;disposed=true;close();scope.removeEventListener?.('keydown',onEscape);}
 const controller=Object.freeze({attach,show:open,close,setDefault,destroy,element:guide,get active(){return active;}});
 return controller;
}
const api=Object.freeze({catalog:H,get,createGuide});
if(typeof module==='object'&&module.exports)module.exports=api;else root.OrbitarRessignificarHelp=api;
})(globalThis);
