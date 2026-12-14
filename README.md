# Orbitar — v1.18.63

## Executar
Na pasta do projeto: `python -m http.server 8000`. Abra http://localhost:8000. O service worker requer localhost ou HTTPS. A primeira visita precisa de conexão ao servidor. A instalação e o offline dependem do navegador.

## Publicar com GitHub Desktop
Extraia o ZIP. Crie um repositório local usando a pasta Orbitar como raiz (ou copie seu conteúdo para um repositório existente). Faça commit e Publish repository / Push origin. No GitHub, Settings > Pages > Deploy from a branch > main > / (root). Não publique o ZIP como único arquivo.

## Limitações atuais
 O breakpoint escolhido é 1024 px. A gradação ajusta a intensidade de bordas e realces; a validação completa de contraste ainda está pendente. Dados locais não sincronizam entre navegadores. Notificações com PWA fechado não são garantidas.

## Barra lateral
Fixe pelo alfinete para manter aberta; desafixe para recolher e clique na barra ou em um ícone para expandir temporariamente; passar o mouse não abre a barra. O botão de menu também alterna a expansão. A preferência de fixação é salva localmente.

## Etiquetas
Crie, edite e exclua etiquetas com nome e cor na barra lateral. Selecione uma etiqueta para filtrar a página atual. A contagem considera registros associados. A associação de etiquetas está integrada aos registros e à ação rápida Etiquetar.

## v0.3.0
Fazer: tarefas, subtarefas, prioridade, adiamento e relógio de ponto. Habituar: metas, frequência semanal, registros, sequência, congelamento diário e sugestões encadeadas. Focar: ciclos automáticos, isolamento, áudio sintetizado e histórico de ciclos completos. Etiquetas integradas. O cronômetro de foco não reconstrói todos os ciclos perdidos quando o navegador fica fechado. Testes manuais de navegador pendentes.

## v0.4.0
Agendar: eventos, recorrência diária/semanal/mensal, contagem regressiva e alertas enquanto aberto. Lançar: registros retroativos vinculados, duração e progresso somados dinamicamente aos registros de origem. Capturar: caixa de entrada, triagem, arquivo e descarte confirmado. Avaliar: revisão diária, energia, humor e reflexão. Todas as páginas incluem etiquetas. A triagem converte imediatamente e abre o editor para ajustes. Alertas com aplicativo fechado não são garantidos. Testes de navegador ainda pendentes. Preserve o LICENSE do repositório existente.

## v0.5.0
- Conclusão e reabertura de tarefas, com encerramento do relógio de ponto ao concluir.
- Dados > Histórico: histórico integrado e resumo diário, respeitando o filtro global de etiquetas.
- Avaliar: resumo por data de tarefas concluídas, hábitos realizados, foco e lançamentos manuais.
- Fazer: duração de foco vinculada exibida separadamente do relógio de ponto, evitando soma duplicada.
- Focar: preservação da referência temporal dos ciclos; períodos longos sem execução não geram todos os ciclos históricos automaticamente.
- Ajuda > Github abre o repositório oficial.
- Mantida a chave de persistência orbitar.v1. Preserve o LICENSE existente.
- Testes de sintaxe e pacote; testes completos em navegador ainda pendentes.

## v0.6.0
- Iniciar > Salvar exporta um backup JSON completo; Iniciar > Abrir valida e restaura mediante confirmação. Não há mesclagem automática. Exporte uma cópia antes de restaurar. Os backups contêm dados pessoais em texto simples.
- Prevenção de ciclos no encadeamento de hábitos e validação de campos numéricos obrigatórios.
- Melhorias de foco de teclado, legibilidade e formulários.
- Cache versionado e fallback offline de navegação. Feche as outras abas do aplicativo para permitir a ativação da atualização.
- Preserve o LICENSE existente. Testes completos de interação, recorrência e contraste ainda necessários.

## v0.7.0
- Triagem: cancelar mantém a captura original; salvar preserva ID, notas e etiquetas.
- Recorrências ancoradas na data original, com ajuste ao último dia do mês.
- Sequências contam realizações em dias congelados; resumo diário considera frequência semanal.
- Navegação PWA utiliza HTML da mesma versão em cache. Feche todas as abas para ativar a atualização.
- Mantida a chave orbitar.v1. Preserve o LICENSE existente.

## v0.8.0
- Volume ambiente ajustável e persistente; seleção sonora mantida durante renderizações.
- Encerrar foco registra tempo parcial (a partir de um segundo); controles de duração bloqueados durante ciclo.
- Modo Isolar com saída por Escape e atividade atual em destaque.
- Tarefas ordenadas por conclusão, prioridade e data.
- Cache atualizado; testes de navegador ainda necessários.

## v0.9.0
- Validação adicional de backups: datas, volume, revisões duplicadas e ciclos de hábitos.
- Restauração da preferência de volume em memória.
- Ajuda > Manual e Sobre funcionais.
- Melhorias de foco e contraste de controles.
- Preserve o LICENSE existente.

### Testes
Execute `node tests/backup.test.cjs` para validar seis cenários de backup. Testes interativos e offline continuam pendentes: o navegador do ambiente bloqueou o servidor local.

## v1.0.0-rc.1
- Manual local disponível em Ajuda > Manual, incluído no cache offline.
- Navegação do service worker distingue o manual da página principal.
- Validação de limites de timestamps de tarefas em backups.
- Testes adicionais de recorrências e backups.
- Candidata à versão estável; validação interativa e offline ainda necessária.

## v1.0.0-rc.2
- Desvinculação de atividades excluídas sem apagar históricos.
- Normalização de vínculos órfãos em backups antigos.
- Estados vazios e indicação acessível da página ativa.
- Testes adicionais de integridade.
- Testes de navegador e offline ainda pendentes.

## v1.0.0-rc.3
- Recuperação de foco vencido: registra apenas a fase de foco pendente e inicia a próxima fase a partir do retorno, sem contabilizar ciclos ausentes.
- Início, encerramento e transição de foco revertem alterações em memória se a gravação falhar.
- Testes unitários de recuperação temporal.
- Testes interativos, instalação e operação offline ainda pendentes.

## v1.0.0
- Consolidação da rc.3, com versão sincronizada no aplicativo, manual e cache.
- Preservada a chave orbitar.v1 e as funcionalidades anteriores.
- Execute `node --test tests/*.cjs` para as 27 verificações existentes.
- A publicação não equivale a certificação de estabilidade: instalação PWA, áudio e auditoria completa de acessibilidade requerem validação adicional.

## v1.1.0
Barra de identificação com logotipo original alinhado à esquerda e cor dos botões ativos. Menu independente com os sete menus à esquerda e controles circulares de tela cheia e modo claro/escuro à direita. A preferência de modo é compartilhada com Aparência e persistida na chave existente. Tela cheia depende da API do navegador; Esc pode encerrá-la. Menus reservados permanecem inalterados.

## v1.2.0 — Estrutura orbital (etapa 1/5)
Orbitar é a primeira opção de Ações e da barra lateral. A página apresenta uma esfera central simbólica, uma órbita com 30 marcações ilustrativas e a esfera do usuário, em SVG adaptado à paleta ativa. Nesta etapa a posição é fixa; catraca, histórico e filtros serão implementados posteriormente. Nenhum registro novo é criado e o formato de backup permanece inalterado.

## v1.2.1 — Mecânica orbital (etapa 2/5)

Catraca de 30 dias locais, terminando hoje. Arraste, clique, use a roda ou as setas; Home/End selecionam os extremos. Encaixes com limiar angular e transição suave. Som opcional, desligado por padrão, sintetizado offline. A navegação para nos extremos; histórico e filtros ficam para as próximas etapas.

## v1.2.2 — Integração dos dados (etapa 3/5)

Histórico diário real na órbita de 30 dias, com identificação dos sete módulos, etiquetas informativas e estado vazio. Eventos passados são horários agendados, não presença confirmada. Capturas novas recebem data; antigas sem data e capturas convertidas não aparecem como capturas históricas. Tarefas reabertas e registros excluídos não mantêm histórico independente. Filtros orbitais ficam para a etapa 4.

## v1.2.3 — Filtros e visualização (etapa 4/5)
Períodos de 7, 30, 90 dias, 12 meses e personalizado (até 3660 dias, sem datas futuras). Até 90 dias: encaixes diários; períodos maiores: meses civis, com extremos parciais. Filtros combináveis por etiqueta e ações. Pontos maiores indicam mais registros filtrados, inclusive agendamentos passados não confirmados. Preferências mantidas durante a sessão. O histórico continua derivado dos registros atuais.

## v1.2.4 — Consolidação orbital (etapa 5/5)
Catraca circular bidirecional, com passagem contínua entre extremos e voltas sucessivas. O arco fecha ao avançar do último para o primeiro encaixe. As datas se repetem dentro do período escolhido. Intervalos de um único encaixe não giram. Seleção direta pelo caminho angular mais curto; histórico não é reconstruído quando a seleção permanece igual.

## v1.2.5 — Refinamento visual e sonoro
Esfera central sem texto. Clique horário original preservado (850–180 Hz); clique anti-horário com a mesma duração e intensidade, mas frequência de 720–230 Hz. A direção é determinada pela variação angular real, inclusive na passagem entre extremos.

## v1.2.6 — Personalização da identidade orbital

Clique no nome junto à esfera menor para editar o nome ou apelido (até 24 caracteres). O nome acompanha a órbita, é salvo localmente e incluído no backup. Campo vazio restaura “Você”. Enter ou Espaço no rótulo também abre o editor.

## v1.2.7 — Cartão de identidade orbital
- Cartão horizontal com nome e foto opcional, acompanhando a esfera.
- Editor local com recorte, ampliação e posição da foto (256 × 256 pixels).
- Exibir identidade, ao lado do clique sonoro, oculta todo o cartão sem apagar o perfil.
- Foto e visibilidade persistem localmente e integram o backup; backups antigos continuam compatíveis.

## v1.2.8 — Navegador orbital flutuante (etapa 1/3)
Painel fixo no canto inferior direito da página Orbitar, com espaço reservado para o histórico logo abaixo dos filtros. Remoção das legendas decorativas e instruções acessíveis pelo botão de ajuda. Movimentação, redimensionamento manual e recolhimento ficam para as próximas etapas.

## v1.2.9 — Navegador orbital móvel (etapa 2/3)
Arraste pelo cabeçalho e ajuste a largura pela alça inferior direita. Setas do teclado disponíveis nos dois controles. Posição e largura são salvas localmente, com limites de tela e botão Restaurar posição. O painel pode sobrepor o histórico quando deslocado. Acoplamento e recolhimento ficam para a próxima etapa.

## v1.2.10 — Consolidação do navegador orbital (etapa 3/3)
Modos flutuante, acoplado à direita e recolhido. O botão Abrir órbita restaura o último modo expandido. Modo e geometria são preservados localmente; a seleção temporal permanece ao alternar modos.

## v1.2.11 — Correções do navegador orbital

- Corrige o bloqueio do arraste na alça de redimensionamento.
- Ajusta a largura pelo movimento horizontal ou vertical dominante e mantém a alça acessível.
- Abre a ajuda em diálogo independente do painel.
- Mantém a navegação temporal existente; suporte ao futuro previsto para os próximos incrementos.

## v1.2.12 — Navegação temporal
- Ajuda não modal, sem bloqueio da página.
- Intervalos futuros e filtro temporal; registros futuros serão integrados na próxima versão.

## v1.2.13 — Planejamento orbital

- Tarefas pendentes com data, hábitos conforme frequência semanal e compromissos futuros (incluindo recorrências) aparecem como previsões, sem contar como realizações.
- Som e identidade ativados por padrão; preferências explícitas são preservadas e incluídas no backup.

## v1.2.14 — Consolidação temporal

- Direção temporal também aplicada a intervalos personalizados, incluindo hoje nos filtros passado e futuro.
- Botão Hoje quando a data está no intervalo; seleção preservada ao alterar etiquetas e ações ou retornar à página.
- Intervalos exclusivamente passados começam na data mais recente; intervalos futuros na primeira data.
- Sete verificações adicionais de filtros personalizados.

## v1.2.15 — Alinhamento global

- Área de trabalho alinhada ao topo, com centralização apenas horizontal.
- Títulos e subtítulos dos módulos com tipografia e margens compartilhadas.
- Retorno ao topo ao trocar de módulo; atualização do mesmo módulo não força rolagem.
- Modo Isolar de Focar mantém a centralização intencional.

## v1.3.0 — Salvamento diário
Arquivo contém apenas Salvar e Abrir. Salvar escolhe uma pasta na primeira utilização em navegadores compatíveis com File System Access API, grava Orbitar-AAAA-MM-DD.json pela data local e substitui o arquivo do mesmo dia. A referência da pasta é armazenada em IndexedDB quando permitido. Permissões podem ser solicitadas novamente. Em navegadores sem suporte, usa download, sem garantia de substituição. Abrir mantém a restauração existente; a revisão está prevista para v1.3.1. O armazenamento automático local continua independente.

## v1.3.1 — Abrir arquivo

- Seletor JSON direto, sem janela de restauração de backup.
- Validação antes da confirmação; cancelamento ou erro preserva os dados locais.
- Compatibilidade com backups anteriores e limite de 20 MB.
- Mensagens na barra de status; confirmação de substituição integral.

## v1.3.2 — Consolidação do menu Arquivo
Ctrl+S salva e Ctrl+O abre (Cmd no macOS). Atalhos não iniciam operações concorrentes nem atuam com diálogo aberto.

## v1.3.3
- Modo acoplado padrão (preferências existentes preservadas). Esfera indica etiqueta ou ação única. Logo abre Orbitar; Ajuda > Blog abre o blog oficial. Sistema > Verificar consulta o Service Worker e sinaliza atualização preparada; ativação manual prevista para v1.3.4.

## v1.3.4 — Atualizar
Sistema > Atualizar é habilitado quando há um Service Worker preparado. Confirmação e gravação local precedem a ativação; a aba solicitante recarrega após controllerchange. Outras abas recebem aviso para recarregar. Cronômetros persistidos são recuperados; áudio ambiente precisa ser reiniciado. A primeira migração a partir de v1.3.3 requer fechar todas as abas e reabrir. A instalação automática quando não há abas abertas continua sendo o comportamento nativo.

## v1.3.5 — Consolidação
- Bloqueia abertura e salvamento durante ativação; distingue falha de preparação de ausência de atualização.
- Limpeza restrita aos caches versionados do Orbitar.
- Teste de publicação: mantenha v1.3.4 aberta, publique v1.3.5, use Sistema > Verificar e Atualizar; confirme em Ajuda > Sobre e teste offline. Preserve um JSON antes do teste.

## v1.3.6 — Janelas de atualização e aparência
Sistema > Verificar abre uma janela não modal com a versão instalada, estado da consulta e botão Atualizar somente quando preparado. A versão disponível é informada pelo novo Service Worker. Aparência também é não modal, com interruptor alinhado e contraste fixo; o campo legado grade permanece no formato JSON para compatibilidade.

## v1.3.7 — Página inicial
- O aplicativo inicia na página Orbitar, mantendo Fazer disponível no menu Ações.

## v1.3.8 — Cabeçalho e rolagem
- Cabeçalho e rodapé fora da área rolável; rolagem independente do conteúdo e da barra lateral.
- Limites superiores dos painéis flutuantes ajustados à altura real do cabeçalho.


## v1.3.9 — Espaçamento lateral

- Área de trabalho ocupa toda a largura da coluna disponível, sem limite de 1200 px ou margens externas automáticas.
- Preserva o espaçamento interno e a rolagem independente.

## v1.4.0 — Calculadora

Ferramentas > Calculadora abre uma janela não modal, arrastável pelo cabeçalho. Operações básicas, porcentagem, quadrado, raiz, inverso e troca de sinal. Usa vírgula decimal e funciona offline. Memória, histórico e atalhos ficam para a próxima etapa.

## v1.4.1 — Memória e produtividade

Calculadora: memória MC, MR, M+, M− e MS; histórico de até 50 resultados, reutilização e limpeza; teclado quando a janela está em foco; copiar e colar números. Memória e histórico permanecem durante a sessão, inclusive ao fechar a janela, mas não após recarregar.

## v1.4.2 — Consolidação da Calculadora

- Redimensionamento pela alça inferior direita ou setas quando em foco.
- Memória, histórico e geometria salvos localmente, separados do backup de atividades.
- Ajuste aos limites da janela e rolagem interna.
- O cálculo em andamento não é restaurado após recarregar.

## v1.4.3 — Calculadora sem barras de rolagem

Layout compacto adaptativo, altura mínima de 460 px quando disponível e histórico paginado de cinco resultados. O histórico abre à direita quando há espaço ou substitui temporariamente o teclado.

## v1.5.0 — Fundação da Datacalc

Ferramentas → Datacalc: entrada direta de datas, calendário com mês e ano editáveis, atalhos Hoje e Limpar, inversão e intervalo em dias. Motor civil gregoriano de 0001 a 9999. Demais modalidades, histórico e integração serão incrementais.

## v1.5.1 — Cálculos fundamentais da Datacalc
Intervalo com decomposição civil, deslocamento composto (anos e meses antes de semanas e dias), idade e consulta de data com semana ISO. Entrada direta com formatação de dígitos contínuos. Datas civis gregorianas de 0001 a 9999. Histórico, dias úteis, integração e redimensionamento permanecem planejados.

## v1.5.2 — Calendário de trabalho
Dias úteis: contagem e deslocamento, jornada semanal configurável e cadastro local de feriados por data e abrangência. Pontos facultativos não são descontados. Não é uma calculadora de prazos legais.

## v1.5.3 — Histórico e produtividade

Datacalc: contagem regressiva por data civil, cópia de resultado, registro explícito de até 50 cálculos locais, histórico paginado de três itens, reutilização e exclusão. O histórico pode ser desativado.


## v1.5.3.1 — Correção e estabilização

- Corrige a expectativa desatualizada do teste de versionamento.
- Suporta versões de quatro componentes na limpeza de caches, preservando caches alheios.
- Mantém as funcionalidades da Datacalc.

## v1.5.4 — Integração da Datacalc

Datas resultantes de deslocamentos, consulta e contagem regressiva podem preencher os formulários Fazer e Agendar. Eventos iniciam às 09:00, editáveis. Nenhum registro é criado sem Salvar. Resultados de duração não habilitam esses atalhos.

## v1.5.5 — Consolidação da Datacalc
- Máscara progressiva de datas, fechamento do calendário por Escape e ajuste de abertura vertical.
- Próximo aniversário com opção de 1º de março para nascidos em 29/02 (a decomposição da idade continua usando o último dia do mês).
- Progresso percentual opcional na contagem regressiva.
- Gerenciamento de feriados em página alternativa; janela compacta com ajuste de largura por mouse ou teclado e geometria local.
- Validação visual e comportamento em alturas extremas ainda pendentes.

## v1.5.6 — Revisão de qualidade
- Regra de aniversário aplicada também à idade; barra de progresso; cópia detalhada; ajuste de altura limitado ao espaço disponível e ao conteúdo.
- Validação visual ainda pendente.

## v1.6.0 — Integração estrutural do Mapear

Ferramentas → Mapear abre o editor original em janela flutuante isolada, com tema sincronizado e cache offline. Mapas usam armazenamento local separado; exportação PDF, backup geral e refinamento da janela ficam para etapas posteriores. Licença MIT em mapear/LICENSE.

## v1.6.0.1 — Recolhimento universal
Use − para recolher uma janela e seu botão na barra inferior para restaurá-la. Fechar remove o botão. O conteúdo permanece na sessão. A órbita compartilha a barra quando a página Orbitar está ativa.

## v1.6.1 — Editor de mapas

- Atalhos restritos à área de desenho; navegação por Shift+Tab e movimentação por setas.
- Proteção da composição de texto, correção da exclusão após edição e da duplicação de grupos.
- Normalização de coordenadas importadas e centro do zoom corrigido.
- PDF e revisão visual permanecem pendentes.

## v1.6.3 — Ergonomia do Mapear

Redimensionamento pelo canto inferior direito ou setas (16 px), maximização e restauração, geometria local e barra de edição adaptativa. O ajuste ao mapa considera a altura real das barras. O painel de mapas ainda pode rolar; paginação e PDF permanecem pendentes.

## v1.6.3
Mapear: mapas nomeados, lista paginada, duplicação e renomeação; salvamento e abertura pelo arquivo geral do Orbitar. Exportação individual JSON/Markdown removida. PDF previsto para próxima versão.

## v1.6.4 — Exportação PDF
Gerar PDF no Mapear exporta o mapa inteiro em uma página, offline, com papel, orientação, fundo, título e data opcionais. PDF rasterizado em alta resolução; mapas muito grandes podem perder legibilidade. Os mapas editáveis continuam no backup geral.

## v1.6.5 — Revisão do Mapear
- Prévia gráfica do PDF usando o mesmo renderizador da exportação.
- Configuração compacta em janelas baixas.
- PDF permanece rasterizado; exportação vetorial pendente.

## v1.6.6 — Revisão de qualidade

- Limites do PDF incluem pontos de controle das conexões, com margem de 16 unidades.
- Prévia com resolução reduzida, exportação preservada.
- Validação de dimensões e correção de informações obsoletas no manual.

## v1.6.7 — Padronização da nomenclatura

Calculadora permanece; Datacalc passa a Datadora e Mapear a Mapeadora. Os nomes anteriores nas notas históricas correspondem às versões da época. Identificadores internos, caminhos, chaves de armazenamento e estrutura dos backups permanecem inalterados.

## v1.7.0 — Orçadeira
Janela flutuante com cadastro, edição e exclusão de itens, quantidades até três casas decimais, preços em reais e total em centavos. Rascunho local nesta etapa; múltiplos orçamentos e backup integrado previstos para v1.7.1.

## v1.7.1 — Gerenciamento da Orçadeira
Múltiplos orçamentos, categorias por item, renomeação, duplicação e exclusão. Dados incluídos no backup geral; rascunho anterior migrado na inicialização. Backups anteriores sem orçamentos restauram um orçamento vazio.

## v1.7.2 — Operações financeiras
Descontos fixos ou percentuais, frete, taxas, outros acréscimos, limite e realizado por orçamento. Valores em centavos; desconto limitado ao subtotal. Dados incluídos no backup geral.


## v1.7.3 — Comparação de orçamentos

Orçadeira: condições comerciais por orçamento (fornecedor, pagamento, prazo, garantia e observações); comparação de até três propostas distintas pelo total previsto, com barras proporcionais e detalhes paginados. Os dados comerciais integram o backup geral.

## v1.7.4 — PDF da Orçadeira
Exportação offline do orçamento ativo, texto selecionável, páginas A4 e prévia textual paginada.

## v1.7.5 — Consolidação da Orçadeira
Prévia gráfica em canvas e PDF com cabeçalho colorido e rodapé, usando a mesma geometria de página. Texto selecionável preservado. Validação visual no navegador pendente.

## v1.8.0 — Cronografadora
Cadastro, edição e exclusão de etapas, duração em dias corridos, progresso e Gantt paginado. Rascunho local independente do backup geral nesta etapa.

## v1.8.1 — Gerenciamento da Cronografadora
Múltiplos cronogramas, criação, renomeação, duplicação, exclusão, migração do rascunho e backup integrado.

## v1.8.2 — Organização das etapas
Subetapas, responsáveis, prioridades, cores e marcos de um dia. Hierarquia validada sem ciclos; ao excluir uma etapa, suas filhas passam ao nível do pai.

## v1.8.3 — Dependências
Vincule etapas pelos quatro tipos temporais. Conflitos são sinalizados; Reprogramar adia etapas mediante confirmação, preservando duração. Excluir remove vínculos associados.

## v1.8.4 — Visualização temporal
Escalas por intervalos, navegação, Hoje, lista cronológica e conexões na página visível.

## v1.8.5 — Acompanhamento
Indicadores ponderados pelas durações das etapas sem filhas; atrasos após o término previsto. Encaminhamento de etapas para Fazer e marcos para Agendar, com formulário editável e salvamento explícito.

Cronografadora: PDF vetorial A4/A3 paisagem, prévia paginada e exportação offline do projeto inteiro.


### v1.8.6.1
Cronografadora: paginação pela altura medida das linhas e da lista, formulários recolhíveis, encaminhamento agrupado e reserva inferior para a bandeja.

### v1.8.6.2
- Rolagem vertical discreta apenas nas etapas da Cronografadora, sem paginação da lista. Conexões SVG acompanham o conteúdo; paginação PDF preservada.

### v1.8.7
- PDF: responsáveis e prioridades, ajuste do comprimento dos nomes à coluna.
- Revisão de regressão e preservação da rolagem das etapas.

### v1.9.0
- Memorizadora: coleção única de cartões frente/verso, cadastro, edição, exclusão, navegação e salvamento integrado. Até 1000 cartões, 500 caracteres por face.

### v1.9.1
Baralhos independentes na Memorizadora: criar, renomear, duplicar e excluir. Coleções antigas são migradas para Meu baralho. Até 100 baralhos, 1.000 cartões por baralho.

### v1.9.2
Sessões de estudo sequenciais ou aleatórias, quantidade configurável, avaliação em quatro níveis e resumo temporário. Sem repetição espaçada ou histórico persistente.

### v1.9.3
Repetição espaçada local: revisões vencidas e cartões novos, intervalos adaptativos em dias (1/2/3/5 iniciais), avaliações salvas imediatamente, próxima revisão e contagem de pendências. Duplicação e alteração de conteúdo reiniciam o progresso.

### v1.9.4
Indicadores por baralho, histórico limitado a 200 avaliações por cartão e previsão de sete dias. Backup inclui preferências locais das ferramentas, memória e históricos registrados da Calculadora e Datadora. A abertura de novos backups recarrega a interface.

### v1.9.5
Pesquisa na frente e verso sem distinção de acentos ou maiúsculas, filtros por revisão e movimentação entre baralhos com histórico preservado.

### v1.9.6
- Memorizadora: preparar tarefa, evento ou foco livre para o baralho ativo; lançar sessão concluída com resumo e duração aproximada. Transferências manuais, sem sincronização automática.

### v1.9.7
- Consolidação da Memorizadora: proteção da edição, virada por clique e teclado, preferências de sessão incluídas no backup e validação de coleções.

## v1.10.0
Conversora offline: comprimento, massa, volume e temperatura; valor e unidades persistidos no JSON geral, geometria nas preferências portáteis.

## v1.10.1
Conversora: oito categorias adicionais, 49 novas unidades, incluindo distinção SI/IEC para dados digitais. Interface e persistência existentes preservadas. Tempo usa dias de 24 horas e semanas de sete dias.

## v1.10.2
Conversora: precisão de 1 a 15 algarismos significativos, notação automática, decimal ou científica, preferências no JSON. Formatação não altera o valor calculado.

## v1.10.3
Histórico manual e favoritos da Conversora, até 50 registros por coleção, com reutilização, exclusão e persistência no JSON.

### v1.10.4
Conversora: Todas as unidades apresenta conversões da categoria em páginas de três resultados, respeitando precisão e notação. Usar seleciona a unidade de destino.

### v1.10.5
- Conversora: envio manual de resultados para Fazer, Capturar e Lançar, com confirmação nos formulários existentes e persistência central.

### v1.10.5.1
- Versão central em `version.js`, compartilhada entre aplicativo e Service Worker. Corrige Sistema > Verificar e mantém Sobre sincronizado. Atualize também o README e o manual a cada release; os testes verificam a consistência.

### v1.10.6
- Conversora: restauração do painel de histórico, favoritos ou todas as unidades; painel de envio permanece temporário. Validação de registros nulos e normalização de favoritos.

### v1.10.7
- Consolidação da Conversora: limites de temperatura, conversão na mesma unidade e recuperação de preferências antigas.
- Seleção de resultado simultâneo respeita falha de salvamento.

## v1.11.0 — Sistema de design unificado

Base CSS compartilhada pelas sete ferramentas, incluindo o editor incorporado da Mapeadora. Tokens de cores derivados do tema global, tipografia, bordas, foco e superfícies. Layouts e dados preservados; revisão visual no navegador pendente.

## v1.11.1 — Janelas flutuantes

Ícones SVG locais nos sete cabeçalhos, controles e alças com estilo comum, maximização e restauração na Calculadora e Datadora, preservando a geometria normal.

## v1.11.2 — Componentes internos

Campos, rótulos, resultados, estados desabilitados e espaçamentos de navegação compartilham tokens temáticos. A Mapeadora adota os estilos nos painéis, preservando as cores semânticas dos nós. Layouts adaptativos e armazenamento permanecem inalterados.

## v1.11.3 — Revisão de distribuição

Memorizadora com janela flexível, cartão expansível, filtros em duas colunas e destino explícito quando não há outro baralho. Rolagem de contingência no corpo em dimensões reduzidas; controles de janela ordenados por função. Cronografadora mantém a rolagem das etapas.

## v1.11.4 — Contraste temático

Bordas interativas usam o destaque integral; placeholders usam a cor de texto e o foco respeita cores forçadas. Testes calculam contraste das 16 combinações a partir das paletas e superfícies reais. Inspeção visual completa ainda pendente.

## v1.11.5 — Consolidação técnica
- O salvamento rejeita arquivos acima de 20 MiB, o mesmo limite da abertura, em vez de produzir um arquivo incompatível.
- Teste de ida e volta JSON com amostras das sete ferramentas e preferências de aparência; teste do limite em bytes UTF-8.
- A inspeção visual no Chromium foi bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR. A revisão visual e a restauração de rascunhos não confirmados continuam pendentes.


## v1.11.6 — A Calculadora preserva o cálculo em andamento no armazenamento local e no JSON geral, com validação e compatibilidade com arquivos antigos. A revisão visual e os demais rascunhos continuam pendentes.

## v1.11.7 — Persistência da Datadora

Preserva modalidade e campos de cálculo por modalidade, inclusive datas incompletas, opções e rascunho de feriado, no armazenamento local e no JSON geral. Resultados são recalculados ao restaurar. Arquivos antigos continuam aceitos.

## v1.11.8 — Persistência da Mapeadora

Rascunhos de título e texto de nós, modo de seleção múltipla e opções de PDF integram o estado central e o JSON geral. Salvar não encerra a edição ativa. Mapas antigos continuam compatíveis.

## v1.11.9 — Persistência da Orçadeira
Rascunhos de itens (inclusive edição), valores financeiros e condições comerciais são preservados por orçamento no JSON geral, sem aplicar valores ainda não confirmados. Reabra o painel correspondente para recuperar os campos.

## v1.11.10 — Persistência da Cronografadora

Os rascunhos de etapas, edição, dependências, escala temporal, visualização e formato PDF são preservados por cronograma no JSON geral. Os cálculos usam apenas etapas confirmadas.

## v1.11.11 — Persistência da Memorizadora

Rascunhos de cartões, filtros, posição, face, opções de estudo e sessão em andamento são preservados por baralho no JSON geral. Avaliações confirmadas continuam registradas nos cartões.

## v1.11.12 — Revisão da Conversora
A página do histórico, favoritos e conversões simultâneas é preservada no JSON geral. A conversão de Fahrenheit evita transbordamento intermediário em valores extremos. Mantidos os rascunhos e as preferências existentes.

## v1.11.13 — Consolidação geral

O salvamento valida o JSON com as mesmas regras da abertura antes de gravar ou baixar o arquivo. Dados incompatíveis são sinalizados sem substituir o backup anterior. Testes integrados cobrem os oito temas nos dois modos e rascunhos das sete ferramentas.


## v1.12.1
Fundação do menu Dados: panorama inicial com contagens dos registros existentes, análise voluntária desativada por padrão, preferência incluída no JSON geral e histórico integrado preservado. As demais seções são preparatórias; não há coleta de eventos nesta versão.

## v1.12.2 — Registro de eventos

Análise voluntária registra eventos de ações confirmadas, sem textos, localmente e no JSON geral. Indicadores mostra os últimos 20 eventos; Privacidade permite apagar o histórico. Limite de 2.000 eventos recentes. Importação não gera eventos. Não há reconstrução retroativa nem registro detalhado das ferramentas nesta etapa.

## v1.12.3 — Panorama pessoal

Indicadores de eventos em 7, 30 ou 90 dias, comparação com período anterior e distribuição por ação. O período selecionado integra o JSON geral. Ausência de eventos não indica ausência de atividade; a cobertura é limitada ao histórico voluntário.

Validação PWA: o teste de resposta de versão consulta version.js, sem fixar a versão anterior. A consulta não ativa o Service Worker.

## v1.12.4 — Análise de tarefas

Dados → Análise de tarefas: situação atual, prioridades, conclusões em 7/30/90 dias, comparação anterior, datas planejadas e eventos. Exige consentimento; usa datas atuais, não histórico de alterações. O período é compartilhado com Panorama e salvo no JSON geral.

## v1.12.5 — Análise de hábitos
Análise de hábitos: períodos de 7, 30 e 90 dias, metas atingidas entre registros, pausas, comparação temporal e distribuição semanal. Usa metas e calendário atuais; dias sem registro não são falhas. Soma lançamentos vinculados e exclui dias congelados das proporções. Requer consentimento; período compartilhado no JSON geral.

## v1.12.6 — Análise temporal

Dados → Padrões temporais: distribuição de eventos por hora, faixa horária e dia da semana, dias com registros e comparação anterior em 7/30/90 dias. Exige consentimento; período compartilhado no JSON geral. Horários locais da consulta representam registros, não duração ou momento real da atividade.

## v1.12.7 — Análise das ferramentas

Dados → Análise das ferramentas: aberturas explícitas das sete ferramentas, dias com registros e comparação anterior em 7/30/90 dias. Consentimento obrigatório; histórico separado de até 2.000 aberturas, integrado ao JSON geral, sem conteúdos, duração ou resultados.

## v1.12.8 — Dimensões

Menu Dados com nomes de uma palavra. Roda da Vida voluntária, com 3 a 12 dimensões personalizáveis, notas de 0 a 10 ou sem avaliação. As avaliações atuais integram o JSON geral; não há histórico de avaliações. Privacidade permite apagar avaliações e eventos.

## v1.12.9 — Descobertas

Motor local voluntário de regras descritivas sobre horários, prazos, hábitos e ferramentas. Períodos de 7/30/90 dias, amostras mínimas, evidências, limitações e perguntas de reflexão. Sem inferência causal ou armazenamento adicional.

## v1.12.10 — Correlações

Correlações: coeficiente de Pearson em seis pares de medidas diárias, com consentimento, mínimo de cinco dias pareados e variação em ambas as medidas. Exclui hoje e dias sem registros de ambas as medidas. Usa registros existentes e configurações atuais; não implica causalidade.

## v1.12.11 — Evolução
Metas pessoais com progresso manual e registros voluntários das dimensões, com comparação por nome. Dados locais no JSON geral.

## v1.12.12 — Reflexões
Diário voluntário com perguntas livres ou derivadas de Descobertas, rascunho persistente, registro datado, edição e exclusão. Até 365 registros de 4.000 caracteres; textos locais incluídos no JSON e apagados pelo controle de privacidade.

## v1.12.13 — Relatórios
Síntese local com consentimento, períodos de 7, 30 e 90 dias e exportação TXT mediante confirmação. Inclui indicadores, descobertas, correlações, metas, dimensões e contagem de reflexões, sem seus textos ou rascunhos. Não armazena cópias dos relatórios.

## v1.12.14 — Gerenciamento
Gerenciamento: inventário dos sete grupos analíticos, exclusão seletiva confirmada mesmo com coleta desativada, verificação estrutural do JSON geral e acesso ao salvamento. Não exclui ações originais. Dimensões excluídas retornam à lista padrão sem notas.

## v1.12.15 — Privacidade
Consentimento confirmado, coleta independente de eventos de ações e aberturas de ferramentas, preferências no JSON geral e exclusão integral com desativação. Desativar categorias não apaga históricos nem impede análise de registros existentes quando ativa. JSON e TXT não são criptografados.

## v1.12.16 — Consolidação geral

- Centraliza o encaminhamento do menu Dados, preservando o Histórico integrado.
- Uniformiza os valores padrão das preferências analíticas em arquivos antigos.
- Acrescenta acesso à Privacidade em Indicadores quando a análise está desativada.
- Amplia os testes de integração do menu e do JSON analítico completo.

## v1.13.1 — Diagnóstico

Diagnóstico técnico sem alteração da lógica funcional. O diagnóstico original permanece no histórico Git. Dois testes TODO reproduzem defeitos conhecidos; não representam correções.

## v1.13.2 — Integridade
Proteção contra sobrescrita sequencial entre abas e bloqueio de gravação quando a estrutura local básica é inválida. Recuperação mediante abertura de backup válido.

## v1.13.3 — Consolidação técnica
Validação completa na leitura local, aviso de conflito entre abas, restauração de preferências a partir dos valores originais, bloqueio de atualização quando mapas não podem ser preservados, redução de gravações redundantes e respeito à preferência de movimento reduzido. Correlações explicitam o possível viés dos dias sem registro. Permanecem as limitações de localStorage, concorrência não atômica e rascunhos de formulários não registrados.

### v1.14.0 — NetReviews
Sistema > NetReviews abre o monitor integrado de conexão, com nota, indicadores, fila de servidores e gráfico. Iniciar/Pausar controla as requisições HTTP externas; fechar ou recolher pausa a coleta. Até 2.000 medições são preservadas no JSON geral. Adaptado de NetReviews (Magpe, MIT; LICENSE-NetReviews). Não mede ping ICMP nem velocidade de download.

## v1.14.1
NetReviews: nota e gráfico em proporção 20/80, monitoramento automático e painel compacto.

## v1.14.2
Botão de paleta na barra superior: alterna os oito temas em ciclo, preserva o modo claro/escuro e salva a preferência no JSON geral.

## v1.15.1

Aparência: modo automático, fonte, tamanho, intensidade, arredondamento, opacidade e animações; preferências incluídas no JSON geral.

## v1.15.2 — Interface
Configurações > Interface: densidade, página inicial, dicas contextuais e restauração opcional das janelas de ferramentas. As dimensões continuam sob controle dos mecanismos individuais das ferramentas.

## v1.15.3 — Preferências
Preferências regionais: formatos de data, hora e números, moeda de referência, ordem semanal dos hábitos e confirmação de exclusão de registros. A moeda não converte valores nem altera orçamentos existentes.

## v1.15.4 — Ações

Preferências de ações: prioridade e ordenação de tarefas, visibilidade das concluídas, dias padrão de hábitos e duração de foco e pausa. Não altera registros existentes.

## v1.15.5 — Ferramentas
Configurações > Ferramentas: histórico inicial da Calculadora, modalidade inicial da Datadora e precisão/notação inicial da Conversora. Preferências validadas no JSON geral; redefinir não apaga dados. Aplicação na inicialização das ferramentas, preservando precisão e notação de conversões já salvas.

## v1.15.6 — Notificações

Configurações de lembretes de Agendar: ativação, avisos internos, notificações do sistema e ocultação do nome do acontecimento. Permissão e teste disponíveis na janela. Preferências no JSON geral; permissão do navegador não é exportada. Lembretes dependem do aplicativo em execução.

## v1.15.7 — Armazenamento

Configurações > Armazenamento: escolha entre pasta e downloads para o backup geral, consulte estimativas de uso e exporte o JSON. A preferência é portátil; permissões e pasta não são. Nenhum dado é excluído.

## v1.15.8 — Privacidade

Configurações > Privacidade: confirmação opcional de exportação do JSON completo, ocultação prioritária dos nomes nos lembretes e acesso à análise pessoal. Preferências portáteis; sem criptografia ou exclusão de dados.

## v1.15.9 — Acessibilidade

Configurações > Acessibilidade: foco de teclado reforçado, links sublinhados e movimento reduzido na interface principal. Preferências portáteis no JSON geral; redução de movimento do sistema respeitada.

## v1.15.10 — Atalhos

Iniciar reúne Salvar, Abrir e Arquivo. Arquivo agrupa conteúdos arquivados em gavetas por ação; Restaurar devolve o registro à origem. Configurações > Atalhos permite ativar ou desativar os atalhos globais de Salvar e Abrir; as preferências integram o JSON geral.

## v1.15.11 — Redefinir

Configurações > Redefinir permite restaurar categorias selecionadas, com confirmação e preservação dos conteúdos. Os padrões são gravados no estado geral e acompanham o JSON. A privacidade analítica em Dados e as permissões do navegador não são alteradas.

## v1.15.13 — Integração

Menu: Iniciar, Ações, Ferramentas, Dados, Configurações, Sistema e Ajuda. Atalhos em lista vertical com controle geral para comandos de arquivo, Mapeadora e Calculadora. Navegação acessível por teclado permanece disponível. Preferência integrada ao backup e à redefinição.

## v1.15.13 — Ajuste de Atalhos
Lista compacta, janela mais larga e rolagem somente quando necessária para manter o conteúdo acessível.


## Gamificação — v1.16.73
Configurações > Gamificação permite ativar ou desativar a área de jogos (desativada inicialmente). O botão Gamificação, entre Configurações e Sistema, abre Início quando habilitado; caso contrário, abre a configuração. O perfil possui nome ou apelido e 12 avatares em três colunas. A seleção e o nome são salvos localmente e no JSON completo, inclusive quando a área está desativada. Os avatares são recursos fixos em cache offline, com colorização pelo tema via CSS. Não há XP, Loja ou Ateliê nesta etapa.

## Identidade — v1.16.74
Página de perfil com avatar, nome, XP persistido (zero por padrão), 36 espaços de conquistas e 60 espaços de inventário (12 armas, 36 elixires, 12 jaquetas). Munições excluídas. Loja e concessão de XP/conquistas ainda não implementadas.

## Loja — v1.16.75
60 artigos únicos, preços provisórios: armas 300 XP, elixires 100 XP, jaquetas 500 XP. Compra debita saldo e registra propriedade no perfil; sem efeito consumível. Imagens disponíveis offline. A concessão de XP permanece pendente.

## Vitrine — v1.16.76
Catálogo em três colunas com busca, categorias, ordenação, página individual acessível pela imagem, descrição ampliada, artigos relacionados e confirmação de compra. Mantém os preços e a persistência da versão anterior.

## Galeria — v1.16.77
Ateliê com 48 quadradinhos de 10 XP, sorteio sem repetição, 12 salões com 12 obras cada, retorno ao Ateliê e progresso salvo no perfil e no JSON geral.

## v1.16.79

- Identidade: margem superior de 12 px, igual aos demais painéis da gamificação.

### v1.16.80 — Economia integrada
Focar 25, Habituar 20, Fazer 15, Lançar 10 e Agendar 5 XP/h. Fases de 480 h (12 fases). Foco contabilizado ao encerrar a sessão; tarefas pelo cronômetro próprio ao concluir; hábitos por duração informada ao cumprir a meta; lançamentos novos pela duração registrada (data/hora de término); agenda por confirmação de ocorrência encerrada e duração realizada. Intervalos sobrepostos recebem a maior taxa, sem duplicar horas, durante a jornada. Créditos registrados são permanentes; edições e exclusões não estornam XP. Dados anteriores preservam o saldo e a taxa histórica. Preços: armas 300, elixires 100, jaquetas 500, quadrados 10 XP (48 por obra). Sem XP por navegação. Dados de duração manual são autodeclarados.

## v1.16.92 — Conhecimento institucional do Orbit
Base de orientação incorporada às instruções compartilhadas dos provedores de IA. Não consulta registros pessoais nem executa ações. Modo Demonstração permanece simulado.

## v1.16.93 — Contextualização do Orbit

Em Configurações > Inteligência, habilite a solicitação de contexto e salve. Cada mensagem exige confirmação com prévia dos dados e provedor. A recusa envia somente a conversa. A projeção inclui até 20 registros ativos por categoria e totais de ferramentas compatíveis; exclui notas, anexos, credenciais e estado bruto. Respostas anteriores permanecem no histórico até limpar a conversa. A IA não modifica registros.

## v1.16.94 — Privacidade da conversa
Respostas geradas com contexto autorizado continuam visíveis, mas não são reenviadas automaticamente ao provedor. Trocar provedor ou modelo limpa a conversa e invalida respostas pendentes. Mensagens digitadas pelo usuário continuam no histórico normal; não há garantia de exclusão de dados já enviados ao provedor.

## v1.16.95 — Transparência contextual
Respostas com contexto autorizado recebem identificação no histórico e não são lidas automaticamente em voz alta, mesmo com voz ativada. O histórico continua temporário.

## v1.16.96 — Limpeza consciente
Limpar a conversa exige confirmação quando há mensagens ou resposta pendente; não apaga dados já enviados ao provedor. A projeção contextual tolera registros nulos e preserva valores booleanos permitidos.

## v1.16.97 — Recuperação de mensagens
Em caso de falha, o texto digitado retorna ao campo se estiver vazio. O contexto autorizado é enviado integralmente, sem truncamento posterior à prévia. A projeção aceita estado ausente.

## v1.16.98 — Segurança das conexões
Gemini rejeita redirecionamentos HTTP nas conversas. Provedores online compartilham diagnóstico de erros HTTP sem exibir mensagens arbitrárias do servidor.

## v1.17.0 — Janela Orbit
Layout horizontal adaptativo, histórico com rolagem própria, composição fixa e laboratório em painel sobreposto.

## v1.17.2 — Expressividade
Enter envia; Shift+Enter insere linha. Laboratório oculto. Provedores remotos podem selecionar gestos validados; fala preserva gesto e expressão modular.

### v1.17.2
Contexto desativado por padrão; autorização manual ou durante a sessão no Orbit. Voz independente do contexto, com controles Ouvir e Parar e diagnóstico visível.

## v1.17.3 — Motor emocional
109 emoções catalogadas; comandos naturais explícitos, estado temporário e imagem emocional durante a voz. As imagens emocionais são estáticas; gestos modulares continuam disponíveis quando não há emoção específica.

## v1.17.4 — Personalidade
Pet fictício com temperamento no diálogo e memória emocional de cinco minutos na sessão. Limpar conversa reinicia a memória. Provedores recebem apenas o identificador emocional validado; nenhuma informação adicional de registros é enviada.

### v1.17.5
Correção do ciclo de animação e retorno à composição modular durante a fala.

### v1.17.6
Preserva a imagem emocional durante a fala e por oito segundos após seu término. Movimentos gerais permanecem ativos; sincronização labial modular não se aplica às imagens completas.

### v1.17.7 — Reconstrução visual (pré-validação)
Motor procedural Canvas com seis carcaças, 40 expressões, seleção local, cor temática e animações independentes. O acervo legado permanece no pacote por compatibilidade; a interface flutuante e a integração das novas preferências ao backup ficam para a etapa seguinte. Movimento labial aproximado. A aparência precisa de aprovação visual.

### v1.17.8 — Orbit flutuante (pré-validação)
Cabeça diretamente sobre a interface, arrastável, com balões, seleção e tamanho persistidos em aiPrefs. Acervo PNG antigo e laboratório removidos; catálogo semântico preservado. Voz aproximada, reações locais e integração com adaptadores existentes. Validação visual e provedores reais pendentes.

### v1.18.0 — Consolidação
Correção de posicionamento dos balões, cancelamento de fala e requisições, privacidade do contexto e restauração do recurso da Galeria. Acervo antigo removido.

## v1.18.3 — Cofre seguro
Em Inteligência, use Desbloquear para migrar chaves antigas ou abrir o cofre. A senha mestra (mínimo 12 caracteres) não é persistida. O backup inclui opcionalmente o envelope AES-256-GCM, com PBKDF2-SHA256 (600 mil iterações). A migração é necessária antes de novas gravações se houver chaves antigas. Backups antigos não são alterados. A criptografia não protege contra scripts maliciosos na sessão desbloqueada. O reconhecimento de voz fica para a próxima versão.

## v1.18.4 — Voz e conectividade
Ditado pt-BR pela Web Speech API (pode utilizar serviço remoto), favicon PNG e monitor compacto com coleta compartilhada. O botão NetReviews abre o gráfico integrado; endereço externo oficial não consta nas fontes locais.

## v1.18.5 — Sessão unificada
Senha mascarada na entrada, PIN opcional e cofre em memória durante a sessão. NetReviews antes do Orbit. PIN reduz resistência a ataques offline. Dados pessoais fora do cofre não são criptografados.

## v1.18.6 — Consolidação
NetReviews sem barra de progresso; Configurações > Senha centraliza a troca de senha; balões do Orbit ampliados para 540 px, com adaptação a telas estreitas.

## v1.18.7 — Despertar
Abertura de quatro segundos com seis cabeças, tema ativo e símbolo orbital animado. Pular ou desativar Animações em Aparência. Restauração de backup reutiliza a senha da sessão; backups com senha diferente exigem confirmação. A senha fica apenas em memória durante a sessão.

### v1.18.32
Cartões orbitais direcionam ao controle do registro e exibem estado semântico.

### v1.18.33
- Atualização dos indicadores orbitais em tempo real, pulsação acessível e progresso dos hábitos programados.

### v1.18.34
- Legenda compacta dos cinco estados orbitais abaixo dos filtros.

### v1.18.37
Meu Dia: consulta diária, intervalos consolidados e comparação de sete dias.

## v1.18.37
Meu Dia: gráficos de 7, 30 e 365 dias, totais e média por dia com tempo registrado.

## v1.18.40
Impressão da visualização atual dos relatórios e total diário dourado. Meu Dia inclui todos os registros e barras do período na impressão.

## v1.18.41
Meu Dia: período de 15 dias, escala vertical em horas e rótulos de distribuição alinhados.

## v1.18.42
Estabilização: histórico sem novos nomes duplicados, testes alinhados ao menu Meu Dia e repetição da escala dos gráficos impressos.

## v1.18.45
Descanso automático: aviso imersivo ou discreto, opção desativada e estado orbital turquesa.

## v1.18.46
Avisos sonoros opcionais nas transições de descanso e mensagens locais variadas.

## v1.18.50
Descanso programado registrado separadamente em Meu Dia e Ritmos, sem XP ou tempo trabalhado.

### v1.18.50
Orbit apresenta serenidade e aviso local durante descanso, sem alterar conversas ou chamar IA.

## v1.18.50 — Notificações
Avisos opcionais de início e término do descanso, mediante permissão do navegador. Não há agendamento com o aplicativo fechado.

## v1.18.52 — Integridade temporal
Registro cronológico contínuo; crédito de intervalos encerrados de Fazer sem aguardar conclusão; sessões curtas de Focar preservadas.

### v1.18.54 — Compactação
Filtro de status orbital compacto, com quebra responsiva sem rolagem horizontal.

### v1.18.54
- Focar: configurações e controles lado a lado, cronômetro compacto e histórico contínuo abaixo.

### v1.18.56 — Estrutura visual
Estado de Focar separado do cronômetro, tipografia dimensionada pela coluna, volume contido e cabeçalhos compartilhados das caixas de ação. Sem mudanças nas regras temporais.

## v1.18.56
Focar: regiões de configuração, concentração e ambiente; hierarquia e dimensões responsivas.

## v1.18.57 — Fazer
Indicadores separados, execução agrupada e subtarefas identificadas; lógica temporal preservada.

## v1.18.59 — Agendar
Indicadores separados, campos agrupados e controles de execução responsivos.

## v1.18.60 — Lançar

Indicadores, execução e histórico em regiões distintas; campos responsivos e metadados rotulados.

### v1.18.62 — Sobre
Janela institucional Magpe Stack, versão dinâmica, links oficiais, licenças MIT verificadas e privacidade.

### v1.18.63 — Limpeza estrutural
Removidos documentos intermediários de validação, protótipos textuais do Orbit e diagnóstico antigo da raiz. O histórico Git preserva os originais. Código funcional, testes, licenças e assets mantidos.
