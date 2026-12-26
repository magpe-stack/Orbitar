/* Cadastro de crenças. Texto pessoal exclusivamente em memória e no campo criptografado. */
(function(root){
'use strict';
const Help=root.OrbitarRessignificarHelp,Model=root.OrbitarRessignificarModel;
function node(tag,text,parent,cls){const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.appendChild(n);return n;}
function mount(host,bridge,{formatDate=t=>new Date(t).toLocaleString('pt-BR'),onNotice=()=>{}}={}){
 const shell=node('section',null,host,'rs-intro rs-records');shell.setAttribute('aria-label','Fichas privadas de Ressignificar');
 let dirty=false,disposed=false,generation=0,selected=null,evidenceSelected=null,activeTab='belief',view='locked',notice='',busy=false;
 let libraryQuery='',libraryScope='',librarySort='newest',libraryPage=0,libraryTarget='';
 let mainView='list',cardsPage=0,cardsQuery='',cardsStatus='all',cardsSort='newest',currentGuide=null;
 let layoutRefresh=null,observer=null,layoutPending=false;
 // Medir a área útil real do aplicativo, não a resolução nominal da tela.
 function availableHeight(){
  const outer=host.getBoundingClientRect?.(),inner=shell.getBoundingClientRect?.();
  if(!outer||!inner||!host.clientHeight)return Infinity;
  const padding=Number.parseFloat(root.getComputedStyle?.(host)?.paddingBottom)||0;
  return Math.max(0,outer.top+host.clientHeight-padding-inner.top-(host.scrollTop||0));
 }
 function measure(el){return el.getBoundingClientRect?.().height||0;}
 function availableFor(el){return availableHeight()-Math.max(0,measure(shell)-measure(el));}
 function scheduleLayout(){
  if(disposed||layoutPending)return;layoutPending=true;
  const refresh=()=>{layoutPending=false;if(!disposed&&!busy)layoutRefresh?.();};
  if(typeof root.requestAnimationFrame==='function')root.requestAnimationFrame(refresh);else refresh();
 }
 // Só altera a visibilidade dos campos: nenhum rascunho é reconstruído.
 function paginateEditor(form,grid,guide){
  const fields=Array.from(grid.children),pager=node('div',null,form,'rs-editor-pager rs-library-pager');
  let page=0,size=fields.length;form.noValidate=true;
  pager.setAttribute('role','group');pager.setAttribute('aria-label','Páginas de campos desta etapa');
  const prev=actions(pager,guide,'Anterior','prevFields',()=>show(page-1)),count=node('span','',pager,'rs-note'),next=actions(pager,guide,'Próximo','nextFields',()=>show(page+1));
  count.setAttribute('role','status');
  function show(n){
   const total=Math.max(1,Math.ceil(fields.length/size));page=Math.max(0,Math.min(total-1,n));
   fields.forEach((box,i)=>box.hidden=i<page*size||i>=(page+1)*size);
   pager.hidden=total===1;prev.disabled=page===0;next.disabled=page===total-1;
   count.textContent='Campos '+(page*size+1)+'–'+Math.min(fields.length,(page+1)*size)+' de '+fields.length+' · '+(page+1)+' / '+total;
  }
  function reveal(input){
   const i=fields.findIndex(box=>box===input||box.contains?.(input)||input?.parent===box);
   if(i>=0)show(Math.floor(i/size));
  }
  function refresh(){
   if(!Number.isFinite(availableHeight())){show(page);return;}
   const focused=document.activeElement,anchor=fields.findIndex(box=>box.contains?.(focused));
   const first=anchor>=0?anchor:page*size;
   // Meça os próprios campos com todos visíveis, inclusive rótulos em duas linhas.
   fields.forEach(box=>box.hidden=false);pager.hidden=true;
   const width=grid.clientWidth||shell.clientWidth||host.clientWidth||980;
   const columns=width>=950&&!grid.className.includes('rs-origin-grid')?3:width>=520?2:1;
   if(grid.style)grid.style.gridTemplateColumns='repeat('+columns+', minmax(0,1fr))';
   if(measure(shell)<=availableHeight()-12){size=fields.length;show(0);return;}
   pager.hidden=false;
   const gap=Number.parseFloat(root.getComputedStyle?.(grid)?.rowGap)||8;
   const cell=Math.max(1,...fields.map(measure));
   const rows=Math.max(1,Math.floor((availableFor(grid)-18+gap)/(cell+gap)));
   size=Math.max(1,Math.min(fields.length,rows*columns));show(Math.floor(first/size));
  }
  function validate(){
   const invalid=Array.from(form.querySelectorAll('input,textarea,select')).find(input=>!input.disabled&&(input.validity?.valid===false||(input.required&&!String(input.value||'').trim())));
   if(invalid)reveal(invalid);
   return form.reportValidity();
  }
  // A primeira medição precisa incluir a barra de comandos, criada depois do paginador.
  layoutRefresh=refresh;return {refresh,validate,reveal};
 }
 function adaptiveList(list,getPage,setPage,maximum,render){
  let capacity=maximum;
  function refresh(){
   if(!Number.isFinite(availableHeight()))return;
   const anchor=getPage()*capacity;
   capacity=maximum;setPage(Math.floor(anchor/capacity));render();
   // Uma linha real pode ser mais alta quando a janela está estreita.
   const rows=Array.from(list.children),gap=Number.parseFloat(root.getComputedStyle?.(list)?.rowGap)||6;
   const row=Math.max(1,...rows.map(measure));
   const fit=Math.max(1,Math.min(maximum,Math.floor((availableFor(list)-18+gap)/(row+gap))));
   if(fit!==capacity){capacity=fit;setPage(Math.floor(anchor/capacity));render();}
  }
  layoutRefresh=refresh;return {size:()=>capacity,refresh};
 }
 function showOriginal(parent,guide,phrase){
  const trigger=node('button','Consultar crença limitante original',parent,'rs-origin-phrase');trigger.type='button';
  guide.attach(parent,'phrase','Consultar crença limitante original');
  const dialog=node('dialog',null,shell,'rs-context-guide rs-private-reference');dialog.hidden=true;dialog.setAttribute('aria-label','Crença limitante original');
  const head=node('div',null,dialog,'rs-help-head');node('strong','Crença limitante original',head);
  const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar crença original');
  const content=node('p','',dialog,'rs-reference-text'),bar=node('div',null,dialog,'rs-reference-pages');
  let chunks=[],page=0;
  const prev=node('button','Anterior',bar),counter=node('span','',bar,'rs-note'),next=node('button','Próximo',bar);prev.type=next.type='button';prev.addEventListener('click',()=>display(page-1));next.addEventListener('click',()=>display(page+1));
  function display(n){page=Math.min(chunks.length-1,Math.max(0,n));content.textContent=chunks[page]||'';counter.textContent=(page+1)+' / '+chunks.length;prev.disabled=page===0;next.disabled=page===chunks.length-1;}
  function dismiss(){if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.hidden=true;content.textContent='';chunks=[];trigger.focus({preventScroll:true});}
  close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  trigger.addEventListener('click',()=>{
   guide.close();const max=(root.innerHeight||800)<500?150:300,chars=Array.from(phrase||'Crença limitante não informada.');
   chunks=[];for(let i=0;i<chars.length;){
    let end=Math.min(chars.length,i+max);
    if(end<chars.length){let split=end;while(split>i+Math.floor(max/2)&&!/\s/u.test(chars[split-1]))split--;if(/\s/u.test(chars[split-1]))end=split;}
    chunks.push(chars.slice(i,end).join(''));i=end;
   }
   display(0);dialog.hidden=false;if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');close.focus();
  });
 }

 function resetLibrary(){libraryQuery='';libraryScope='';librarySort='newest';libraryPage=0;libraryTarget='';mainView='list';cardsPage=0;cardsQuery='';cardsStatus='all';cardsSort='newest';}
 const hasDirty=()=>dirty;
 function discard(){return !dirty||root.confirm('Descartar as alterações ainda não salvas de Ressignificar?');}
 function clear(){layoutRefresh=null;currentGuide?.destroy();currentGuide=null;shell.replaceChildren();}
 function report(text){notice=text;onNotice(text);}
 function lock({force=false}={}){
  if(!force&&!discard())return false;
  generation++;bridge.lock();resetLibrary();dirty=false;selected=null;evidenceSelected=null;activeTab='belief';busy=false;notice='Área privada bloqueada.';
  if(!disposed)drawLocked();return true;
 }
 function dispose(){generation++;disposed=true;observer?.disconnect();root.removeEventListener?.('resize',scheduleLayout);bridge.lock();resetLibrary();dirty=false;busy=false;selected=null;evidenceSelected=null;activeTab='belief';clear();}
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
  view='locked';clear();const panel=node('div',null,shell,'rs-panel'),heading=node('div',null,panel,'rs-preview-heading');
  node('h3','Cofre privado de crenças limitantes',heading);
  const area=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel,'rs-guide-host'),guide=currentGuide=Help.createGuide(panel,guideHost);guide.attach(heading,'passphrase','Proteção do cofre');
  let existing;
  try{existing=bridge.hasEnvelope();}catch{message(area,'Dados locais indisponíveis ou alterados em outra janela. Reabra o Orbitar ou restaure um backup válido.');const tools=node('div',null,area,'rs-footer');actions(tools,guide,'Percurso','preview',drawPreview);return;}
  if(bridge.isBusy()){message(area,'Uma operação anterior está sendo encerrada. Aguarde alguns instantes e reabra a página.');return;}
  const form=node('form',null,area,'rs-record-form');form.autocomplete='off';
  const grid=node('div',null,form,'rs-edit-grid');
  const pass=field(grid,guide,'Frase-senha (mín. 16 caracteres)','passphrase',{type:'password',max:256,required:true});pass.autocomplete=existing?'current-password':'new-password';
  const again=existing?null:field(grid,guide,'Repetir frase-senha','passphraseRepeat',{type:'password',max:256,required:true});if(again){again.autocomplete='new-password';node('p','Sem recuperação da frase-senha.',form,'rs-note');}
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
  const container=node('div',null,shell,'rs-step-body'),bar=node('div',null,container,'rs-footer'),body=node('div',null,container),guideHost=node('div',null,container,'rs-guide-host'),guide=currentGuide=Help.createGuide(container,guideHost);
  actions(bar,guide,'Voltar','back',drawLocked);
  root.OrbitarRessignificarUI.render(body,{sharedGuide:guide});
 }
 function drawCardList(body,guide,data){
  const header=node('div',null,body,'rs-list-heading');node('h3','Minhas crenças limitantes',header);
  actions(header,guide,'Nova','new',()=>openCard(),{primary:true});
  const filters=node('div',null,body,'rs-card-filters');
  const search=field(filters,guide,'Pesquisar','cardSearch',{value:cardsQuery,max:200,placeholder:'Título, crença ou contexto'});
  search.type='search';
  function selectField(label,key,id,options,value){
   const box=node('div',null,filters,'rs-edit-field'),head=node('div',null,box,'rs-field-head'),l=node('label',label,head);l.htmlFor=id;guide.attach(head,key,label);
   const select=node('select',null,box);select.id=id;select.autocomplete='off';
   for(const [v,caption] of options){const option=node('option',caption,select);option.value=v;}
   select.value=value;return select;
  }
  const status=selectField('Exibir','cardStatus','rs-card-status',[['all','Todas'],['active','Ativas'],['archived','Arquivadas']],cardsStatus);
  const sort=selectField('Ordenar','cardSort','rs-card-sort',[['newest','Atualizadas recentemente'],['oldest','Atualizadas há mais tempo'],['alphabetical','Ordem alfabética']],cardsSort);
  const clearGroup=node('div',null,filters,'rs-card-clear');actions(clearGroup,guide,'Limpar','clearCardFilters',()=>{cardsQuery='';cardsStatus='all';cardsSort='newest';cardsPage=0;search.value='';status.value='all';sort.value='newest';renderList();search.focus();});
  const list=node('div',null,body,'rs-card-list'),pager=node('div',null,body,'rs-library-pager');
  const previous=actions(pager,guide,'Anterior','prevList',()=>{cardsPage--;renderList();});
  const counter=node('span','',pager,'rs-note');counter.setAttribute('role','status');
  const next=actions(pager,guide,'Próximo','nextList',()=>{cardsPage++;renderList();});
  const msg=message(body,notice);
  function renderList(){
   guide.close();list.replaceChildren();
   const cards=Model.listCards(data,{query:cardsQuery,status:cardsStatus,sort:cardsSort});
   const pageSize=layout.size(),total=Math.max(1,Math.ceil(cards.length/pageSize));cardsPage=Math.min(total-1,Math.max(0,cardsPage));
   previous.disabled=cardsPage===0;next.disabled=cardsPage===total-1;
   counter.textContent=(cardsPage+1)+' / '+total+' · '+cards.length+' de '+data.cards.length+' ficha(s)';
   if(!cards.length)node('p',data.cards.length?'Nenhuma ficha corresponde aos filtros.':'Nenhuma crença registrada.',list,'rs-empty-list');
   for(const card of cards.slice(cardsPage*pageSize,(cardsPage+1)*pageSize)){
    const row=node('article',null,list,'rs-card-list-row'),title=node('button',card.title,row,'rs-card-open');
    title.type='button';title.id='rs-card-'+card.id;title.title=card.title;title.setAttribute('aria-label','Abrir ficha: '+card.title+(card.archivedAt!==null?' (arquivada)':''));
    title.addEventListener('click',()=>openCard(card.id));guide.attach(row,'record','Abrir ficha');
    if(card.archivedAt!==null)node('span','Arquivada',row,'rs-card-archived');
    const commands=node('div',null,row,'rs-card-list-actions');
    const archive=actions(commands,guide,card.archivedAt===null?'Arquivar':'Reativar',card.archivedAt===null?'archive':'restoreArchive',()=>{
     run(shell,msg,()=>bridge.update(d=>{const c=d.cards.find(x=>x.id===card.id);if(!c)throw Error('Ficha indisponível.');const now=Date.now();c.archivedAt=c.archivedAt===null?now:null;c.updatedAt=now;}),()=>{report(card.archivedAt===null?'Ficha arquivada.':'Ficha reativada.');drawRecords();});
    });
    archive.setAttribute('aria-label',(card.archivedAt===null?'Arquivar: ':'Reativar: ')+card.title);
    const remove=actions(commands,guide,'Excluir','delete',()=>{
     if(!root.confirm('Excluir permanentemente esta ficha privada, suas evidências e todo o histórico?'))return;
     run(shell,msg,()=>bridge.update(d=>{if(!d.cards.some(x=>x.id===card.id))throw Error('Ficha indisponível.');d.cards=d.cards.filter(x=>x.id!==card.id);}),()=>{report('Ficha excluída.');drawRecords();});
    });
    remove.setAttribute('aria-label','Excluir: '+card.title);
   }
  }
  search.addEventListener('input',()=>{cardsQuery=search.value;cardsPage=0;renderList();});
  status.addEventListener('change',()=>{cardsStatus=status.value;cardsPage=0;renderList();});
  sort.addEventListener('change',()=>{cardsSort=sort.value;cardsPage=0;renderList();});
  const layout=adaptiveList(list,()=>cardsPage,n=>cardsPage=n,4,renderList);renderList();layout.refresh();
 }
 function drawRecords(){
  view='records';clear();dirty=false;let data;try{data=bridge.snapshot();}catch{bridge.lock();resetLibrary();notice='Cofre bloqueado. Reabra para continuar.';drawLocked();return;}
  const panel=node('div',null,shell,'rs-panel rs-workspace'),nav=node('nav',null,panel,'rs-workspace-nav'),body=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel,'rs-guide-host'),guide=currentGuide=Help.createGuide(panel,guideHost);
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
  const form=node('form',null,body,'rs-record-form');form.autocomplete='off';
  if(activeTab==='origin'&&card){drawOrigin(form,guide,card);return;}
  if(activeTab==='evidence'&&card){drawEvidence(form,guide,card);return;}
  const grids=node('div',null,form,'rs-edit-grid');
  const title=field(grids,guide,'Título da crença','title',{value:card?.title||'',max:120,required:true});
  const conviction=field(grids,guide,'Convicção percebida (0–100, opcional)','conviction',{type:'number',value:card?.conviction??'',placeholder:'Não informado'});
  const phrase=field(grids,guide,'Crença limitante original','phrase',{type:'textarea',value:card?.phrase||'',max:1000,required:true});
  const context=field(grids,guide,'Em que situações essa crença aparece?','context',{type:'textarea',value:card?.context||''});
  const emotion=field(grids,guide,'Emoções (opcional)','emotion',{type:'textarea',value:card?.emotions||''});
  const effect=field(grids,guide,'Possíveis impactos na vida e nos objetivos','effect',{type:'textarea',value:card?.consequences||''});
  const layout=paginateEditor(form,grids,guide);
  if(card)node('p','Criada: '+formatDate(card.createdAt)+' · Atualizada: '+formatDate(card.updatedAt),form,'rs-note');
  const msg=message(form,notice);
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
   ev.preventDefault();if(!layout.validate())return;
   const values={title:title.value.trim(),phrase:phrase.value.trim(),context:context.value,emotions:emotion.value,consequences:effect.value,conviction:conviction.value===''?null:Number(conviction.value)};
   if(!values.title||!values.phrase){layout.reveal(!values.title?title:phrase);msg.textContent='Preencha o título e a crença limitante que deseja investigar.';return;}
   if(values.conviction!==null&&(!Number.isInteger(values.conviction)||values.conviction<0||values.conviction>100)){layout.reveal(conviction);msg.textContent='Informe um número inteiro de 0 a 100 ou deixe vazio.';return;}
   let id=selected;run(shell,msg,()=>bridge.update(d=>{const now=Date.now();let c=id?d.cards.find(x=>x.id===id):null;if(id&&!c)throw Error('Ficha indisponível.');if(!c){c=Model.createCard(now);id=c.id;d.cards.push(c);}Object.assign(c,values,{updatedAt:now});}),()=>{selected=id;dirty=false;report('Ficha salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a ficha.');
  });layout.refresh();
 }
 function drawOrigin(form,guide,card){
  const questionList=[
   ['who','Quem disse isso primeiro?'],
   ['age','Que idade eu tinha quando ouvi a frase pela primeira vez?'],
   ['situation','Em que situação ela apareceu?'],
   ['intent','O que aquela pessoa poderia estar tentando expressar?']
  ];
  const intro=node('div',null,form,'rs-origin-intro');
  const originalRow=node('div',null,intro,'rs-origin-reference');
  showOriginal(originalRow,guide,card.phrase);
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
  const layout=paginateEditor(form,grid,guide);
  const msg=message(form,notice);
  const bar=node('div',null,form,'rs-footer');
  actions(bar,guide,'Salvar','saveOrigin',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!layout.validate())return;
   const origin=Object.fromEntries(controls.map(({key,state,input})=>{
    const value=input.value.trim(),status=state.value==='unknown'?'unknown':state.value==='answered'&&value?'answered':'unanswered';
    return [key,{state:status,text:status==='answered'?value:''}];
   }));
   const id=card.id;
   run(shell,msg,()=>bridge.update(d=>{
    const saved=d.cards.find(c=>c.id===id);if(!saved)throw Error('Ficha indisponível.');
    for(const [key,answer] of Object.entries(origin)){saved.origin[key].state=answer.state;saved.origin[key].text=answer.text;}saved.updatedAt=Date.now();
   }),()=>{dirty=false;report('Origem salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a origem.');
  });layout.refresh();
 }
 function drawLibrary(body,guide,data){
  const heading=node('div',null,body,'rs-library-heading');node('h4','Biblioteca de evidências',heading);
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
  const msg=message(body,notice);
  function renderList(){
   guide.close();list.replaceChildren();
   const results=Model.listEvidence(data,{query:libraryQuery,cardId:libraryScope,sort:librarySort}),pageSize=layout.size(),total=Math.max(1,Math.ceil(results.length/pageSize));
   libraryPage=Math.min(total-1,Math.max(0,libraryPage));
   summary.textContent=results.length+' evidência(s) encontrada(s)';counter.textContent=(libraryPage+1)+' / '+total;
   previous.disabled=libraryPage===0;next.disabled=libraryPage===total-1;
   if(!results.length){node('p',data.cards.some(c=>c.evidences.length)?'Nenhuma evidência corresponde à pesquisa.':'Nenhuma evidência registrada.',list,'rs-note');return;}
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
  const layout=adaptiveList(list,()=>libraryPage,n=>libraryPage=n,3,renderList);renderList();layout.refresh();
 }
 function drawEvidence(form,guide,card){
  const intro=node('div',null,form,'rs-origin-intro');
  const originalRow=node('div',null,intro,'rs-origin-reference');
  showOriginal(originalRow,guide,card.phrase);
  const choice=node('div',null,form,'rs-record-selection'),head=node('div',null,choice,'rs-field-head'),label=node('label','Evidência',head);label.htmlFor='rs-evidence-select';guide.attach(head,'evidenceSelect');
  const select=node('select',null,choice);select.id='rs-evidence-select';select.autocomplete='off';
  const blank=node('option','Nova evidência',select);blank.value='';
  for(const e of card.evidences){const description=e.fact.length>75?e.fact.slice(0,75)+'…':e.fact;const option=node('option',description||'Evidência registrada',select);option.value=e.id;}
  const item=card.evidences.find(e=>e.id===evidenceSelected)||null;evidenceSelected=item?.id??null;select.value=evidenceSelected||'';
  select.addEventListener('change',()=>{if(!discard()){select.value=evidenceSelected||'';return;}evidenceSelected=select.value||null;notice='';drawRecords();});
  const grid=node('div',null,form,'rs-edit-grid rs-evidence-grid');
  const fact=field(grid,guide,'O que aconteceu?','fact',{type:'textarea',value:item?.fact||'',required:true});
  const date=field(grid,guide,'Data do acontecimento (opcional)','factDate',{type:'date',value:item?.factDate||''});
  const localToday=()=>{const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');};
  date.max=localToday();
  const place=field(grid,guide,'Onde ocorreu?','place',{value:item?.place||''});
  const behavior=field(grid,guide,'O que você fez?','behavior',{type:'textarea',value:item?.behavior||''});
  const conditions=field(grid,guide,'Quais condições contribuíram?','conditions',{type:'textarea',value:item?.conditions||''});
  const layout=paginateEditor(form,grid,guide);
  if(item)node('p','Registrada em '+formatDate(item.recordedAt)+'.',form,'rs-note');
  const msg=message(form,notice);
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
   ev.preventDefault();if(!layout.validate())return;
   const values={fact:fact.value.trim(),factDate:date.value||null,place:place.value,behavior:behavior.value,conditions:conditions.value};
   if(!values.fact){layout.reveal(fact);msg.textContent='Descreva um acontecimento real.';return;}
   if(values.factDate!==null){try{Model.dateOnly(values.factDate);if(values.factDate>localToday())throw Error();}catch{layout.reveal(date);msg.textContent='Informe uma data válida, que não esteja no futuro, ou deixe vazia.';return;}}
   let id=evidenceSelected;const cardId=card.id;
   run(shell,msg,()=>bridge.update(d=>{
    const saved=d.cards.find(c=>c.id===cardId);if(!saved)throw Error('Ficha indisponível.');
    const now=Date.now();let entry=id?saved.evidences.find(e=>e.id===id):null;
    if(id&&!entry)throw Error('Evidência indisponível.');
    if(!entry){entry=Model.createEvidence(now);id=entry.id;saved.evidences.push(entry);}
    Object.assign(entry,values);saved.updatedAt=now;
   }),()=>{evidenceSelected=id;dirty=false;report('Evidência salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a evidência.');
  });layout.refresh();
 }
 if(!Help||!Model){message(shell,'Recursos privados indisponíveis. Verifique as atualizações.');}else if(bridge.isUnlocked())drawRecords();else drawLocked();
 if(typeof root.ResizeObserver==='function'){observer=new root.ResizeObserver(scheduleLayout);observer.observe(host);}
 root.addEventListener?.('resize',scheduleLayout);
 return Object.freeze({isDirty:hasDirty,isBusy:()=>busy||bridge.isBusy(),discard,lock,dispose,element:shell});
}
root.OrbitarRessignificarRecordsUI=Object.freeze({mount});
})(globalThis);
