# Ressignificar — estrutura e proteção de dados
**Marco funcional 19/25 · v1.19.99.1 | Estado: Ressignificações protegidas**

## Implementação entregue

- [model.js](../../ressignificar/model.js): contrato puramente local, versão interna 1; ficha, quatro respostas de origem, evidências, interpretações relacionadas, experiências, sessões, revisões e preferências restritivas. IDs UUID aleatórios, referências validadas, limites de tamanho, integridade de instantes reais e transições temporizadas ou sem duração. Convicção ausente (`null`) é diferente de 0%.
- [vault.js](../../ressignificar/vault.js): envelope autônomo `orbitar-ressignificar-vault`, AES-GCM de 256 bits via Web Crypto, IV aleatório de 96 bits novo por gravação, etiqueta de autenticação de 128 bits, chave não extraível derivada via PBKDF2-SHA-256 com 600.000 iterações e sal aleatório de 128 bits independente. AAD vincula versão, formato, KDF, iterações, cifra e sal. Base64 canônica; limites estritos; falha de autenticação, versão ou schema não cria domínio vazio.
- [store.js](../../ressignificar/store.js): transações assíncronas serializadas, validação antes da cifra, conteúdo em memória desbloqueada, compare-and-swap, bloqueio com invalidação imediata das operações pendentes, alteração de senha autenticada, importação autenticada com confirmação explícita e persistência de envelopes sem texto claro.

Os módulos agora são carregados pelo aplicativo e utilizados no cadastro inicial. O adaptador verifica baseline, envelope no disco e estado, antes e após a gravação via save(true), com Web Locks quando disponível nas operações privadas e na troca de arquivo. O mecanismo existente de localStorage continua otimista para outras ações; não é uma transação ACID entre abas. O backup inclui o envelope criptografado independentemente da opção de credenciais do Orbit. Desde v1.19.99.1, a restauração geral valida a estrutura externa da cifra e restaura o cofre bloqueado; a autenticação do PIN ou senha e a validação do domínio ficam para o primeiro acesso privado. Backups sem cofre exigem confirmação explícita da substituição. A área bloqueia ao sair e em conflito de estado. O protótipo segue descartável. Testes de integração executam Web Crypto e armazenamento simulado; não houve auditoria externa ou teste em navegador desktop real. Recomenda-se verificar com fichas fictícias e guardar backups antes de confiar informações sensíveis à versão em desenvolvimento.

A etapa 7 reutiliza o schema interno v1 e o mesmo cofre para as quatro respostas de Origem. Estados unknown e unanswered são gravados com texto vazio; answered exige texto. A resposta anterior só permanece temporariamente na interface enquanto se alterna o seletor, e não é gravada se o usuário salvar outro estado. O conteúdo não aparece no diário, no Orbit nem em análises nesta etapa.

A etapa 8 utiliza o mesmo schema e cofre para registros de evidências: UUID próprio, horário de registro, data do acontecimento opcional, fato, local, comportamento e circunstâncias. Os campos ficam privados; nenhum texto ou registro é projetado para o jogo, Meu Dia ou Orbit nesta etapa.

A etapa 11 permite editar e excluir experiências voluntárias armazenadas no cofre, com descrição, referência opcional ao ID da ação existente, data de revisão facultativa e observação. A data de gravação é automática; não representa o momento real do acontecimento. O vínculo é unidirecional e não concede XP, não altera a ação relacionada nem envia texto ao Orbit. A extensão opcional `experiences[].reviewDate` preserva leitura de backups anteriores; backups novos com esse campo exigem a versão atual.

A etapa 12 registra uma revisão e uma sessão de revisão concluída sem duração, atomicamente, no mesmo cofre. A data/hora da gravação é real; cada sessão tem identificador e token de XP próprios, ainda sem crédito no jogo. Corrigir a revisão conserva identidade, token e instante; excluir remove ambos os registros na mesma transação. Convicção anterior/atual é opcional e não modifica a convicção da ficha original. A data de próxima revisão é opcional, sem lembretes nesta etapa. Nenhuma alteração no formato de backup ou transmissão de conteúdos privados.

Na v1.19.91 a Biblioteca passou a ser a entrada da área desbloqueada, com Crenças e Evidências consultadas no mesmo espaço. Nova abre diretamente o editor; o retorno conserva apenas em memória a busca e os filtros, apagados ao bloquear. A mudança não altera o domínio nem o envelope criptografado.

## Segredo próprio do cofre

A partir de v1.19.93.1, o cofre aceita **PIN próprio de exatamente quatro dígitos** como padrão da criação, ou frase-senha exclusiva de no mínimo 16 caracteres não apenas dígitos, recomendando várias palavras aleatórias ou uma senha forte gerada separadamente e guardada com segurança. O mínimo não garante força. Um PIN de quatro dígitos tem 10.000 combinações e é adequado apenas à proteção contra acesso casual: a KDF aumenta o custo de cada tentativa, mas não torna o PIN seguro contra ataques offline em um backup copiado. A opção de senha longa continua disponível e recomendada para dados sensíveis. Não é obrigatório modificar o PIN/credencial de login do Orbitar, e uma alteração do PIN não recriptografará este envelope. Escolha um segredo distinto do usado no login geral; a interface não compara os dois. O usuário poderá decidir quando desbloquear; a interface explica que perder o segredo torna o conteúdo inacessível (não existe chave de recuperação nesta versão). Backups anteriores continuam protegidos por seu segredo antigo; alteração de senha não recriptografa arquivos previamente exportados.

Tokens de sessão de cifra não são a senha nem expõem um CryptoKey: o WeakMap interno associa token opaco à chave enquanto desbloqueado. O bloqueio invalida o token, remove as referências de domínio e impede novos commits pendentes. Buffers binários temporários são sobrescritos quando possível; JavaScript não garante apagar imediatamente cópias de strings/objetos nem da memória do navegador. O adaptador recebe exclusivamente envelopes, não senha ou conteúdo. A interface futura deve impedir outros caches e cópias por acidente. Isso protege dados em repouso contra leitura casual e manipulação do envelope; não promete proteção contra dispositivo comprometido, código malicioso na origem, sessão já desbloqueada, senha fraca ou perda do arquivo.

## Contrato do adaptador

`Store.create({read, commit}, {clock?})`:

- `read()` retorna um envelope validado ou `null` se realmente ausente; não converte erro de leitura em ausência. `commit(expectedEnvelope, nextEnvelope)` é síncrono e deve verificar o envelope esperado junto à versão total do estado, aplicar a mudança indivisivelmente, sem sobrescrever alteração de outra aba, e retornar `true` somente após gravação bem-sucedida. O próximo marco deverá ligar ao `save()` e preservar a garantia de `storageBaseline` existente; as transações isoladas não transformam localStorage em armazenamento concorrente atômico por si mesmas.
- `initialize(pass)` cria domínio vazio somente se inexistente; `unlock(pass)` abre e valida o domínio da cópia salva, não cria nada ao falhar; `snapshot()` devolve cópia apenas desbloqueada e vigente.
- `update(mutator)` recebe cópia de trabalho **síncrona**; domínio validado e criptografado antes da confirmação. Não guardar a cópia em objetos públicos, logs ou no DOM além do necessário. O mutator opera só na cópia, sem efeitos externos; a etapa de XP terá transação integrada ao ledger e não será implementada neste callback isoladamente. Falha não atualiza o snapshot confirmado.
- `rotate(oldPass, newPass)` autentica o segredo anterior, gera sal/chave novos, só troca após commit confirmado. `lock()` limpa referências e invalida operações da geração anterior. `pending()` permite aguardar a fila; o resultado individual da promessa de cada mutação informa sucesso/falha. A fila não é garantia de sucesso de todos os commits.
- `restore(envelope, pass, {confirmed:true})` autentica, valida versão e schema **antes** da substituição; com CAS correto, falha conserva a versão anterior. Após sucesso, permanece bloqueado, exigindo desbloqueio. O chamador apresentará a confirmação e coordenará a restauração do backup geral. A função não importa arquivos de outras ações.
- A ausência em um backup antigo deve ser tratada explicitamente na futura importação: confirmar que a troca do arquivo também substituirá a área privada, não interpretar corrupção como vazio. A escolha de excluir credenciais do Orbit não deve excluir este envelope. Nem uma senha incorreta nem uma versão futura devem entrar em produção.

## Limites e validações

Domínio interno: até 1 MiB de JSON UTF-8; 500 fichas, 2.000 itens por coleção da ficha e limites individuais de campos. Isso não reserva espaço no navegador nem garante que o backup geral de 20 MB caiba: a futura integração deverá tratar quota, tamanho completo e falhas de gravação. A cifra pode acrescentar overhead de autenticação e Base64. Convicção opcional é restrita a 0–100 (ou null), sem score clínico. IDs da ficha, entidades e tokens de crédito não podem colidir. A data de evidência é opcional e distinta do instante em que foi gravada; sessão revisória concluída exige uma única revisão associada. Uma ficha não admite mais de uma sessão ativa/pausada; a revisão da interface definirá se haverá bloqueio global entre fichas.

Os testes executam Web Crypto de verdade no Node, não um cifrador simulado. Verificam integridade, limite, autenticação, aleatoriedade de IV em duas operações, credenciais incorretas, bloqueio, cópias de leitura, transações, mudança de senha e restauração por envelope. Não substituem testes de browser, integração com o app e validação de uso real.

## Próximos gates

1. Expor a nova entrada sem desviar o roteamento ou as ações existentes; não expor campos reais até o armazenamento seguro.
2. Conectar login independente, CAS com o estado global, backup e troca atômica de arquivo; manter um botão Salvar de um clique para o backup geral.
3. Desbloquear conteúdo apenas em memória, proteger os pontos de projeção, revalidar integração com tags, janelas, histórico, notificações e IA. Nenhuma transmissão automática.
4. Validar em desktop real, inclusive fechamento, bloqueio, recarga, quota, login, offline e restauração. O marco 24 conclui os testes integrados de backup e PWA, e o marco 25 a revisão final. A edição real só pode ser liberada quando os gates essenciais estiverem satisfeitos.

A etapa 9 consulta o domínio desbloqueado sem novos índices persistentes. Filtros e consultas são descartados ao bloquear ou sair da área. A reutilização é uma mutação atômica no envelope existente e cria um registro independente, não copia vínculos e não altera a origem. A exclusão confirmada remove apenas o registro selecionado do envelope atual; backups anteriores e cópias voluntárias não são apagados.

A revisão visual 1 altera exclusivamente o roteamento interno: o cofre desbloqueado abre a lista de fichas; editor, Biblioteca e Percurso são vistas distintas. Navegações descartam rascunhos somente após confirmação, e Bloquear/sair invalida o acesso, remove a interface privada e reinicia a paginação. Nenhuma nova persistência, projeção externa ou crédito de XP foi acrescentado.

Na revisão visual 2, pesquisas e filtros de fichas permanecem apenas em memória autenticada e são apagados ao bloquear ou sair. O gerenciamento usa as operações criptográficas anteriores: arquivamento reversível e exclusão confirmada por UUID, sem apagar cópias em arquivos de backup anteriores. A orientação do cofre fica recolhida, mas o aviso breve de inexistência de recuperação da frase-senha permanece visível na criação.

Na revisão visual 3, as orientações usam diálogos com conteúdo educativo estático e independente dos valores da ficha. A abertura, a paginação e o fechamento não alteram os rascunhos nem os envelopes privados. A navegação, bloqueio, descarte e encerramento do diálogo de importação liberam a orientação antes de remover a vista; Escape fecha a orientação sem cancelar o formulário de importação subjacente.

Na revisão visual 4, a paginação de campos muda apenas a visibilidade em memória. A consulta da crença original não é encaminhada ao catálogo de ajuda, nem a Dados, Orbit ou logs. A leitura é eliminada da interface ao bloquear o cofre.

Na revisão visual 5, a seleção lateral, filtros, grupos e indicador de convicção permanecem no processo privado desbloqueado. Nenhum estado de sessão é inventado; o esquema do envelope permanece o mesmo. A troca de ficha continua protegida por confirmação de descarte e o bloqueio remove lista, editor e diálogos.

No marco 10, as versões da descrição e suas observações permanecem no envelope privado. O histórico contém somente dados autenticados, não envia texto para Orbit nem Dados e não dispara XP ou sessões. O campo opcional note é validado sem alterar envelopes anteriores que não o contenham. Backups novos com note exigem versão compatível. A troca de ficha e o bloqueio continuam sujeitos às guardas de rascunho.

### Vínculos operacionais
A relação com uma ação externa armazena somente identificadores dentro do cofre autenticado. Não grava referências inversas no JSON comum, não envia dados ao Orbit, não altera ações, semáforo, tempo ou XP e não copia títulos das crenças. Vínculos indisponíveis permanecem no cofre; a navegação revalida o alvo antes de bloquear o cofre.

### Correção de proteção v1.19.93.1
A troca de PIN ou senha longa é feita com o cofre desbloqueado e exige o segredo atual, confirmação do novo segredo e commit verificado. O cofre anterior permanece intacto diante de falha de autenticação ou gravação. A troca não modifica os backups anteriormente exportados: salve um novo backup; preserve o segredo antigo para abri-los. O envelope conserva o mesmo schema, AES-GCM, sal e KDF; a troca gera sal e chave novos. Não se armazena PIN em claro, nem se altera o PIN geral do Orbitar.

### Marco 14
As quatro ações restantes usam a mesma projeção somente leitura, independentemente da coleta analítica. Apenas IDs entram no cofre; não há referência inversa, cópia de títulos ou textos privados, ou transmissão ao Orbit. A ocorrência é resolvida pelo ID exato antes de sair do cofre; históricos de Agendar e Lançar exibem o registro localizado. Fichas arquivadas ou removidas não recebem navegação, e permanecem com referência privada indisponível. Não há registro adicional de tempo ou XP.

### Marco 15
Os vínculos com as ferramentas residem exclusivamente no cofre e contêm somente os identificadores do recurso externo. O bloqueio do cofre precede a abertura da ferramenta. O usuário confirma que o material criado no editor externo não pertence ao cofre; não se deve inserir conteúdo íntimo nesses editores se desejar mantê-lo privado. Não há exportação automática, metadados reversos nem XP gerado pelo vínculo. Backups anteriores são aceitos; backups com vínculos novos exigem v1.19.95 ou posterior.

### Marco 16
O índice operacional de Ressignificar existe em texto claro no estado e no backup: IDs aleatórios de fichas, status, dia de referência e horário de revisão programada, além da opção de lembretes e IV correspondente. Não contém títulos, crenças, convicções, etiquetas, evidências, duração ou vínculos. Mesmo essas informações podem revelar quantidade e rotina. O índice não é uma garantia criptográfica de integridade fora do cofre: é validado estruturalmente e comparado ao IV, e reconstruído na abertura autenticada do cofre; a importação geral descarta o índice recebido. Não use índices adulterados como evidência clínica ou histórico. Antes da primeira abertura de um cofre antigo, a representação poderá estar ausente. Links nunca contornam a autenticação. Nenhum status gera XP.

### Marco 17
Etiquetas próprias e filtros de pesquisa permanecem no domínio autenticado, não em `state.tags`, projeções públicas ou lembretes; o índice genérico pode incluir apenas a antecedência escolhida. A redefinição privada altera somente preferências dentro do envelope, desativando lembretes e opções de futuras consultas protegidas. Não elimina o conteúdo do cofre nem autoriza a IA. Backups anteriores são aceitos e novos campos opcionais exigem a versão atual para leitura.


### Marco 18
A projeção detalhada de Meu Dia é calculada a partir do cofre desbloqueado e jamais serializada em state.records, analytics, índice orbital, backup ou contexto de IA. A sessão de consulta pertence à página e é invalidada na saída, conflito, substituição do arquivo ou pagehide; a página volta a representar somente os dados comuns. Títulos são opcionais na tela autenticada, e a impressão os oculta juntamente com os nomes das etiquetas. Os horários e tipos de registro impressos ainda podem revelar rotina; é uma exportação voluntária de metadados, não uma exportação protegida pelo PIN. Não se garante apagamento de cópias já impressas ou capturadas. Nenhum XP é registrado por consultar o diário.

O marco 19 acrescenta Dados > Ressignificações com autenticação e projeção descartável em memória. Não persiste os filtros ou resultados, nem expõe o conteúdo textual das crenças. Títulos são opt-in; a impressão usa nomes genéricos e omite convicções, etiquetas e datas particulares dos fatos e próximas revisões. Datas operacionais e contagens ainda podem revelar uma rotina. A consulta não produz XP nem indicadores clínicos.

A correção v1.19.99.1 separa a autenticação geral da privada: o envelope recebido é estruturalmente validado, armazenado sem decifrar e sem importar projeções. O PIN particular não é solicitado na importação. AES-GCM verifica integridade e senha somente no primeiro desbloqueio privado. Não há garantia de integridade interna no instante da importação; preserve o backup original e uma cópia anterior. O método privado store.restore autenticado permanece disponível e inalterado, mas não é usado para abrir o arquivo geral.
