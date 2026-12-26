/* Cadastro de crenças. Texto pessoal exclusivamente em memória e no campo criptografado. */
(function(root){
'use strict';
const Help=root.OrbitarRessignificarHelp,Model=root.OrbitarRessignificarModel;
function node(tag,text,parent,cls){const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.appendChild(n);return n;}
function mount(host,bridge,{formatDate=t=>new Date(t).toLocaleString('pt-BR'),onNotice=()=>{}}={}){
 const shell=node('section',null,host,'rs-intro rs-records');shell.setAttribute('aria-label','Fichas privadas de Ressignificar');
 let dirty=false,disposed=false,generation=0,selected=null,evidenceSelected=null,activeTab='belief',view='locked',notice='',busy=false;
 let libraryQuery='',libraryScope='',librarySort='newest',libraryPage=0,libraryTarget='';
 let mainView='list',cardsPage=0;
 function resetLibrary(){libraryQuery='';libraryScope='';librarySort='newest';libraryPage=0;libraryTarget='';mainView='list';cardsPage=0;}
 const hasDirty=()=>dirty;
 function discard(){return !dirty||root.confirm('Descartar as alterações ainda não salvas de Ressignificar?');}
 function clear(){shell.replaceChildren();}
 function report(text){notice=text;onNotice(text);}
 function lock({force=false}={}){
  if(!force&&!discard())return false;
  generation++;bridge.lock();resetLibrary();dirty=false;selected=null;evidenceSelected=null;activeTab='belief';busy=false;notice='Área privada bloqueada.';
  if(!disposed)drawLocked();return true;
 }
 function dispose(){generation++;disposed=true;bridge.lock();resetLibrary();dirty=false;busy=false;selected=null;evidenceSelected=null;activeTab='belief';clear();}
 function actions(parent,guide,label,key,fn,{primary=false,disabled=false}={}){
  const pair=node('span',null,parent,'rs-control-pair'),b=node('button',label,pair,primary?'primary':'');b.type='button';b.disabled=disabled;b.addEventListener('click',fn);guide.attach(pair,key,label);return b;
 }
 function field(parent,guide,label,key,{type='text',value='',max=4000,required=false,placeholder=''}={}){
  const box=node('div',null,parent,'rs-edit-field'),head=node('div',null,box,'rs-field-head'),l=node('label',label,head);
  const id='rs-input-'+key; l.htmlFor=id;guide.attach(head,key,label);
  const input=node(type==='textarea'?'textarea':'input',null,box);input.id=id;input.name=key;input.autocomplete='off';input.spellcheck=false;
  if(type!=='textarea')input.type=type;
  if(type==='number'){input.min='0';input.max='100';input.step='1';}else input.maxLength=max;
  input.required=required;input.value=value??'';if(type==='date'&&typeof root.regionalNativeInput==='function')root.regionalNativeInput(input);if(placeholder)input.placeholder=placeholder;
  return input;
 }
 function message(parent,text=''){const m=node('p',text,parent,'rs-record-status');m.setAttribute('role','status');return m;}
 function begin(parent){
  const settings=[];for(const control of parent.querySelectorAll('button,input,textarea,select')){settings.push([control,control.disabled]);control.disabled=true;}parent.setAttribute('aria-busy','true');
  return ()=>{parent.setAttribute('aria-busy','false');for(const [c,was] of settings)c.disabled=was;};
 }
 async function run(parent,msg,task,done,working='Aguarde…',failure='Não foi possível confirmar a operação.'){
  if(busy||disposed)return;const attempt=generation;busy=true;msg.textContent=working;const restore=begin(parent);
  try{await task();if(disposed||generation!==attempt)return;busy=false;restore();done();}
  catch(e){if(disposed||generation!==attempt)return;busy=false;restore();if(view==='records'&&!bridge.isUnlocked()){dirty=false;selected=null;evidenceSelected=null;resetLibrary();notice='O cofre foi bloqueado. Reabra a área privada.';drawLocked();}else msg.textContent=failure+' '+(e?.message||'');}
 }
 function drawLocked(){
  view='locked';clear();const panel=node('div',null,shell,'rs-panel'),note=node('div',null,panel,'rs-notice');
  node('strong','Cofre privado de crenças limitantes',note);node('p','Crie ou desbloqueie o cofre com uma frase-senha exclusiva de pelo menos 16 caracteres, não apenas números. Guarde-a em segurança: sem ela não é possível recuperar o conteúdo.',note);
  const area=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel),guide=Help.createGuide(panel,guideHost);
  let existing;
  try{existing=bridge.hasEnvelope();}catch{message(area,'Dados locais indisponíveis ou alterados em outra janela. Reabra o Orbitar ou restaure um backup válido.');const tools=node('div',null,area,'rs-footer');actions(tools,guide,'Percurso','preview',drawPreview);return;}
  if(bridge.isBusy()){message(area,'Uma operação anterior está sendo encerrada. Aguarde alguns instantes e reabra a página.');return;}
  const form=node('form',null,area,'rs-record-form');form.autocomplete='off';
  const grid=node('div',null,form,'rs-edit-grid');
  const pass=field(grid,guide,'Frase-senha','passphrase',{type:'password',max:256,required:true});pass.autocomplete=existing?'current-password':'new-password';
  const again=existing?null:field(grid,guide,'Repetir frase-senha','passphraseRepeat',{type:'password',max:256,required:true});if(again)again.autocomplete='new-password';
  const msg=message(form,notice),bar=node('div',null,form,'rs-footer');
  const submit=actions(bar,guide,existing?'Desbloquear':'Criar cofre',existing?'unlock':'createVault',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Percurso','preview',drawPreview);
  form.addEventListener('submit',ev=>{ev.preventDefault();if(!form.reportValidity())return;if(again&&pass.value!==again.value){msg.textContent='As frases-senha não coincidem.';return;}
   let secret=pass.value;pass.value='';if(again)again.value='';
   run(form,msg,async()=>{try{await (existing?bridge.unlock(secret):bridge.initialize(secret));}finally{secret='';}},()=>{notice=existing?'Cofre desbloqueado.':'Cofre criado e salvo.';selected=null;evidenceSelected=null;activeTab='belief';mainView='list';drawRecords();},'Preparando cofre…','Não foi possível abrir ou criar o cofre.');
  });void submit;
 }
 function navigate(next){
  if(busy||disposed||next===mainView||!discard())return;
  mainView=next;notice='';selected=null;evidenceSelected=null;activeTab='belief';drawRecords();
 }
 function openCard(id=null,tab='belief',evidenceId=null){
  if(busy||disposed||!discard())return;
  selected=id;evidenceSelected=evidenceId;activeTab=tab;mainView='editor';notice='';drawRecords();
 }
 function drawPreview(){
  if(busy||!discard())return;
  if(bridge.isUnlocked()){navigate('preview');return;}
  dirty=false;view='preview';clear();
  const container=node('div',null,shell,'rs-step-body'),bar=node('div',null,container,'rs-footer'),body=node('div',null,container),guideHost=node('div',null,container),guide=Help.createGuide(container,guideHost);
  actions(bar,guide,'Voltar','back',drawLocked);
  root.OrbitarRessignificarUI.render(body,{sharedGuide:guide});
 }
 function drawCardList(body,guide,data){
  const header=node('div',null,body,'rs-list-heading');node('h3','Minhas crenças limitantes',header);
  actions(header,guide,'Nova','new',()=>openCard(),{primary:true});
  const list=node('div',null,body,'rs-card-list');
  // Four entries at a time, including archived beliefs. Full search arrives separately.
  const cards=[...data.cards].sort((a,b)=>b.updatedAt-a.updatedAt||a.id.localeCompare(b.id));
  const pageSize=4,total=Math.max(1,Math.ceil(cards.length/pageSize));cardsPage=Math.min(total-1,Math.max(0,cardsPage));
  if(!cards.length)node('p','Nenhuma crença registrada.',list,'rs-empty-list');
  for(const card of cards.slice(cardsPage*pageSize,(cardsPage+1)*pageSize)){
   const row=node('article',null,list,'rs-card-list-row'),title=node('button',card.title,row,'rs-card-open');
   title.type='button';title.id='rs-card-'+card.id;title.title=card.title;title.setAttribute('aria-label','Abrir ficha: '+card.title+(card.archivedAt!==null?' (arquivada)':''));
   title.addEventListener('click',()=>openCard(card.id));
   if(card.archivedAt!==null)node('span','Arquivada',row,'rs-card-archived');
   guide.attach(row,'record','Abrir ficha');
  }
  const pager=node('div',null,body,'rs-library-pager');
  actions(pager,guide,'Anterior','prevList',()=>{cardsPage--;drawRecords();},{disabled:cardsPage===0});
  node('span',(cardsPage+1)+' / '+total+' · '+cards.length+' ficha(s)',pager,'rs-note');
  actions(pager,guide,'Próximo','nextList',()=>{cardsPage++;drawRecords();},{disabled:cardsPage===total-1});
  if(notice)message(body,notice);
 }
 function drawRecords(){
  view='records';clear();dirty=false;let data;try{data=bridge.snapshot();}catch{bridge.lock();resetLibrary();notice='Cofre bloqueado. Reabra para continuar.';drawLocked();return;}
  const panel=node('div',null,shell,'rs-panel rs-workspace'),nav=node('nav',null,panel,'rs-workspace-nav'),body=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel),guide=Help.createGuide(panel,guideHost);
  nav.setAttribute('aria-label','Navegação de Ressignificar');
  const navButtons=node('div',null,nav,'rs-tabs rs-workspace-tabs');
  for(const [name,key,target] of [['Fichas','fichas','list'],['Biblioteca','library','library'],['Percurso','preview','preview']]){
   const b=actions(navButtons,guide,name,key,()=>navigate(target));
   const active=mainView===target||target==='list'&&mainView==='editor';
   b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');
  }
  const lockGroup=node('div',null,nav,'rs-workspace-lock');actions(lockGroup,guide,'Bloquear','lock',()=>lock());
  if(mainView==='library'){drawLibrary(body,guide,data);return;}
  if(mainView==='preview'){root.OrbitarRessignificarUI.render(body,{sharedGuide:guide});return;}
  if(mainView==='list'){drawCardList(body,guide,data);return;}
  const card=data.cards.find(c=>c.id===selected)||null;selected=card?.id??null;if(!selected)activeTab='belief';
  const heading=node('div',null,body,'rs-editor-heading');
  actions(heading,guide,'Voltar','back',()=>navigate('list'));
  const titleNode=node('h3',card?.title||'Nova crença limitante',heading);titleNode.title=card?.title||'Nova crença limitante';
  if(card?.archivedAt!=null)node('span','Arquivada',heading,'rs-card-archived');
  guide.attach(heading,'crença','Crença limitante');
  const tabs=node('div',null,body,'rs-tabs rs-private-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Etapas disponíveis da ficha');
  function chooseTab(next){if(next===activeTab||!discard())return;activeTab=next;notice='';drawRecords();}
  const beliefTab=actions(tabs,guide,'Crença','crença',()=>chooseTab('belief'));
  const originTab=actions(tabs,guide,'Origem','originTab',()=>chooseTab('origin'),{disabled:!card});
  const evidenceTab=actions(tabs,guide,'Evidências','evidenceTab',()=>chooseTab('evidence'),{disabled:!card});
  for(const [button,key] of [[beliefTab,'belief'],[originTab,'origin'],[evidenceTab,'evidence']]){button.classList.toggle('active',activeTab===key);button.setAttribute('aria-pressed',String(activeTab===key));}
  if(!card)node('p','Salve a crença antes de registrar sua origem ou evidências.',body,'rs-note');
  const form=node('form',null,body,'rs-record-form');form.autocomplete='off';
  if(activeTab==='origin'&&card){drawOrigin(form,guide,card);return;}
  if(activeTab==='evidence'&&card){drawEvidence(form,guide,card);return;}
  node('p','Registre uma crença limitante que pode ter se desenvolvido ao longo da vida: uma ideia sobre você ou suas possibilidades que talvez esteja dificultando escolhas, ações ou objetivos. Não é um espaço para frases soltas, citações ou tarefas.',form,'rs-belief-purpose');
  const grids=node('div',null,form,'rs-edit-grid');
  const title=field(grids,guide,'Título da crença','title',{value:card?.title||'',max:120,required:true});
  const conviction=field(grids,guide,'Convicção percebida (0–100, opcional)','conviction',{type:'number',value:card?.conviction??'',placeholder:'Não informado'});
  const phrase=field(grids,guide,'Crença limitante original','phrase',{type:'textarea',value:card?.phrase||'',max:1000,required:true,placeholder:'Ex.: Eu nunca termino o que começo.'});
  const context=field(grids,guide,'Em que situações essa crença aparece?','context',{type:'textarea',value:card?.context||''});
  const emotion=field(grids,guide,'Emoções (opcional)','emotion',{type:'textarea',value:card?.emotions||''});
  const effect=field(grids,guide,'Possíveis impactos na vida e nos objetivos','effect',{type:'textarea',value:card?.consequences||'',placeholder:'Ex.: Evito começar projetos por medo de não terminá-los.'});
  if(card)node('p','Criada: '+formatDate(card.createdAt)+' · Atualizada: '+formatDate(card.updatedAt),form,'rs-note');
  const msg=message(form,notice||'Os campos ficam apenas nesta área; Salvar confirma a ficha criptografada.');
  const bar=node('div',null,form,'rs-footer');
  actions(bar,guide,'Salvar','save',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(!card){navigate('list');return;}if(discard()){notice='';drawRecords();}});
  if(card){
   actions(bar,guide,card.archivedAt===null?'Arquivar':'Reativar',card.archivedAt===null?'archive':'restoreArchive',()=>{
    if(!discard())return;const id=card.id;run(shell,msg,()=>bridge.update(d=>{const c=d.cards.find(x=>x.id===id);if(!c)throw Error('Ficha indisponível.');const now=Date.now();c.archivedAt=c.archivedAt===null?now:null;c.updatedAt=now;}),()=>{report('Organização da ficha salva.');drawRecords();});
   });
   actions(bar,guide,'Excluir','delete',()=>{if(!root.confirm('Excluir permanentemente esta ficha privada e seu histórico? Alterações não salvas também serão descartadas se a exclusão for confirmada.'))return;const id=card.id;run(shell,msg,()=>bridge.update(d=>{if(!d.cards.some(c=>c.id===id))throw Error('Ficha indisponível.');d.cards=d.cards.filter(c=>c.id!==id);}),()=>{selected=null;evidenceSelected=null;activeTab='belief';mainView='list';report('Ficha excluída.');drawRecords();});});
  }
  for(const input of [title,conviction,phrase,context,emotion,effect])input.addEventListener('input',()=>{dirty=true;msg.textContent='Alterações ainda não salvas.';});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!form.reportValidity())return;
   const values={title:title.value.trim(),phrase:phrase.value.trim(),context:context.value,emotions:emotion.value,consequences:effect.value,conviction:conviction.value===''?null:Number(conviction.value)};
   if(!values.title||!values.phrase){msg.textContent='Preencha o título e a crença limitante que deseja investigar.';return;}
   if(values.conviction!==null&&(!Number.isInteger(values.conviction)||values.conviction<0||values.conviction>100)){msg.textContent='Informe um número inteiro de 0 a 100 ou deixe vazio.';return;}
   let id=selected;run(shell,msg,()=>bridge.update(d=>{const now=Date.now();let c=id?d.cards.find(x=>x.id===id):null;if(id&&!c)throw Error('Ficha indisponível.');if(!c){c=Model.createCard(now);id=c.id;d.cards.push(c);}Object.assign(c,values,{updatedAt:now});}),()=>{selected=id;dirty=false;report('Ficha salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a ficha.');
  });
 }
 function drawOrigin(form,guide,card){
  const questionList=[
   ['who','Quem disse isso primeiro?'],
   ['age','Que idade eu tinha quando ouvi a frase pela primeira vez?'],
   ['situation','Em que situação ela apareceu?'],
   ['intent','O que aquela pessoa poderia estar tentando expressar?']
  ];
  const intro=node('div',null,form,'rs-origin-intro');
  node('p','Investigue o contexto da frase sem buscar culpados ou forçar lembranças. Você pode deixar qualquer pergunta sem resposta ou marcar “Não sei”.',intro);
  const originalRow=node('div',null,intro,'rs-origin-reference');
  const original=node('details',null,originalRow,'rs-origin-phrase');node('summary','Consultar crença limitante original',original);node('p',card.phrase||'Crença não informada.',original);
  guide.attach(originalRow,'phrase','Consultar crença limitante original');
  const grid=node('div',null,form,'rs-edit-grid rs-origin-grid'),controls=[];
  // An explicit unknown is different from an unanswered question. A discarded
  // answer survives toggling only in this transient view, never in the envelope.
  for(const [key,label] of questionList){
   const prior=card.origin[key],box=node('div',null,grid,'rs-origin-question');
   const head=node('div',null,box,'rs-field-head'),labelNode=node('label',label,head);labelNode.htmlFor='rs-input-'+key;guide.attach(head,key,label);
   const stateRow=node('div',null,box,'rs-origin-state'),state=node('select',null,stateRow);state.id='rs-origin-state-'+key;state.autocomplete='off';
   state.setAttribute('aria-label','Estado da resposta: '+label);
   for(const [value,caption] of [['unanswered','Sem resposta'],['unknown','Não sei'],['answered','Responder']]){const option=node('option',caption,state);option.value=value;}
   state.value=prior.state;guide.attach(stateRow,'originState','Estado da resposta: '+label);
   const input=node('textarea',null,box);input.id='rs-input-'+key;input.name=key;input.autocomplete='off';input.spellcheck=false;input.maxLength=4000;input.value=prior.text;input.disabled=prior.state==='unknown';
   input.placeholder='Escreva somente o que lembra, se desejar.';
   let remembered=prior.text,mode=prior.state;
   function mark(){dirty=true;msg.textContent='Alterações ainda não salvas.';}
   state.addEventListener('change',()=>{
    if(mode==='answered')remembered=input.value;
    mode=state.value;
    input.disabled=mode==='unknown';
    input.value=mode==='answered'?remembered:'';
    if(mode==='answered')input.focus();
    mark();
   });
   input.addEventListener('input',()=>{
    if(input.disabled)return;
    remembered=input.value;mode=input.value.trim()?'answered':'unanswered';state.value=mode;mark();
   });
   controls.push({key,state,input});
  }
  const msg=message(form,notice||'As respostas em branco não são consideradas respondidas.');
  const bar=node('div',null,form,'rs-footer');
  actions(bar,guide,'Salvar','saveOrigin',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!form.reportValidity())return;
   const origin=Object.fromEntries(controls.map(({key,state,input})=>{
    const value=input.value.trim(),status=state.value==='unknown'?'unknown':state.value==='answered'&&value?'answered':'unanswered';
    return [key,{state:status,text:status==='answered'?value:''}];
   }));
   const id=card.id;
   run(shell,msg,()=>bridge.update(d=>{
    const saved=d.cards.find(c=>c.id===id);if(!saved)throw Error('Ficha indisponível.');
    for(const [key,answer] of Object.entries(origin)){saved.origin[key].state=answer.state;saved.origin[key].text=answer.text;}saved.updatedAt=Date.now();
   }),()=>{dirty=false;report('Origem salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a origem.');
  });
 }
 function drawLibrary(body,guide,data){
  const heading=node('div',null,body,'rs-library-heading');node('h4','Biblioteca de evidências',heading);
  node('p','Consulte acontecimentos reais registrados em suas crenças limitantes. Reutilize apenas os fatos que também sejam pertinentes a outra crença.',body,'rs-note');
  const filter=node('div',null,body,'rs-library-filters');
  const search=field(filter,guide,'Pesquisar','librarySearch',{value:libraryQuery,max:200,placeholder:'Fato, contexto ou crença…'});
  function selectField(label,key,id,options,value){
   const box=node('div',null,filter,'rs-edit-field'),head=node('div',null,box,'rs-field-head'),l=node('label',label,head);l.htmlFor=id;guide.attach(head,key,label);
   const select=node('select',null,box);select.id=id;select.autocomplete='off';
   for(const [v,caption] of options){const option=node('option',caption,select);option.value=v;}
   select.value=options.some(([v])=>v===value)?value:options[0][0];return select;
  }
  const scope=selectField('Ficha','libraryScope','rs-library-scope',[['','Todas as crenças'],...data.cards.map(c=>[c.id,c.title+(c.archivedAt!==null?' (arquivada)':'')])],libraryScope);libraryScope=scope.value;
  const order=selectField('Ordenar','librarySort','rs-library-sort',[['newest','Registros mais recentes'],['oldest','Registros mais antigos']],librarySort);librarySort=order.value;
  const target=selectField('Copiar para','libraryTarget','rs-library-target',[['','Selecione outra ficha ativa'],...data.cards.filter(c=>c.archivedAt===null).map(c=>[c.id,c.title])],libraryTarget);libraryTarget=target.value;
  const summary=message(body,''),list=node('div',null,body,'rs-library-list'),pager=node('div',null,body,'rs-library-pager');
  const previous=actions(pager,guide,'Anterior','prevList',()=>{libraryPage--;renderList();});
  const counter=node('span','',pager,'rs-note');
  const next=actions(pager,guide,'Próximo','nextList',()=>{libraryPage++;renderList();});
  const msg=message(body,notice||'As cópias são registros independentes. Nenhuma ação ou XP é gerado.');
  function renderList(){
   guide.close();list.replaceChildren();
   const results=Model.listEvidence(data,{query:libraryQuery,cardId:libraryScope,sort:librarySort}),pageSize=3,total=Math.max(1,Math.ceil(results.length/pageSize));
   libraryPage=Math.min(total-1,Math.max(0,libraryPage));
   summary.textContent=results.length+' evidência(s) encontrada(s)';counter.textContent=(libraryPage+1)+' / '+total;
   previous.disabled=libraryPage===0;next.disabled=libraryPage===total-1;
   if(!results.length){node('p',data.cards.some(c=>c.evidences.length)?'Nenhuma evidência corresponde à pesquisa.':'Nenhuma evidência registrada. Abra uma crença salva e use a aba Evidências.',list,'rs-note');return;}
   for(const row of results.slice(pageSize*libraryPage,pageSize*(libraryPage+1))){
    const e=row.evidence,entry=node('article',null,list,'rs-library-entry'),copy=node('div',null,entry,'rs-library-description');
    node('strong',row.title+(row.archived?' · arquivada':''),copy,'rs-library-title');
    node('p',e.fact||'Acontecimento sem descrição',copy,'rs-library-fact');node('p','Registro: '+formatDate(e.recordedAt),copy,'rs-note');
    const buttons=node('div',null,entry,'rs-library-actions');
    actions(buttons,guide,'Abrir','libraryOpen',()=>openCard(row.cardId,'evidence',e.id));
    actions(buttons,guide,'Reutilizar','libraryCopy',()=>{
     const destination=data.cards.find(c=>c.id===libraryTarget&&c.archivedAt===null&&c.id!==row.cardId);
     if(!destination){msg.textContent='Selecione outra ficha ativa no campo Copiar para.';return;}
     if(!root.confirm('Este acontecimento também contraria a crença de destino, ao menos em parte? Uma cópia independente será criada.'))return;
     run(shell,msg,()=>bridge.update(d=>{Model.copyEvidence(d,row.cardId,e.id,destination.id);}),()=>{report('Evidência copiada para a ficha de destino.');drawRecords();});
    },{disabled:!libraryTarget||libraryTarget===row.cardId});
    actions(buttons,guide,'Excluir','deleteEvidence',()=>{
     if(!root.confirm('Excluir permanentemente esta evidência da ficha de origem? Cópias independentes em outras fichas não serão excluídas.'))return;
     run(shell,msg,()=>bridge.update(d=>{Model.removeEvidence(d,row.cardId,e.id);}),()=>{if(evidenceSelected===e.id)evidenceSelected=null;report('Evidência excluída.');drawRecords();});
    });
   }
  }
  search.addEventListener('input',()=>{libraryQuery=search.value;libraryPage=0;renderList();});
  scope.addEventListener('change',()=>{libraryScope=scope.value;libraryPage=0;renderList();});
  order.addEventListener('change',()=>{librarySort=order.value;libraryPage=0;renderList();});
  target.addEventListener('change',()=>{libraryTarget=target.value;renderList();});
  renderList();
 }
 function drawEvidence(form,guide,card){
  const intro=node('div',null,form,'rs-origin-intro');
  node('p','Testemunha de defesa: reúna um acontecimento real que contrarie, ao menos em parte, a crença limitante. Prefira uma situação recente, se houver, sem inventar ou exagerar lembranças.',intro);
  const originalRow=node('div',null,intro,'rs-origin-reference');
  const original=node('details',null,originalRow,'rs-origin-phrase');node('summary','Consultar crença limitante original',original);node('p',card.phrase||'Crença limitante não informada.',original);
  guide.attach(originalRow,'phrase','Consultar crença limitante original');
  const choice=node('div',null,form,'rs-record-selection'),head=node('div',null,choice,'rs-field-head'),label=node('label','Evidência',head);label.htmlFor='rs-evidence-select';guide.attach(head,'evidenceSelect');
  const select=node('select',null,choice);select.id='rs-evidence-select';select.autocomplete='off';
  const blank=node('option','Nova evidência',select);blank.value='';
  for(const e of card.evidences){const description=e.fact.length>75?e.fact.slice(0,75)+'…':e.fact;const option=node('option',description||'Evidência registrada',select);option.value=e.id;}
  const item=card.evidences.find(e=>e.id===evidenceSelected)||null;evidenceSelected=item?.id??null;select.value=evidenceSelected||'';
  select.addEventListener('change',()=>{if(!discard()){select.value=evidenceSelected||'';return;}evidenceSelected=select.value||null;notice='';drawRecords();});
  const grid=node('div',null,form,'rs-edit-grid rs-evidence-grid');
  const fact=field(grid,guide,'O que aconteceu?','fact',{type:'textarea',value:item?.fact||'',required:true,placeholder:'Ex.: Terminei um relatório que achei que não conseguiria concluir.'});
  const date=field(grid,guide,'Data do acontecimento (opcional)','factDate',{type:'date',value:item?.factDate||''});
  const localToday=()=>{const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');};
  date.max=localToday();
  const place=field(grid,guide,'Onde ocorreu?','place',{value:item?.place||''});
  const behavior=field(grid,guide,'O que você fez?','behavior',{type:'textarea',value:item?.behavior||''});
  const conditions=field(grid,guide,'Quais condições contribuíram?','conditions',{type:'textarea',value:item?.conditions||''});
  if(item)node('p','Registrada em '+formatDate(item.recordedAt)+'.',form,'rs-note');
  const msg=message(form,notice||'A data do acontecimento é opcional; a data do registro será gravada automaticamente.');
  const bar=node('div',null,form,'rs-footer');
  actions(bar,guide,'Salvar','saveEvidence',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  actions(bar,guide,'Adicionar','addEvidence',()=>{if(discard()){evidenceSelected=null;notice='';drawRecords();}});
  if(item)actions(bar,guide,'Excluir','deleteEvidence',()=>{
   if(!root.confirm('Excluir permanentemente esta evidência e descartar alterações não salvas? Cópias em outras fichas permanecem.'))return;
   run(shell,msg,()=>bridge.update(d=>{Model.removeEvidence(d,card.id,item.id);}),()=>{evidenceSelected=null;dirty=false;report('Evidência excluída.');drawRecords();});
  });
  for(const input of [fact,date,place,behavior,conditions])input.addEventListener('input',()=>{dirty=true;msg.textContent='Alterações ainda não salvas.';});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!form.reportValidity())return;
   const values={fact:fact.value.trim(),factDate:date.value||null,place:place.value,behavior:behavior.value,conditions:conditions.value};
   if(!values.fact){msg.textContent='Descreva um acontecimento real.';return;}
   if(values.factDate!==null){try{Model.dateOnly(values.factDate);if(values.factDate>localToday())throw Error();}catch{msg.textContent='Informe uma data válida, que não esteja no futuro, ou deixe vazia.';return;}}
   let id=evidenceSelected;const cardId=card.id;
   run(shell,msg,()=>bridge.update(d=>{
    const saved=d.cards.find(c=>c.id===cardId);if(!saved)throw Error('Ficha indisponível.');
    const now=Date.now();let entry=id?saved.evidences.find(e=>e.id===id):null;
    if(id&&!entry)throw Error('Evidência indisponível.');
    if(!entry){entry=Model.createEvidence(now);id=entry.id;saved.evidences.push(entry);}
    Object.assign(entry,values);saved.updatedAt=now;
   }),()=>{evidenceSelected=id;dirty=false;report('Evidência salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a evidência.');
  });
 }
 if(!Help||!Model){message(shell,'Recursos privados indisponíveis. Verifique as atualizações.');}else if(bridge.isUnlocked())drawRecords();else drawLocked();
 return Object.freeze({isDirty:hasDirty,isBusy:()=>busy||bridge.isBusy(),discard,lock,dispose,element:shell});
}
root.OrbitarRessignificarRecordsUI=Object.freeze({mount});
})(globalThis);
