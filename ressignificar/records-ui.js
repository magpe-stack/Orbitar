/* Cadastro de crenças. Texto pessoal exclusivamente em memória e no campo criptografado. */
(function(root){
'use strict';
const Help=root.OrbitarRessignificarHelp,Model=root.OrbitarRessignificarModel;
function node(tag,text,parent,cls){const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.appendChild(n);return n;}
function mount(host,bridge,{formatDate=t=>new Date(t).toLocaleString('pt-BR'),onNotice=()=>{}}={}){
 const shell=node('section',null,host,'rs-intro rs-records');shell.setAttribute('aria-label','Fichas privadas de Ressignificar');
 let dirty=false,disposed=false,generation=0,selected=null,evidenceSelected=null,activeTab='belief',view='locked',notice='',busy=false;
 const hasDirty=()=>dirty;
 function discard(){return !dirty||root.confirm('Descartar as alterações ainda não salvas de Ressignificar?');}
 function clear(){shell.replaceChildren();}
 function report(text){notice=text;onNotice(text);}
 function lock({force=false}={}){
  if(!force&&!discard())return false;
  generation++;bridge.lock();dirty=false;selected=null;evidenceSelected=null;activeTab='belief';busy=false;notice='Área privada bloqueada.';
  if(!disposed)drawLocked();return true;
 }
 function dispose(){generation++;disposed=true;bridge.lock();dirty=false;busy=false;selected=null;evidenceSelected=null;activeTab='belief';clear();}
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
  catch(e){if(disposed||generation!==attempt)return;busy=false;restore();if(view==='records'&&!bridge.isUnlocked()){dirty=false;selected=null;notice='O cofre foi bloqueado. Reabra a área privada.';drawLocked();}else msg.textContent=failure+' '+(e?.message||'');}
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
   run(form,msg,async()=>{try{await (existing?bridge.unlock(secret):bridge.initialize(secret));}finally{secret='';}},()=>{notice=existing?'Cofre desbloqueado.':'Cofre criado e salvo.';selected=null;evidenceSelected=null;activeTab='belief';drawRecords();},'Preparando cofre…','Não foi possível abrir ou criar o cofre.');
  });void submit;
 }
 function drawPreview(){
  if(busy||!discard())return;dirty=false;view='preview';clear();
  const controls=node('div',null,shell,'rs-step-body'),bar=node('div',null,controls,'rs-footer'),guideHost=node('div',null,controls),guide=Help.createGuide(controls,guideHost);
  actions(bar,guide,'Voltar','back',()=>bridge.isUnlocked()?drawRecords():drawLocked());
  if(bridge.isUnlocked())actions(bar,guide,'Bloquear','lock',()=>lock());
  root.OrbitarRessignificarUI.render(shell);
 }
 function drawRecords(){
  view='records';clear();dirty=false;let data;try{data=bridge.snapshot();}catch{bridge.lock();notice='Cofre bloqueado. Reabra para continuar.';drawLocked();return;}
  const panel=node('div',null,shell,'rs-panel'),top=node('div',null,panel,'rs-record-top');node('h3','Crenças limitantes',top);
  const body=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel),guide=Help.createGuide(panel,guideHost);
  const toolbar=node('div',null,top,'rs-footer');
  actions(toolbar,guide,'Nova','new',()=>{if(discard()){selected=null;evidenceSelected=null;activeTab='belief';notice='';drawRecords();}});
  actions(toolbar,guide,'Percurso','preview',drawPreview);actions(toolbar,guide,'Bloquear','lock',()=>lock());
  const choice=node('div',null,body,'rs-record-selection'),selectHead=node('div',null,choice,'rs-field-head'),label=node('label','Selecionar ficha',selectHead);label.htmlFor='rs-card-select';guide.attach(selectHead,'record');
  const select=node('select',null,choice);select.id='rs-card-select';select.setAttribute('aria-label','Selecionar ficha');select.autocomplete='off';
  const blank=node('option','Nova crença limitante',select);blank.value='';
  for(const card of data.cards){const option=node('option',card.title+(card.archivedAt!==null?' (arquivada)':''),select);option.value=card.id;}
  const card=data.cards.find(c=>c.id===selected)||null;selected=card?.id??null;if(!selected)activeTab='belief';select.value=selected||'';
  select.addEventListener('change',()=>{if(!discard()){select.value=selected||'';return;}selected=select.value||null;evidenceSelected=null;notice='';drawRecords();});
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
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard())drawRecords();});
  if(card){
   actions(bar,guide,card.archivedAt===null?'Arquivar':'Reativar',card.archivedAt===null?'archive':'restoreArchive',()=>{
    if(!discard())return;const id=card.id;run(shell,msg,()=>bridge.update(d=>{const c=d.cards.find(x=>x.id===id);if(!c)throw Error('Ficha indisponível.');const now=Date.now();c.archivedAt=c.archivedAt===null?now:null;c.updatedAt=now;}),()=>{report('Organização da ficha salva.');drawRecords();});
   });
   actions(bar,guide,'Excluir','delete',()=>{if(!root.confirm('Excluir permanentemente esta ficha privada e seu histórico? Alterações não salvas também serão descartadas se a exclusão for confirmada.'))return;const id=card.id;run(shell,msg,()=>bridge.update(d=>{if(!d.cards.some(c=>c.id===id))throw Error('Ficha indisponível.');d.cards=d.cards.filter(c=>c.id!==id);}),()=>{selected=null;evidenceSelected=null;activeTab='belief';report('Ficha excluída.');drawRecords();});});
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
