/* Cadastro de crenças. Texto pessoal exclusivamente em memória e no campo criptografado. */
(function(root){
'use strict';
const Help=root.OrbitarRessignificarHelp,Model=root.OrbitarRessignificarModel;
function node(tag,text,parent,cls){const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.appendChild(n);return n;}
// Senhas anteriores permanecem compatíveis: o campo começa compacto e
// amplia somente ao digitar uma frase-senha (não altera o segredo digitado).
function secretWidth(input,pin){input.classList.toggle('rs-pin-input',pin);input.classList.toggle('rs-long-secret',!pin);}
function fitSecretInput(input){const refresh=()=>secretWidth(input,/^[0-9]{0,4}$/.test(input.value));input.addEventListener('input',refresh);refresh();return refresh;}
const theoryActions=new Set(['crença','originTab','evidenceTab','reinterpretação','experiências','evolução','libraryCopy','toolIntegration','toolCreate','toolLink','reflectionSession','sessionComplete','privateTags','privateSettings','orbitConsult']);
const plainFields=new Set(['passphrase','passphraseRepeat','currentPassphrase','cardSearch','librarySearch','title']);
function mount(host,bridge,{formatDate=t=>new Date(t).toLocaleString('pt-BR'),formatDay=t=>new Date(t).toLocaleDateString('pt-BR'),onNotice=()=>{},listActions=()=>[],openAction=null,listTools=()=>[],openTool=null,orbitConnection=null,askOrbit=null,initialCardId=null}={}){
 const shell=node('section',null,host,'rs-intro rs-records');shell.setAttribute('aria-label','Fichas privadas de Ressignificar');
 let dirty=false,disposed=false,generation=0,selected=null,evidenceSelected=null,experienceSelected=null,reviewSelected=null,activeTab='belief',view='locked',notice='',busy=false;
 let pendingTarget=initialCardId,sessionTicker=null,closeOrbitConsult=null;
 function stopSessionTicker(){if(sessionTicker!==null){root.clearInterval?.(sessionTicker);sessionTicker=null;}}
 let libraryQuery='',libraryScope='',librarySort='newest',libraryPage=0,libraryTarget='',libraryTag='';
 let mainView='library',libraryMode='cards',cardsPage=0,cardsQuery='',cardsStatus='all',cardsSort='newest',cardsTag='',currentGuide=null;
 let layoutRefresh=[],observer=null,layoutPending=false,editorPane=null,editorAnchor=0;
 // Medir a área útil real do aplicativo, não a resolução nominal da tela.
 function availableHeight(){
  const outer=host.getBoundingClientRect?.(),inner=shell.getBoundingClientRect?.();
  if(!outer||!inner||!host.clientHeight)return Infinity;
  const padding=Number.parseFloat(root.getComputedStyle?.(host)?.paddingBottom)||0;
  return Math.max(0,outer.top+host.clientHeight-padding-inner.top-(host.scrollTop||0));
 }
 function measure(el){return el.getBoundingClientRect?.().height||0;}
 function availableFor(el,pane=shell){
  const a=pane.getBoundingClientRect?.(),b=shell.getBoundingClientRect?.();
  return availableHeight()-Math.max(0,(a?.top||0)-(b?.top||0))-Math.max(0,measure(pane)-measure(el));
 }
 function scheduleLayout(){
  if(disposed||layoutPending)return;layoutPending=true;
  const refresh=()=>{layoutPending=false;if(!disposed&&!busy)layoutRefresh.forEach(fn=>fn());};
  if(typeof root.requestAnimationFrame==='function')root.requestAnimationFrame(refresh);else refresh();
 }
 // Os grupos seguem o percurso do protótipo; apenas subdividem em alturas extremas.
 // Os elementos editáveis permanecem montados entre páginas.
 function sectionBar(form){
  const row=node('div',null,form,'rs-section-bar');
  return {title:node('h4','',row),counter:node('span','',row,'rs-note')};
 }
 // Ações de paginação já têm rótulo autossuficiente: sem setas, dica ou ajuda adicional.
 function pagerButton(parent,caption,fn){
  const b=node('button',caption,parent,'rs-page-button');b.type='button';
  b.setAttribute('aria-label',caption);b.addEventListener('click',fn);return b;
 }
 function paginateEditor(form,grid,guide,section,groups,footer){
  const fields=Array.from(grid.children),pager=node('div',null,footer,'rs-editor-pager rs-library-pager');
  let offset=0,pages=groups.map(([title,count],group)=>{const first=offset;offset+=count;return {title,group,first,last:offset};}),page=0;
  page=Math.max(0,pages.findIndex(p=>editorAnchor>=p.first&&editorAnchor<p.last));
  form.noValidate=true;
  pager.setAttribute('role','group');pager.setAttribute('aria-label','Páginas de campos desta etapa');
  const prev=pagerButton(pager,'Anterior',()=>show(page-1)),count=node('span','',pager,'rs-note'),next=pagerButton(pager,'Próximo',()=>show(page+1));
  count.setAttribute('role','status');
  function display(p){
   fields.forEach((box,i)=>box.hidden=i<p.first||i>=p.last);
   section.title.textContent=p.title;
   section.counter.textContent=groups.length>1?'Grupo '+(p.group+1)+' de '+groups.length:'';
  }
  function show(n){
   page=Math.max(0,Math.min(pages.length-1,n));
   display(pages[page]);editorAnchor=pages[page].first;pager.hidden=pages.length===1;prev.disabled=page===0;next.disabled=page===pages.length-1;
   count.textContent=(page+1)+' / '+pages.length;
  }
  function reveal(input){
   const i=fields.findIndex(box=>box===input||box.contains?.(input)||input?.parent===box||input?.parent?.parent===box);
   if(i>=0)show(pages.findIndex(p=>i>=p.first&&i<p.last));
  }
  function refresh(){
   const focused=document.activeElement,anchor=fields.findIndex(box=>box.contains?.(focused));
   const first=anchor>=0?anchor:pages[page]?.first||0;
   // Cada grupo é uma unidade semântica. Testamos seu tamanho real, sem
   // substituir nós de formulário, e só dividimos o grupo se necessário.
   const width=grid.clientWidth||editorPane?.clientWidth||shell.clientWidth||host.clientWidth||980;
   if(grid.style)grid.style.gridTemplateColumns=width>=480?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)';
   let start=0;const nextPages=[];
   for(const [group,[title,length]] of groups.entries()){
    const finish=start+length;
    while(start<finish){
     let last=finish;
     if(Number.isFinite(availableHeight())){
      pager.hidden=false;
      while(last>start+1){
       display({title,group,first:start,last});
       if(measure(grid)<=availableFor(grid,editorPane||shell)-24)break;
       last--;
      }
     }
     nextPages.push({title,group,first:start,last});start=last;
    }
   }
   pages=nextPages;show(Math.max(0,pages.findIndex(p=>first>=p.first&&first<p.last)));
  }
  function validate(){
   const invalid=Array.from(form.querySelectorAll('input,textarea,select')).find(input=>!input.disabled&&(input.validity?.valid===false||(input.required&&!String(input.value||'').trim())));
   if(invalid)reveal(invalid);
   return form.reportValidity();
  }
  layoutRefresh.push(refresh);return {refresh,validate,reveal};
 }
 function adaptiveList(list,getPage,setPage,maximum,render,pane=shell){
  let capacity=maximum;
  function refresh(){
   if(!Number.isFinite(availableHeight())||list.getClientRects?.().length===0)return;
   const anchor=getPage()*capacity;
   capacity=maximum;setPage(Math.floor(anchor/capacity));render();
   const rows=Array.from(list.children),gap=Number.parseFloat(root.getComputedStyle?.(list)?.rowGap)||6;
   const row=Math.max(1,...rows.map(measure));
   const fit=Math.max(1,Math.min(maximum,Math.floor((availableFor(list,pane)-12+gap)/(row+gap))));
   if(fit!==capacity){capacity=fit;setPage(Math.floor(anchor/capacity));render();}
  }
  layoutRefresh.push(refresh);return {size:()=>capacity,refresh};
 }
 function readingChunks(value,max){
  const chars=Array.from(value||''),chunks=[];
  for(let i=0;i<chars.length;){
   let end=Math.min(chars.length,i+max);
   if(end<chars.length){let split=end;while(split>i+Math.floor(max/2)&&!/\s/u.test(chars[split-1]))split--;if(/\s/u.test(chars[split-1]))end=split;}
   chunks.push(chars.slice(i,end).join(''));i=end;
  }
  return chunks.length?chunks:[''];
 }
 function readingSize(){return (root.innerHeight||800)<500?150:300;}
 function showOriginal(parent,guide,phrase,caption='Consultar crença limitante original'){
  const trigger=node('button',caption,parent,'rs-origin-phrase');trigger.type='button';trigger.setAttribute('aria-label','Consultar crença limitante original');
  guide.attach(parent,'phrase','Consultar crença limitante original');
  const dialog=node('dialog',null,shell,'rs-context-guide rs-private-reference');dialog.hidden=true;dialog.setAttribute('aria-label','Crença limitante original');
  const head=node('div',null,dialog,'rs-help-head');node('strong','Crença limitante original',head);
  const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar crença original');
  const content=node('p','',dialog,'rs-reference-text'),bar=node('div',null,dialog,'rs-reference-pages');bar.setAttribute('role','group');bar.setAttribute('aria-label','Paginação da leitura');
  let chunks=[],page=0;
  const prev=pagerButton(bar,'Anterior',()=>display(page-1)),counter=node('span','',bar,'rs-note'),next=pagerButton(bar,'Próximo',()=>display(page+1));counter.setAttribute('role','status');
  function display(n){page=Math.min(chunks.length-1,Math.max(0,n));content.textContent=chunks[page]||'';counter.textContent=(page+1)+' / '+chunks.length;prev.disabled=page===0;next.disabled=page===chunks.length-1;prev.hidden=next.hidden=chunks.length<=1;}
  function dismiss(){if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.hidden=true;content.textContent='';chunks=[];trigger.focus({preventScroll:true});}
  close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  trigger.addEventListener('click',()=>{
   guide.close();chunks=readingChunks(phrase||'Crença limitante não informada.',readingSize());
   display(0);dialog.hidden=false;if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');close.focus();
  });
 }

 function resetLibrary(){editorAnchor=0;libraryQuery='';libraryScope='';librarySort='newest';libraryPage=0;libraryTarget='';mainView='library';libraryMode='cards';cardsPage=0;cardsQuery='';cardsStatus='all';cardsSort='newest';cardsTag='';libraryTag='';}
 const hasDirty=()=>dirty;
 function discard(){return !dirty||root.confirm('Descartar as alterações ainda não salvas de Ressignificar?');}
 function clear(){closeOrbitConsult?.();closeOrbitConsult=null;stopSessionTicker();layoutRefresh=[];editorPane=null;currentGuide?.destroy();currentGuide=null;shell.replaceChildren();}
 function report(text){notice=text;onNotice(text);}
 function lock({force=false}={}){
  if(!force&&!discard())return false;
  generation++;pendingTarget=null;bridge.lock();resetLibrary();dirty=false;selected=null;evidenceSelected=null;experienceSelected=null;reviewSelected=null;activeTab='belief';busy=false;notice='Área privada bloqueada.';
  if(!disposed)drawLocked();return true;
 }
 function dispose(){generation++;pendingTarget=null;disposed=true;observer?.disconnect();root.removeEventListener?.('resize',scheduleLayout);bridge.lock();resetLibrary();dirty=false;busy=false;selected=null;evidenceSelected=null;experienceSelected=null;reviewSelected=null;activeTab='belief';clear();}
 function actions(parent,guide,label,key,fn,{primary=false,disabled=false}={}){
  const pair=node('span',null,parent,'rs-control-pair'),b=node('button',label,pair,primary?'primary':'');b.type='button';b.disabled=disabled;b.addEventListener('click',fn);if(theoryActions.has(key))guide.attach(pair,key,label);return b;
 }
 function field(parent,guide,label,key,{type='text',value='',max=4000,required=false,placeholder='',wide=false,labelRef=null}={}){
  const box=node('div',null,parent,'rs-edit-field');if(wide)box.classList.add('rs-wide');const head=node('div',null,box,'rs-field-head'),l=node('label',label,head);
  const id='rs-input-'+key; l.htmlFor=id;labelRef?.(l);if(!plainFields.has(key))guide.attach(head,key,labelRef?undefined:label);
  const input=node(type==='textarea'?'textarea':'input',null,box);input.id=id;input.name=key;input.autocomplete='off';input.spellcheck=false;
  if(type!=='textarea')input.type=type;
  if(type==='number'){input.min='0';input.max='100';input.step='1';}else input.maxLength=max;
  input.required=required;input.value=value??'';if(['date','datetime-local'].includes(type)&&typeof root.regionalNativeInput==='function')root.regionalNativeInput(input);if(placeholder)input.placeholder=placeholder;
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
  catch(e){if(disposed||generation!==attempt)return;busy=false;restore();if(view==='records'&&!bridge.isUnlocked()){dirty=false;selected=null;evidenceSelected=null;experienceSelected=null;reviewSelected=null;resetLibrary();notice='O cofre foi bloqueado. Reabra a área privada.';drawLocked();}else msg.textContent=failure+' '+(e?.message||'');}
 }
 // PIN é o modo simples padrão. Frase-senha continua disponível para compatibilidade
 // e para quem precisa de maior resistência à tentativa offline sobre os backups.
 function newCredentials(form,grid,guide){
  grid.classList.add('rs-credential-grid');let passLabel,againLabel;
  const pass=field(grid,guide,'PIN (4 dígitos)','passphrase',{type:'password',max:4,required:true,labelRef:l=>passLabel=l});
  const again=field(grid,guide,'Repetir PIN','passphraseRepeat',{type:'password',max:4,required:true,labelRef:l=>againLabel=l});
  pass.autocomplete=again.autocomplete='new-password';
  const options=node('div',null,form,'rs-credential-options');
  const label=node('label',null,options,'rs-credential-mode'),mode=node('input',null,label);mode.type='checkbox';mode.id='rs-use-passphrase';mode.checked=false;
  node('span','Usar senha longa',label);
  const risk=node('p','',form,'rs-note rs-credential-note');
  function refresh(){
   const long=!!mode.checked;
   passLabel.textContent=long?'Frase-senha (mín. 16 caracteres)':'PIN (4 dígitos)';
   againLabel.textContent=long?'Repetir frase-senha':'Repetir PIN';
   for(const input of [pass,again]){
    input.value='';input.maxLength=long?256:4;input.minLength=long?16:4;input.pattern=long?'.{16,}':'[0-9]{4}';input.inputMode=long?'text':'numeric';input.placeholder=long?'':'••••';secretWidth(input,!long);
   }
   risk.textContent=long?'Sem recuperação da senha. Guarde-a em segurança.':'PIN: 10.000 combinações. Para backups sensíveis, prefira senha longa. Sem recuperação.';
  }
  mode.addEventListener('change',refresh);refresh();
  return {pass,again,clear(){pass.value=again.value='';},validate(msg){
   if(!mode.checked&&(!/^[0-9]{4}$/.test(pass.value)||!/^[0-9]{4}$/.test(again.value))){msg.textContent='Digite um PIN de exatamente 4 dígitos.';return false;}
   if(mode.checked&&(Array.from(pass.value.trim()).length<16||/^\s*\d+\s*$/.test(pass.value))){msg.textContent='Use uma frase-senha de pelo menos 16 caracteres, não apenas dígitos.';return false;}
   if(pass.value!==again.value){msg.textContent='Os segredos não coincidem.';return false;}return true;
  }};
 }
 function changeCredential(guide){
  if(busy||disposed)return;
  if(dirty){onNotice('Salve ou cancele as alterações antes de trocar a senha.');return;}
  guide.close();
  const dialog=node('dialog',null,shell,'rs-context-guide rs-credential-dialog orbitar-password-window');dialog.setAttribute('aria-label','Senha de Ressignificar');
  const head=node('div',null,dialog,'rs-help-head');node('strong','Senha de Ressignificar',head);
  const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar alteração de senha');
  const area=node('div',null,dialog,'rs-credential-body'),form=node('form',null,area,'rs-record-form'),grid=node('div',null,form,'rs-edit-grid');form.autocomplete='off';
  const old=field(grid,guide,'PIN ou senha atual','currentPassphrase',{type:'password',max:256,required:true,wide:true});old.autocomplete='current-password';const resetOld=fitSecretInput(old);
  const fresh=newCredentials(form,grid,guide);
  const msg=message(form,'Backups antigos mantêm a senha anterior.'),bar=node('div',null,form,'rs-footer');
  function dismiss(){if(busy)return;old.value='';fresh.clear();guide.close();if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');drawRecords();}
  actions(bar,guide,'Salvar','changePassphrase',()=>form.requestSubmit(),{primary:true});actions(bar,guide,'Cancelar','cancel',dismiss);
  close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  form.addEventListener('submit',ev=>{ev.preventDefault();if(!form.reportValidity()||!fresh.validate(msg))return;
   let previous=old.value,next=fresh.pass.value;old.value='';resetOld();fresh.clear();
   run(dialog,msg,async()=>{try{await bridge.rotate(previous,next);}finally{previous=next='';}},()=>{guide.close();if(dialog.open&&dialog.close)dialog.close();report('Proteção alterada. Salve um novo backup.');drawRecords();},'Alterando a proteção…','Não foi possível trocar a proteção.');
  });
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');old.focus();
 }
 function drawLocked(){
  view='locked';clear();const panel=node('div',null,shell,'rs-panel orbitar-password-panel'),heading=node('div',null,panel,'rs-preview-heading');
  node('h3','Cofre privado de crenças limitantes',heading);
  const area=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel,'rs-guide-host'),guide=currentGuide=Help.createGuide(panel,guideHost);
  let existing;
  guide.attach(heading,'orbitalPrivacy','Privacidade da visão orbital');
  node('p','Status e datas operacionais são visíveis fora do cofre; os textos permanecem protegidos.',area,'rs-note');
  try{existing=bridge.hasEnvelope();}catch{message(area,'Dados locais indisponíveis ou alterados em outra janela. Reabra o Orbitar ou restaure um backup válido.');const tools=node('div',null,area,'rs-footer');actions(tools,guide,'Percurso','preview',drawPreview);return;}
  if(bridge.isBusy()){message(area,'Uma operação anterior está sendo encerrada. Aguarde alguns instantes e reabra a página.');return;}
  const form=node('form',null,area,'rs-record-form');form.autocomplete='off';
  const grid=node('div',null,form,'rs-edit-grid rs-credential-grid');
  const fresh=existing?null:newCredentials(form,grid,guide);
  const pass=existing?field(grid,guide,'PIN ou senha de Ressignificar','passphrase',{type:'password',max:256,required:true,wide:true}):fresh.pass;
  let resetPass=()=>{};if(existing){pass.autocomplete='current-password';resetPass=fitSecretInput(pass);}
  const msg=message(form,notice),bar=node('div',null,form,'rs-footer');
  const submit=actions(bar,guide,existing?'Desbloquear':'Criar cofre',existing?'unlock':'createVault',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Percurso','preview',drawPreview);
  form.addEventListener('submit',ev=>{ev.preventDefault();if(!form.reportValidity()||(fresh&&!fresh.validate(msg)))return;
   let secret=pass.value;pass.value='';resetPass();fresh?.clear();
   run(form,msg,async()=>{try{await (existing?bridge.unlock(secret):bridge.initialize(secret));}finally{secret='';}},()=>{notice=existing?'Cofre desbloqueado.':'Cofre criado e salvo.';selected=null;evidenceSelected=null;experienceSelected=null;reviewSelected=null;activeTab='belief';mainView='library';libraryMode='cards';const target=pendingTarget;pendingTarget=null;if(!target||!openOrbital(target))drawRecords();},'Preparando cofre…','Não foi possível abrir ou criar o cofre.');
  });void submit;
 }
 function navigate(next){
  if(busy||disposed||next===mainView||!discard())return;
  mainView=next;editorAnchor=0;notice='';selected=null;evidenceSelected=null;experienceSelected=null;reviewSelected=null;activeTab='belief';drawRecords();
 }
 function openCard(id=null,tab='belief',evidenceId=null){
  if(busy||disposed||!discard())return;
  selected=id;evidenceSelected=evidenceId;experienceSelected=null;reviewSelected=null;activeTab=tab;editorAnchor=0;mainView='editor';notice='';drawRecords();
 }
 function openOrbital(id){
  if(busy||disposed)return false;
  if(!bridge.isUnlocked()){pendingTarget=id;return true;}
  let card;try{card=bridge.snapshot().cards.find(c=>c.id===id);}catch{return false;}
  if(!card){report('Ficha privada indisponível. Consulte a Biblioteca.');return false;}
  if(!discard())return false;dirty=false;
  const active=Model.activeReflection(card),latest=[...card.reviews].reverse().sort((a,b)=>b.recordedAt-a.recordedAt)[0];
  openCard(id,!active&&card.archivedAt===null&&latest?.nextAt!=null?'review':'belief');
  if(active&&card.archivedAt===null&&currentGuide)sessionDialog(card,currentGuide);
  return true;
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
  const searchRow=node('div',null,body,'rs-library-search-row');
  const search=field(searchRow,guide,'Pesquisar','cardSearch',{value:cardsQuery,max:200,placeholder:'Buscar crença'});
  search.type='search';
  const tools=node('div',null,searchRow,'rs-list-tools');
  const filterDialog=node('dialog',null,shell,'rs-context-guide rs-filters-dialog');filterDialog.hidden=true;filterDialog.setAttribute('aria-label','Filtros de fichas');
  const filterHead=node('div',null,filterDialog,'rs-help-head');node('strong','Filtros',filterHead);
  const close=node('button','×',filterHead,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar filtros');
  const filters=node('div',null,filterDialog,'rs-filter-fields');
  function selectField(label,key,id,options,value){
   const box=node('div',null,filters,'rs-edit-field'),head=node('div',null,box,'rs-field-head'),l=node('label',label,head);l.htmlFor=id;if(key==='libraryTarget')guide.attach(head,key,label);
   const select=node('select',null,box);select.id=id;select.autocomplete='off';
   for(const [v,caption] of options){const option=node('option',caption,select);option.value=v;}
   select.value=value;return select;
  }
  const status=selectField('Exibir','cardStatus','rs-card-status',[['all','Todas'],['active','Ativas'],['archived','Arquivadas']],cardsStatus);
  const sort=selectField('Ordenar','cardSort','rs-card-sort',[['newest','Mais recentes'],['oldest','Mais antigas'],['alphabetical','Ordem alfabética']],cardsSort);
  const tag=selectField('Etiqueta','privateTagFilter','rs-card-tag',tagOptions(data),validTagFilter(data,cardsTag));cardsTag=tag.value;
  const clearGroup=node('div',null,filters,'rs-card-clear');actions(clearGroup,guide,'Limpar','clearCardFilters',()=>{cardsQuery='';cardsStatus='all';cardsSort='newest';cardsTag='';cardsPage=0;search.value='';status.value='all';sort.value='newest';tag.value='';renderList();});
  const filterButton=actions(tools,guide,'Filtros','filter',()=>{guide.close();filterDialog.hidden=false;if(filterDialog.showModal)filterDialog.showModal();else filterDialog.setAttribute('open','');close.focus();});
  function closeFilters(){guide.close();if(filterDialog.open&&filterDialog.close)filterDialog.close();else filterDialog.removeAttribute?.('open');filterDialog.hidden=true;filterButton.focus({preventScroll:true});}
  close.addEventListener('click',closeFilters);filterDialog.addEventListener('cancel',e=>{e.preventDefault();closeFilters();});
  const list=node('div',null,body,'rs-card-list'),pager=node('div',null,body,'rs-library-pager');pager.setAttribute('role','group');pager.setAttribute('aria-label','Paginação de crenças');
  const previous=pagerButton(pager,'Anterior',()=>{cardsPage--;renderList();});
  const counter=node('span','',pager,'rs-note');counter.setAttribute('role','status');
  const next=pagerButton(pager,'Próximo',()=>{cardsPage++;renderList();});
  function renderList(){
   guide.close();list.replaceChildren();
   const cards=Model.listCards(data,{query:cardsQuery,status:cardsStatus,sort:cardsSort,tagId:cardsTag});
   const pageSize=layout.size(),total=Math.max(1,Math.ceil(cards.length/pageSize));cardsPage=Math.min(total-1,Math.max(0,cardsPage));
   previous.disabled=cardsPage===0;next.disabled=cardsPage===total-1;previous.hidden=next.hidden=total===1;
   counter.textContent=(cardsPage+1)+' / '+total+' · '+cards.length+' de '+data.cards.length+' crença(s)';counter.setAttribute('aria-label',counter.textContent);
   filterButton.classList.toggle('rs-filter-active',cardsStatus!=='all'||cardsSort!=='newest'||!!cardsTag);
   if(!cards.length)node('p',data.cards.length?'Nenhuma ficha corresponde aos filtros.':'Nenhuma crença registrada.',list,'rs-empty-list');
   for(const card of cards.slice(cardsPage*pageSize,(cardsPage+1)*pageSize)){
    const row=node('article',null,list,'rs-card-list-row'),title=node('button',null,row,'rs-card-open');
    title.type='button';title.id='rs-card-'+card.id;title.title=card.title;title.setAttribute('aria-label','Abrir ficha: '+card.title+(card.archivedAt!==null?' (arquivada)':''));
    node('span',null,title,card.archivedAt===null?'rs-card-dot':'rs-card-dot rs-archived-dot').setAttribute('aria-hidden','true');
    const caption=node('span',null,title,'rs-card-caption');node('strong',card.title,caption,'rs-card-title');const names=Model.listTags(data).filter(t=>card.tagIds.includes(t.id)).map(t=>t.name),hint=node('span',(card.archivedAt===null?'Ativa':'Arquivada')+(names.length?' · '+names.slice(0,2).join(' · ')+(names.length>2?' +' +(names.length-2):''):card.tagIds.length?' · Etiqueta indisponível':''),caption,'rs-card-sub');if(names.length)hint.title=names.join(' · ');
    title.addEventListener('click',()=>openCard(card.id));
   }
  }
  search.addEventListener('input',()=>{cardsQuery=search.value;cardsPage=0;renderList();});
  status.addEventListener('change',()=>{cardsStatus=status.value;cardsPage=0;renderList();});
  sort.addEventListener('change',()=>{cardsSort=sort.value;cardsPage=0;renderList();});
  tag.addEventListener('change',()=>{cardsTag=tag.value;cardsPage=0;renderList();});
  const layout=adaptiveList(list,()=>cardsPage,n=>cardsPage=n,6,renderList,body);renderList();layout.refresh();
 }
 function drawRecords(){
  view='records';clear();dirty=false;let data;try{data=bridge.snapshot();}catch{bridge.lock();resetLibrary();notice='Cofre bloqueado. Reabra para continuar.';drawLocked();return;}
  const panel=node('div',null,shell,'rs-panel rs-workspace'),nav=node('nav',null,panel,'rs-workspace-nav'),body=node('div',null,panel,'rs-step-body'),guideHost=node('div',null,panel,'rs-guide-host'),guide=currentGuide=Help.createGuide(panel,guideHost);
  nav.setAttribute('aria-label','Navegação de Ressignificar');
  const navButtons=node('div',null,nav,'rs-tabs rs-workspace-tabs');
  const newButton=actions(navButtons,guide,'Nova','new',()=>openCard());
  const newActive=mainView==='editor'&&!selected;newButton.classList.toggle('active',newActive);
  if(newActive)newButton.setAttribute('aria-current','page');
  for(const [name,key,target] of [['Biblioteca','library','library'],['Percurso','preview','preview']]){
   const b=actions(navButtons,guide,name,key,()=>navigate(target));
   const active=mainView===target||target==='library'&&mainView==='editor'&&!!selected;
   b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');
  }
  const lockGroup=node('div',null,nav,'rs-workspace-lock');
  actions(lockGroup,guide,'Configurações','privateSettings',()=>settingsDialog(guide));
  actions(lockGroup,guide,'Senha','changePassphrase',()=>changeCredential(guide));actions(lockGroup,guide,'Bloquear','lock',()=>lock());
  panel.classList.add('rs-prototype-workspace');
  if(mainView==='library'){drawLibraryHome(body,guide,data);return;}
  if(mainView==='preview'){root.OrbitarRessignificarUI.render(body,{sharedGuide:guide});return;}
  editorPane=node('section',null,body,'rs-editor-panel');editorPane.setAttribute('aria-label','Editor de crença limitante');
  const card=data.cards.find(c=>c.id===selected)||null;selected=card?.id??null;if(!selected)activeTab='belief';
  const heading=node('div',null,editorPane,'rs-editor-heading');
  const htext=node('div',null,heading,'rs-editor-name');
  const titleNode=node('h3',card?.title||'Nova crença limitante',htext);titleNode.title=card?.title||'Nova crença limitante';
  if(card)node('p','Criada em '+formatDay(card.createdAt),htext,'rs-note');
  if(card){const status=node('span',null,heading,'rs-editor-status');node('span',null,status,card.archivedAt===null?'rs-card-dot':'rs-card-dot rs-archived-dot').setAttribute('aria-hidden','true');node('span',Model.activeReflection(card)?.status==='running'?'Sessão em andamento':Model.activeReflection(card)?.status==='paused'?'Sessão pausada':card.archivedAt===null?'Ativa':'Arquivada',status);}
  const back=node('div',null,heading,'rs-editor-back');if(card&&card.archivedAt===null)actions(back,guide,'Sessão','reflectionSession',()=>sessionDialog(card,guide));if(card&&typeof openTool==='function')actions(back,guide,'Ferramentas','toolIntegration',()=>toolDialog(card,guide));if(card&&root.OrbitarRessignificarOrbitUI&&root.OrbitArchitecture&&typeof orbitConnection==='function'&&typeof askOrbit==='function')actions(back,guide,'Orbit','orbitConsult',()=>{
   if(dirty){report('Salve ou cancele as alterações antes de consultar Orbit.');return;}
   if(busy||disposed||closeOrbitConsult)return;guide.close();
   const valid=()=>{try{return !disposed&&selected===card.id&&bridge.isUnlocked()&&bridge.snapshot().cards.some(x=>x.id===card.id);}catch{return false;}};
   if(!valid())return;const stage=activeTab,selection={evidence:evidenceSelected,experience:experienceSelected,review:reviewSelected};
   const getSources=()=>{if(!valid())throw Error('Cofre indisponível.');return root.OrbitarRessignificarOrbitUI.sources(bridge.snapshot().cards.find(x=>x.id===card.id),stage,selection);};
   closeOrbitConsult=root.OrbitarRessignificarOrbitUI.open(shell,{getSources,stage,guide,connection:orbitConnection,valid,ask:askOrbit,onClose:()=>{closeOrbitConsult=null;}});
  });actions(back,guide,'Voltar','back',()=>navigate('library'));
  // A orientação de crença limitante permanece apenas na aba Crença.
  const tabs=node('div',null,editorPane,'rs-tabs rs-private-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Etapas disponíveis da ficha');
  function chooseTab(next){if(next===activeTab||!discard())return;activeTab=next;if(next==='experience')experienceSelected=card?.experiences.at(-1)?.id??null;if(next==='review')reviewSelected=card?.reviews.at(-1)?.id??null;editorAnchor=0;notice='';drawRecords();}
  const beliefTab=actions(tabs,guide,'Crença','crença',()=>chooseTab('belief'));
  const originTab=actions(tabs,guide,'Origem','originTab',()=>chooseTab('origin'),{disabled:!card});
  const evidenceTab=actions(tabs,guide,'Evidências','evidenceTab',()=>chooseTab('evidence'),{disabled:!card});
  const reinterpretTab=actions(tabs,guide,'Reinterpretação','reinterpretação',()=>chooseTab('reinterpret'),{disabled:!card});
  const experienceTab=actions(tabs,guide,'Experiências','experiências',()=>chooseTab('experience'),{disabled:!card});
  const reviewTab=actions(tabs,guide,'Evolução','evolução',()=>chooseTab('review'),{disabled:!card});
  for(const [button,key] of [[beliefTab,'belief'],[originTab,'origin'],[evidenceTab,'evidence'],[reinterpretTab,'reinterpret'],[experienceTab,'experience'],[reviewTab,'review']]){button.classList.toggle('active',activeTab===key);button.setAttribute('aria-pressed',String(activeTab===key));}
  const form=node('form',null,editorPane,'rs-record-form');form.autocomplete='off';
  if(activeTab==='origin'&&card){drawOrigin(form,guide,card);return;}
  if(activeTab==='evidence'&&card){drawEvidence(form,guide,card);return;}
  if(activeTab==='reinterpret'&&card){drawInterpretation(form,guide,card);return;}
  if(activeTab==='experience'&&card){drawExperience(form,guide,card);return;}
  if(activeTab==='review'&&card){drawReview(form,guide,card);return;}
  const section=sectionBar(form),grids=node('div',null,form,'rs-edit-grid');
  const title=field(grids,guide,'Título','title',{value:card?.title||'',max:120,required:true,wide:true,placeholder:'Nome da ficha'});
  const phrase=field(grids,guide,'Crença limitante original','phrase',{type:'textarea',value:card?.phrase||'',max:1000,required:true,wide:true,placeholder:'Ex.: Eu nunca termino o que começo.'});
  const scaleBox=node('div',null,grids,'rs-edit-field rs-conviction');scaleBox.classList.add('rs-wide');
  const scaleHead=node('div',null,scaleBox,'rs-field-head'),scaleLabel=node('label','Grau de convicção (opcional)',scaleHead);scaleLabel.htmlFor='rs-input-conviction';guide.attach(scaleHead,'conviction');
  const checkRow=node('div',null,scaleBox,'rs-conviction-check'),check=node('input',null,checkRow);check.type='checkbox';check.id='rs-use-conviction';check.checked=card?.conviction!=null;
  const checkLabel=node('label','Registrar convicção',checkRow);checkLabel.htmlFor=check.id;guide.attach(checkRow,'useConviction');
  const scale=node('div',null,scaleBox,'rs-scale-row'),conviction=node('input',null,scale);conviction.type='range';conviction.id='rs-input-conviction';conviction.min='0';conviction.max='100';conviction.step='1';conviction.value=card?.conviction??50;conviction.disabled=!check.checked;
  const output=node('output',check.checked?conviction.value+'%':'—',scale);output.setAttribute('for',conviction.id);output.setAttribute('aria-live','polite');
  const labels=node('div',null,scaleBox,'rs-range-labels');['Nada','Em parte','Totalmente'].forEach(t=>node('span',t,labels));
  const context=field(grids,guide,'Situações','context',{type:'textarea',value:card?.context||'',wide:true,placeholder:'Opcional'});
  const emotion=field(grids,guide,'Emoções (opcional)','emotion',{type:'textarea',value:card?.emotions||'',placeholder:'Opcional'});
  const effect=field(grids,guide,'Possíveis impactos na vida e nos objetivos','effect',{type:'textarea',value:card?.consequences||'',placeholder:'Opcional'});
  const msg=message(form,notice),footer=node('div',null,form,'rs-editor-footer'),bar=node('div',null,footer,'rs-footer');
  actions(bar,guide,'Salvar','save',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(!card){navigate('library');return;}if(discard()){notice='';drawRecords();}});
  let selectedTags=[...(card?.tagIds||[])];
  const tagButton=actions(bar,guide,'Etiquetas ('+selectedTags.length+')','privateTags',()=>tagDialog(guide,{initial:selectedTags,onConfirm:ids=>{if(JSON.stringify(ids)!==JSON.stringify(selectedTags)){selectedTags=ids;tagButton.textContent='Etiquetas ('+ids.length+')';mark();}}}));
  if(card){
   actions(bar,guide,card.archivedAt===null?'Arquivar':'Reativar',card.archivedAt===null?'archive':'restoreArchive',()=>{
    if(card.archivedAt===null&&Model.activeReflection(card)){report('Conclua ou cancele a sessão antes de arquivar.');return;}if(!discard())return;const id=card.id;run(shell,msg,()=>bridge.update(d=>{const c=d.cards.find(x=>x.id===id);if(!c)throw Error('Ficha indisponível.');const now=Date.now();c.archivedAt=c.archivedAt===null?now:null;c.updatedAt=now;}),()=>{report('Organização da ficha salva.');drawRecords();});
   });
   actions(bar,guide,'Excluir','delete',()=>{if(Model.activeReflection(card)){report('Conclua ou cancele a sessão antes de excluir a ficha.');return;}if(!root.confirm('Excluir permanentemente esta ficha privada e seu histórico? Alterações não salvas também serão descartadas se a exclusão for confirmada.'))return;const id=card.id;run(shell,msg,()=>bridge.update(d=>{if(!d.cards.some(c=>c.id===id))throw Error('Ficha indisponível.');d.cards=d.cards.filter(c=>c.id!==id);}),()=>{selected=null;evidenceSelected=null;experienceSelected=null;reviewSelected=null;activeTab='belief';mainView='library';libraryMode='cards';report('Ficha excluída.');drawRecords();});});
  }
  const layout=paginateEditor(form,grids,guide,section,[['Identificar a crença limitante',3],['Contextualizar',3]],footer);
  const mark=()=>{dirty=true;msg.textContent='Alterações ainda não salvas.';};
  for(const input of [phrase,context,emotion,effect])input.addEventListener('input',mark);
  title.addEventListener('input',()=>{mark();titleNode.textContent=title.value.trim()||'Nova crença limitante';titleNode.title=titleNode.textContent;});
  check.addEventListener('change',()=>{conviction.disabled=!check.checked;output.textContent=check.checked?conviction.value+'%':'—';mark();});
  conviction.addEventListener('input',()=>{output.textContent=check.checked?conviction.value+'%':'—';mark();});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!layout.validate())return;
   const values={title:title.value.trim(),phrase:phrase.value.trim(),context:context.value,emotions:emotion.value,consequences:effect.value,conviction:check.checked?Number(conviction.value):null};
   if(!values.title||!values.phrase){layout.reveal(!values.title?title:phrase);msg.textContent='Preencha o título e a crença limitante que deseja investigar.';return;}
   if(values.conviction!==null&&(!Number.isInteger(values.conviction)||values.conviction<0||values.conviction>100)){layout.reveal(conviction);msg.textContent='Informe um número inteiro de 0 a 100 ou deixe vazio.';return;}
   let id=selected;run(shell,msg,()=>bridge.update(d=>{const now=Date.now();let c=id?d.cards.find(x=>x.id===id):null;if(id&&!c)throw Error('Ficha indisponível.');if(!c){c=Model.createCard(now);id=c.id;d.cards.push(c);}Object.assign(c,values,{updatedAt:now});Model.setCardTags(d,id,selectedTags,now);}),()=>{selected=id;dirty=false;report('Ficha salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a ficha.');
  });layout.refresh();
 }
 function tagOptions(data){return [['','Todas'],['@untagged','Sem etiquetas'],...Model.listTags(data).map(t=>[t.id,t.name])];}
 function validTagFilter(data,value){return tagOptions(data).some(([id])=>id===value)?value:'';}
 function tagDialog(guide,{initial=[],onConfirm=null,manage=false}={}){
  if(busy||disposed||manage&&dirty)return;
  guide.close();const dialog=node('dialog',null,shell,'rs-context-guide rs-tags-dialog');dialog.setAttribute('aria-label',manage?'Gerenciar etiquetas privadas':'Etiquetas privadas');
  const chosen=new Set(initial);let query='',display='all',page=0;
  function dismiss(confirmed=false){if(busy)return;guide.close();if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.remove?.();if(confirmed&&onConfirm)onConfirm([...chosen]);if(manage)drawRecords();}
  function frame(title){
   guide.close();dialog.replaceChildren();const head=node('div',null,dialog,'rs-help-head');node('strong',title,head);
   const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar etiquetas');close.addEventListener('click',()=>dismiss());
   const body=node('div',null,dialog,'rs-credential-body rs-tags-body');return body;
  }
  function editor(id=null){
   const data=bridge.snapshot(),existing=id?data.privateTags?.find(t=>t.id===id):null;
   const body=frame(id?'Editar etiqueta privada':'Nova etiqueta privada');
   const form=node('form',null,body,'rs-record-form');form.autocomplete='off';
   const name=field(form,guide,'Nome','privateTagName',{value:existing?.name||'',max:60,required:true,placeholder:'Ex.: Estudos'});
   const msg=message(form),bar=node('div',null,form,'rs-footer');
   actions(bar,guide,'Salvar','save',()=>form.requestSubmit(),{primary:true});
   actions(bar,guide,'Cancelar','cancel',draw);
   form.addEventListener('submit',ev=>{
    ev.preventDefault();if(!form.reportValidity())return;
    let saved=id;run(dialog,msg,()=>bridge.update(d=>{saved=Model.saveTag(d,id,name.value);}),()=>{if(!manage&&!id&&chosen.size<100)chosen.add(saved);query='';display='all';const n=Model.listTags(bridge.snapshot()).findIndex(t=>t.id===saved);page=Math.max(0,Math.floor(n/(manage?3:6)));draw();},'Salvando etiqueta…');
   });name.focus();
  }
  function draw(){
   const data=bridge.snapshot(),all=Model.listTags(data);const body=frame(manage?'Etiquetas privadas · Gerenciar':'Etiquetas privadas');
   const search=field(body,guide,'Pesquisar','cardSearch',{value:query,max:60,placeholder:'Pesquisar etiquetas'});search.type='search';
   let filter=null;
   if(!manage){const box=node('label','Exibir',body,'rs-tool-field');filter=node('select',null,box);for(const [value,title] of [['all','Todas'],['selected','Selecionadas']]){const o=node('option',title,filter);o.value=value;}filter.value=display;}
   const list=node('div',null,body,manage?'rs-private-tag-manager':'rs-private-tag-list');
   const nav=node('div',null,body,'rs-library-pager');
   const previous=pagerButton(nav,'Anterior',()=>{page--;renderList();}),count=node('span','',nav,'rs-note'),next=pagerButton(nav,'Próximo',()=>{page++;renderList();});count.setAttribute('role','status');
   const msg=message(body),bar=node('div',null,body,'rs-footer');
   if(!manage){actions(bar,guide,'Confirmar','save',()=>dismiss(true),{primary:true});actions(bar,guide,'Cancelar','cancel',()=>dismiss());}
   else actions(bar,guide,'Fechar','back',()=>dismiss());
   actions(bar,guide,'Adicionar','privateTagCreate',()=>editor());
   function renderList(){
    list.replaceChildren();let tags=Model.searchTags(data,query);
    if(!manage){const known=new Set(all.map(t=>t.id));if(!query)for(const id of chosen)if(!known.has(id))tags.push({id,name:'Etiqueta anterior indisponível'});if(display==='selected')tags=tags.filter(t=>chosen.has(t.id));}
    const size=manage?3:6,total=Math.max(1,Math.ceil(tags.length/size));page=Math.min(total-1,Math.max(0,page));
    count.textContent=(page+1)+' / '+total+' · '+(manage?tags.length+' etiqueta(s)':chosen.size+' selecionada(s)');previous.disabled=page===0;next.disabled=page===total-1;previous.hidden=next.hidden=total===1;
    if(!tags.length)node('p','Nenhuma etiqueta encontrada.',list,'rs-note');
    for(const t of tags.slice(page*size,(page+1)*size)){
     if(!manage){const label=node('label',null,list,'rs-private-tag-option'),box=node('input',null,label);box.type='checkbox';box.checked=chosen.has(t.id);box.value=t.id;const caption=node('span',t.name,label);caption.title=t.name;
      box.addEventListener('change',()=>{if(box.checked){if(chosen.size>=100){box.checked=false;msg.textContent='Limite de 100 etiquetas por ficha.';return;}chosen.add(t.id);}else chosen.delete(t.id);if(display==='selected')renderList();else count.textContent=(page+1)+' / '+total+' · '+chosen.size+' selecionada(s)';});}
     else{const row=node('div',null,list,'rs-private-tag-row');const caption=node('strong',t.name,row);caption.title=t.name;const buttons=node('div',null,row,'rs-footer');actions(buttons,guide,'Editar','privateTagCreate',()=>editor(t.id));actions(buttons,guide,'Excluir','delete',()=>{
      if(!root.confirm('Excluir esta etiqueta e remover suas referências das fichas? Nenhuma crença será excluída.'))return;
      run(dialog,msg,()=>bridge.update(d=>{Model.removeTag(d,t.id);}),()=>{chosen.delete(t.id);draw();});
     });}
    }
   }
   search.addEventListener('input',()=>{query=search.value;page=0;renderList();});
   filter?.addEventListener('change',()=>{display=filter.value;page=0;renderList();});renderList();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});draw();if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
 }
 function settingsDialog(guide){
  if(busy||disposed)return;if(dirty){report('Salve ou cancele a edição antes de alterar configurações.');return;}
  guide.close();const dialog=node('dialog',null,shell,'rs-context-guide rs-settings-dialog');dialog.setAttribute('aria-label','Configurações de Ressignificar');
  const head=node('div',null,dialog,'rs-help-head');node('strong','Configurações de Ressignificar',head);
  const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar configurações');
  const body=node('div',null,dialog,'rs-credential-body rs-settings-body'),form=node('form',null,body,'rs-record-form');form.autocomplete='off';
  const prefs=bridge.snapshot().preferences;
  function checkbox(label,key,value,helpKey){const row=node('div',null,form,'rs-session-timing'),l=node('label',null,row,'rs-session-timing'),check=node('input',null,l);check.type='checkbox';check.id='rs-pref-'+key;check.checked=value;node('span',label,l);if(helpKey)guide.attach(row,helpKey);return check;}
  const reminders=checkbox('Lembretes de revisão','reminders',prefs.reminders,'privateReminders');
  const leadRow=node('label','Antecedência',form,'rs-tool-field'),lead=node('select',null,leadRow);lead.id='rs-pref-reminderLead';
  for(const n of Model.LEADS){const o=node('option',n===0?'No horário marcado':n+' min antes',lead);o.value=String(n);}lead.value=String(prefs.reminderLead??0);lead.disabled=!reminders.checked;
  reminders.addEventListener('change',()=>{lead.disabled=!reminders.checked;});
  node('p','Preferências de Dados · títulos e indicadores nas consultas protegidas',form,'rs-note');
  const titles=checkbox('Mostrar títulos em consultas protegidas','showPrivateTitles',prefs.showPrivateTitles,'privateDataPreferences'),analytics=checkbox('Autorizar análises locais privadas','localAnalytics',prefs.localAnalytics,'privateDataPreferences');
  const msg=message(form),bar=node('div',null,form,'rs-footer');
  function dismiss(){if(busy)return;guide.close();if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.remove?.();drawRecords();}
  close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  actions(bar,guide,'Salvar','save',()=>form.requestSubmit(),{primary:true});actions(bar,guide,'Cancelar','cancel',dismiss);
  actions(bar,guide,'Redefinir','privateReset',()=>{
   if(!root.confirm('Restaurar os padrões privados? Nenhuma ficha, etiqueta, sessão ou senha será removida.'))return;
   run(dialog,msg,()=>bridge.update(d=>{Model.resetPrivatePreferences(d);}),()=>{report('Configurações privadas redefinidas.');dismiss();});
  });
  form.addEventListener('submit',ev=>{ev.preventDefault();
   if(reminders.checked&&!prefs.reminders&&!root.confirm('Ativar lembretes genéricos? Datas e horários de revisão já fazem parte da projeção operacional, sem textos da crença.'))return;
   const patch={reminders:reminders.checked,reminderLead:Number(lead.value),showPrivateTitles:titles.checked,localAnalytics:analytics.checked};
   run(dialog,msg,()=>bridge.update(d=>{Model.updatePrivatePreferences(d,patch);}),()=>{report('Configurações privadas salvas.');dismiss();});
  });
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
 }
 function withReward(message){const xp=bridge.lastReward?.()||0;return xp>0?message+' +'+xp+' XP.':message;}
 function sessionDialog(card,guide){
  if(busy||disposed)return;
  if(dirty){report('Salve ou cancele as alterações antes de controlar a sessão.');return;}
  guide.close();
  const dialog=node('dialog',null,shell,'rs-context-guide rs-session-dialog');
  dialog.setAttribute('aria-label','Sessão de reflexão');
  function dismiss(){if(busy)return;stopSessionTicker();guide.close();if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.remove?.();drawRecords();}
  function draw(){
   const fresh=bridge.snapshot().cards.find(c=>c.id===card.id);if(!fresh){dismiss();return;}
   const active=Model.activeReflection(fresh);stopSessionTicker();dialog.replaceChildren();
   const head=node('div',null,dialog,'rs-help-head');node('strong','Sessão de reflexão',head);
   const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar sessão');close.addEventListener('click',dismiss);
   const body=node('div',null,dialog,'rs-credential-body rs-session-body');
   const label=node('strong',active?(active.status==='running'?'Em andamento':'Pausada'):'Nenhuma sessão aberta',body);label.setAttribute('role','status');
   const timedRow=node('label',null,body,'rs-session-timing');
   const timed=node('input',null,timedRow);timed.type='checkbox';timed.checked=active?.timed??false;timed.disabled=!!active;
   node('span','Registrar duração',timedRow);guide.attach(timedRow,'sessionTiming');
   if(active&&active.timed){
    const elapsed=node('p','',body,'rs-note');const update=()=>{const ms=active.intervals.reduce((sum,x)=>sum+x.end-x.start,0)+(active.activeSince===null?0:Math.max(0,Date.now()-active.activeSince));const seconds=Math.floor(ms/1000);elapsed.textContent='Tempo registrado: '+Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'min '+seconds%60+'s';};
    update();if(active.activeSince!==null&&typeof root.setInterval==='function')sessionTicker=root.setInterval(update,1000);
   }
   const msg=message(body),bar=node('div',null,body,'rs-footer');
   function change(kind){
    if(kind==='cancel'&&!root.confirm('Cancelar a sessão? Ela não será marcada como concluída.'))return;
    run(dialog,msg,()=>bridge.update(d=>{Model.changeReflection(d,card.id,kind,{timed:timed.checked});}),()=>{
     if(kind==='complete'||kind==='cancel'){report(kind==='complete'?withReward('Sessão de reflexão concluída.'):'Sessão cancelada.');dismiss();}
     else draw();
    });
   }
   if(!active)actions(bar,guide,'Iniciar','sessionStart',()=>change('start'),{primary:true});
   else{
    actions(bar,guide,active.status==='paused'?'Retomar':'Pausar','sessionPause',()=>change(active.status==='paused'?'start':'pause'));
    actions(bar,guide,'Concluir','sessionComplete',()=>change('complete'),{primary:true});
    actions(bar,guide,'Cancelar sessão','sessionCancel',()=>change('cancel'));
   }
   actions(bar,guide,'Fechar','back',dismiss);
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});draw();if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
 }
 function toolDialog(card,guide){
  if(busy||disposed)return;
  if(dirty){report('Salve ou cancele as alterações antes de relacionar ferramentas.');return;}
  guide.close();
  const dialog=node('dialog',null,shell,'rs-context-guide rs-tools-dialog');dialog.setAttribute('aria-label','Ferramentas relacionadas');
  const head=node('div',null,dialog,'rs-help-head');node('strong','Ferramentas relacionadas',head);
  const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar');
  const area=node('div',null,dialog,'rs-credential-body rs-tools-body');
  const toolField=node('label','Ferramenta',area,'rs-tool-field'),tool=node('select',null,toolField);
  for(const name of Model.TOOLS){const option=node('option',name,tool);option.value=name;}
  const resourceField=node('label','Recurso',area,'rs-tool-field'),resource=node('select',null,resourceField);
  const msg=message(area),bar=node('div',null,area,'rs-footer rs-tools-actions');
  let refs=[],linked=card.toolLinks||[];
  function selectedRef(){return resource.value===''?null:refs[Number(resource.value)]||null;}
  function isLinked(ref){return !!ref&&linked.some(x=>Model.toolKey(x)===Model.toolKey(ref));}
  function refresh(){
   let available=[];try{available=listTools()||[];}catch{}
   const all=new Map();for(const row of available.filter(x=>x.ref.tool===tool.value))all.set(Model.toolKey(row.ref),row);
   for(const ref of linked.filter(x=>x.tool===tool.value))if(!all.has(Model.toolKey(ref)))all.set(Model.toolKey(ref),{ref,label:'Recurso indisponível',missing:true});
   refs=[...all.values()];resource.replaceChildren();const placeholder=node('option','Selecionar recurso',resource);placeholder.value='';
   refs.forEach((row,i)=>{const option=node('option',(isLinked(row.ref)?'● ':'')+row.label,resource);option.value=String(i);});
   const existing=refs.findIndex(row=>isLinked(row.ref));resource.value=existing<0?'':String(existing);update();
  }
  function update(){const row=selectedRef();associate.disabled=!row||row.missing||isLinked(row.ref);unlink.disabled=!row||!isLinked(row.ref);go.disabled=!row||row.missing;}
  function dismiss(){if(busy)return;guide.close();if(dialog.open&&dialog.close)dialog.close();dialog.remove();drawRecords();}
  function change(enabled){
   const row=selectedRef();if(!row||enabled&&(row.missing||!(listTools()||[]).some(x=>Model.toolKey(x.ref)===Model.toolKey(row.ref)))){msg.textContent='Recurso indisponível.';return;}
   const key=Model.toolKey(row.ref);
   run(dialog,msg,()=>bridge.update(d=>Model.setToolLink(d,card.id,row.ref,enabled)),()=>{
    linked=bridge.snapshot().cards.find(c=>c.id===card.id)?.toolLinks||[];refresh();
    const index=refs.findIndex(x=>Model.toolKey(x.ref)===key);resource.value=index<0?'':String(index);update();
    msg.textContent=enabled?'Vínculo privado salvo.':'Vínculo removido; recurso preservado.';
   });
  }
  function launch(mode){
   const row=selectedRef();if(mode==='open'&&(!row||row.missing))return;
   if(!root.confirm('Ao abrir a ferramenta, o cofre será bloqueado. O conteúdo criado na ferramenta fica fora do cofre. Nenhum texto da crença será copiado. Continuar?'))return;
   if(!openTool({tool:tool.value,mode,ref:row&&!row.missing?row.ref:null}))msg.textContent='Não foi possível abrir o recurso. Verifique se ainda existe.';
  }
  const associate=actions(bar,guide,'Relacionar','toolLink',()=>change(true),{primary:true});
  const unlink=actions(bar,guide,'Desvincular','toolUnlink',()=>change(false));
  const go=actions(bar,guide,'Ir para','openRelated',()=>launch('open'));
  actions(bar,guide,'Novo','toolCreate',()=>launch('new'));
  tool.addEventListener('change',refresh);resource.addEventListener('change',update);close.addEventListener('click',dismiss);
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  refresh();if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');tool.focus();
 }
 function drawOrigin(form,guide,card){
  const questionList=[
   ['who','Quem disse isso primeiro?'],
   ['age','Que idade eu tinha?'],
   ['situation','Em que situação aconteceu?'],
   ['intent','O que a pessoa poderia estar tentando expressar?']
  ];
  const intro=node('div',null,form,'rs-origin-intro');
  const originalRow=node('div',null,intro,'rs-origin-reference');
  showOriginal(originalRow,guide,card.phrase);
  const section=sectionBar(form),grid=node('div',null,form,'rs-edit-grid rs-origin-grid'),controls=[];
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
  const msg=message(form,notice),footer=node('div',null,form,'rs-editor-footer'),bar=node('div',null,footer,'rs-footer');
  const layout=paginateEditor(form,grid,guide,section,[['Rastrear a origem',4]],footer);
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
 function historyButton(parent,guide,card){
  const versions=card.interpretations;
  const trigger=actions(parent,guide,'Histórico ('+versions.length+')','interpretationHistory',open,{disabled:!versions.length});
  if(!versions.length)return trigger;
  const dialog=node('dialog',null,shell,'rs-context-guide rs-interpret-history');dialog.hidden=true;dialog.setAttribute('aria-label','Histórico de reinterpretações');
  const head=node('div',null,dialog,'rs-help-head');node('strong','Histórico de reinterpretações',head);
  const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar histórico de reinterpretações');
  const content=node('div',null,dialog,'rs-history-body'),selectHead=node('div',null,content,'rs-field-head'),label=node('label','Versão',selectHead);label.htmlFor='rs-interpret-version';
  const select=node('select',null,content);select.id='rs-interpret-version';select.autocomplete='off';
  for(let i=versions.length-1;i>=0;i--){const option=node('option','Versão '+(i+1)+' · '+formatDate(versions[i].recordedAt)+(i===versions.length-1?' · Atual':''),select);option.value=String(i);}
  const title=node('strong','',content,'rs-history-label'),text=node('p','',content,'rs-history-text');
  const footer=node('div',null,dialog,'rs-reference-pages');footer.setAttribute('role','group');footer.setAttribute('aria-label','Paginação do histórico');let chunks=[],page=0;
  const prev=pagerButton(footer,'Anterior',()=>display(page-1)),count=node('span','',footer,'rs-note'),next=pagerButton(footer,'Próximo',()=>display(page+1));count.setAttribute('role','status');
  function display(n){page=Math.max(0,Math.min(chunks.length-1,n));title.textContent=chunks[page]?.label||'';text.textContent=chunks[page]?.text||'';count.textContent=(page+1)+' / '+chunks.length;prev.disabled=page===0;next.disabled=page===chunks.length-1;prev.hidden=next.hidden=chunks.length<=1;}
  function choose(){
   const v=versions[Number(select.value)];if(!v)return;
   chunks=readingChunks(v.description,readingSize()).map(text=>({label:'Descrição contextualizada',text}));
   if(v.note)chunks.push(...readingChunks(v.note,readingSize()).map(text=>({label:'Observações',text})));
   display(0);
  }
  function open(){guide.close();select.value=String(versions.length-1);choose();dialog.hidden=false;if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');close.focus();}
  function dismiss(){guide.close();if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.hidden=true;title.textContent='';text.textContent='';chunks=[];trigger.focus({preventScroll:true});}
  close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});select.addEventListener('change',choose);
  return trigger;
 }
 function drawInterpretation(form,guide,card){
  const section=sectionBar(form),quote=node('div',null,form,'rs-reinterpret-original');
  const top=node('div',null,quote,'rs-original-heading'),label=node('span','Crença limitante original · preservada',top,'rs-note');
  const read=node('div',null,top,'rs-origin-reference');showOriginal(read,guide,card.phrase,'Consultar');
  node('p',card.phrase,quote,'rs-original-excerpt');
  const latest=card.interpretations.at(-1),grid=node('div',null,form,'rs-edit-grid rs-interpret-grid');
  const description=field(grid,guide,'Descrição contextualizada','revised',{type:'textarea',value:latest?.description||'',required:true,wide:true,placeholder:'Ex.: Adiei aquele projeto naquela época, quando estava sobrecarregado.'});
  const note=field(grid,guide,'Observações (opcional)','note',{type:'textarea',value:latest?.note||'',wide:true,placeholder:'Opcional'});
  const msg=message(form,notice),footer=node('div',null,form,'rs-editor-footer'),bar=node('div',null,footer,'rs-footer');
  actions(bar,guide,'Salvar','saveInterpretation',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  historyButton(bar,guide,card);
  const layout=paginateEditor(form,grid,guide,section,[['Do rótulo ao contexto',2]],footer);
  for(const input of [description,note])input.addEventListener('input',()=>{dirty=true;msg.textContent='Alterações ainda não salvas.';});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!layout.validate())return;
   const revised=description.value.trim(),observation=note.value.trim();
   if(!revised){layout.reveal(description);msg.textContent='Escreva uma descrição contextualizada a partir de um episódio real.';return;}
   if(latest&&latest.description===revised&&(latest.note||'')===observation){dirty=false;msg.textContent='Nenhuma alteração para salvar.';return;}
   const id=card.id;
   run(shell,msg,()=>bridge.update(d=>{Model.appendInterpretation(d,id,revised,observation);}),()=>{dirty=false;report(latest?'Nova versão salva. A anterior foi preservada.':'Reinterpretação salva.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a reinterpretação.');
  });layout.refresh();
 }
 // A referência inteira ou a ocorrência são escolhas explícitas. Um alvo ausente
 // nunca se converte automaticamente em outro registro.
 function relationFields(grid,guide,saved){
  const box=node('div',null,grid,'rs-edit-field'),head=node('div',null,box,'rs-field-head'),label=node('label','Ação relacionada (opcional)',head);label.htmlFor='rs-input-related';guide.attach(head,'related');
  const related=node('select',null,box);related.id='rs-input-related';related.autocomplete='off';node('option','Nenhuma',related).value='';
  const second=node('div',null,grid,'rs-edit-field'),occHead=node('div',null,second,'rs-field-head'),occLabel=node('label','Ocorrência (opcional)',occHead);occLabel.htmlFor='rs-input-related-occurrence';guide.attach(occHead,'relatedOccurrence');
  const occurrence=node('select',null,second);occurrence.id='rs-input-related-occurrence';occurrence.autocomplete='off';
  const key=r=>JSON.stringify([r.page,r.recordId]),rows=new Map();let selectedKey='',candidates=[];
  try{candidates=listActions()||[];}catch{/* o vínculo anterior permanece consultável */}
  for(const r of candidates){
   if(!Model.ACTIONS.includes(r.page)||typeof r.recordId!=='string'||!r.recordId.trim()||r.recordId.length>160||r.archived)continue;
   const k=key(r);if(rows.has(k))continue;rows.set(k,r);node('option',r.page+' · '+String(r.name||'Sem título'),related).value=k;
  }
  if(saved){selectedKey=key(saved);if(!rows.has(selectedKey)){rows.set(selectedKey,{page:saved.page,recordId:saved.recordId,unavailable:true});node('option',saved.page+' · Vínculo salvo (registro indisponível)',related).value=selectedKey;}}
  related.value=selectedKey;
  const rebuild=prior=>{
   occurrence.replaceChildren();node('option','Ação inteira',occurrence).value='';
   const r=rows.get(related.value),items=Array.isArray(r?.occurrences)?r.occurrences:[],seen=new Set();
   for(const x of items){if(typeof x.id!=='string'||!x.id.trim()||x.id.length>160||seen.has(x.id))continue;seen.add(x.id);node('option',x.kind+' · '+formatDate(x.at)+(x.scheduledAt!=null?' · Agenda: '+formatDate(x.scheduledAt):x.day?' · '+formatDay(x.day):''),occurrence).value=x.id;}
   if(prior&&!seen.has(prior))node('option','Vínculo salvo · ocorrência indisponível',occurrence).value=prior;
   occurrence.value=prior||'';occurrence.disabled=!r||(!items.length&&!prior);
  };
  rebuild(saved?.occurrenceId);
  const read=()=>{const r=rows.get(related.value);return r?Model.actionLink({page:r.page,recordId:r.recordId,occurrenceId:occurrence.value||null}):null;};
  return {read,bind(mark){related.addEventListener('change',()=>{rebuild(null);mark();});occurrence.addEventListener('change',mark);},
   navigation(bar,msg){if(!saved||typeof openAction!=='function')return;const r=rows.get(key(saved));if(!r||r.unavailable||!r.canOpen||(saved.occurrenceId!==null&&!r.occurrences?.some(x=>x.id===saved.occurrenceId)))return;
    actions(bar,guide,'Ir para','openRelated',()=>{if(dirty){msg.textContent='Salve ou cancele as alterações antes de abrir a ação relacionada.';return;}if(!openAction(saved))msg.textContent='A ação ou ocorrência não está mais disponível.';});
   }};
 }
 function drawExperience(form,guide,card){
  const choice=node('div',null,form,'rs-record-selection'),head=node('div',null,choice,'rs-field-head'),label=node('label','Experiência',head);label.htmlFor='rs-experience-select';
  const select=node('select',null,choice);select.id='rs-experience-select';select.autocomplete='off';
  const blank=node('option','Nova experiência',select);blank.value='';
  for(const e of card.experiences){const option=node('option',e.description.length>75?e.description.slice(0,75)+'…':e.description||'Experiência registrada',select);option.value=e.id;}
  const item=card.experiences.find(e=>e.id===experienceSelected)||null;experienceSelected=item?.id??null;select.value=experienceSelected||'';
  select.addEventListener('change',()=>{if(!discard()){select.value=experienceSelected||'';return;}experienceSelected=select.value||null;editorAnchor=0;notice='';drawRecords();});
  const section=sectionBar(form),grid=node('div',null,form,'rs-edit-grid rs-experience-grid');
  const description=field(grid,guide,'Experiência proposta','experiment',{type:'textarea',value:item?.description||'',required:true,wide:true,placeholder:'Ex.: Ler uma página de um livro.'});
  const relation=relationFields(grid,guide,item?.link);
  const date=field(grid,guide,'Data de revisão (opcional)','planned',{type:'date',value:item?.reviewDate||''});
  const result=field(grid,guide,'Observação da experiência (opcional)','result',{type:'textarea',value:item?.result||'',wide:true,placeholder:'O que ocorreu? Quais condições ajudaram ou dificultaram?'});
  const msg=message(form,notice),footer=node('div',null,form,'rs-editor-footer'),bar=node('div',null,footer,'rs-footer');
  actions(bar,guide,'Salvar','saveExperience',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  actions(bar,guide,'Adicionar','addExperience',()=>{if(discard()){experienceSelected=null;editorAnchor=0;notice='';drawRecords();}});
  if(item)actions(bar,guide,'Excluir','deleteExperience',()=>{
   if(!root.confirm('Excluir permanentemente esta experiência e descartar alterações não salvas? A ação relacionada não será alterada.'))return;
   run(shell,msg,()=>bridge.update(d=>{Model.removeExperience(d,card.id,item.id);}),()=>{experienceSelected=null;editorAnchor=0;dirty=false;report('Experiência excluída.');drawRecords();});
  });
  const layout=paginateEditor(form,grid,guide,section,[['Planejar uma experiência voluntária',4],['Observar o que aconteceu',1]],footer);
  function mark(){dirty=true;msg.textContent='Alterações ainda não salvas.';}
  for(const input of [description,date,result])input.addEventListener('input',mark);
  relation.bind(mark);relation.navigation(bar,msg);
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!layout.validate())return;
   if(!description.value.trim()){layout.reveal(description);msg.textContent='Descreva a experiência que deseja observar.';return;}
   try{Model.dateOnly(date.value||null);}catch{layout.reveal(date);msg.textContent='Informe uma data válida ou deixe vazia.';return;}
   const values={description:description.value.trim(),link:relation.read(),reviewDate:date.value||null,result:result.value.trim()};
   let id=experienceSelected;
   run(shell,msg,()=>bridge.update(d=>{id=Model.saveExperience(d,card.id,id,values);}),()=>{experienceSelected=id;dirty=false;report('Experiência salva com proteção criptográfica.');drawRecords();},'Criptografando e salvando…','Não foi possível salvar a experiência.');
  });layout.refresh();
 }
 function localReviewTime(t){
  if(t==null)return '';
  const d=new Date(t),pad=v=>String(v).padStart(2,'0');
  return String(d.getFullYear()).padStart(4,'0')+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
 }
 function drawReview(form,guide,card){
  const choice=node('div',null,form,'rs-record-selection'),head=node('div',null,choice,'rs-field-head'),label=node('label','Histórico de revisões ('+card.reviews.length+')',head);label.htmlFor='rs-review-select';
  const select=node('select',null,choice);select.id='rs-review-select';select.autocomplete='off';
  const blank=node('option','Nova revisão',select);blank.value='';
  function scale(v){return v===null?'Não informado':v+'%';}
  for(let i=card.reviews.length-1;i>=0;i--){
   const r=card.reviews[i],option=node('option','Revisão '+(i+1)+' · '+formatDate(r.recordedAt)+' · Atual: '+scale(r.after),select);option.value=r.id;
  }
  const item=card.reviews.find(r=>r.id===reviewSelected)||null;reviewSelected=item?.id??null;select.value=reviewSelected||'';
  select.addEventListener('change',()=>{if(!discard()){select.value=reviewSelected||'';return;}reviewSelected=select.value||null;editorAnchor=0;notice='';drawRecords();});
  const section=sectionBar(form),grid=node('div',null,form,'rs-edit-grid rs-review-grid');
  const description=field(grid,guide,'Reflexão da revisão','review',{type:'textarea',value:item?.description||'',required:true,wide:true,placeholder:'O que mudou, o que permaneceu e quais fatos ou situações você observou?'});
  const before=field(grid,guide,'Convicção anterior (0–100, opcional)','reviewBefore',{type:'number',value:item?.before??'',placeholder:'Não informada'});
  const after=field(grid,guide,'Convicção atual (0–100, opcional)','reviewAfter',{type:'number',value:item?.after??'',placeholder:'Não informada'});
  const next=field(grid,guide,'Próxima revisão (opcional)','nextReview',{type:'datetime-local',value:localReviewTime(item?.nextAt),wide:true});next.step='60';
  const initialNext=next.value;
  const msg=message(form,notice),footer=node('div',null,form,'rs-editor-footer'),bar=node('div',null,footer,'rs-footer');
  actions(bar,guide,'Salvar','saveReview',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  actions(bar,guide,'Adicionar','addReview',()=>{if(discard()){reviewSelected=null;editorAnchor=0;notice='';drawRecords();}});
  if(item)actions(bar,guide,'Excluir','deleteReview',()=>{
   if(!root.confirm('Excluir permanentemente esta revisão e seu registro de sessão? Alterações não salvas serão descartadas.'))return;
   run(shell,msg,()=>bridge.update(d=>{Model.removeReview(d,card.id,item.id);}),()=>{reviewSelected=null;editorAnchor=0;dirty=false;report('Revisão excluída.');drawRecords();});
  });
  const layout=paginateEditor(form,grid,guide,section,[['Registrar revisão',1],['Convicção e próxima revisão',3]],footer);
  for(const input of [description,before,after,next])input.addEventListener('input',()=>{dirty=true;msg.textContent='Alterações ainda não salvas.';});
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!layout.validate())return;
   const reflection=description.value.trim();
   if(!reflection){layout.reveal(description);msg.textContent='Descreva sua reflexão nesta revisão.';return;}
   const scores=[];
   for(const input of [before,after]){
    const value=String(input.value).trim(),n=value===''?null:Number(value);
    if(n!==null&&(!Number.isInteger(n)||n<0||n>100)){layout.reveal(input);msg.textContent='Informe um número inteiro de 0 a 100 ou deixe vazio.';return;}
    scores.push(n);
   }
   let nextAt=null;
   if(next.value){
    nextAt=item&&next.value===initialNext?item.nextAt:new Date(next.value).getTime();
    if(!Number.isSafeInteger(nextAt)||nextAt<0||(!(item&&next.value===initialNext)&&(localReviewTime(nextAt)!==next.value||nextAt<Date.now()))){layout.reveal(next);msg.textContent='Escolha uma data e horário futuros válidos ou deixe vazio.';return;}
   }
   const values={description:reflection,before:scores[0],after:scores[1],nextAt};
   if(item&&item.description===reflection&&item.before===values.before&&item.after===values.after&&item.nextAt===nextAt){dirty=false;msg.textContent='Nenhuma alteração para salvar.';return;}
   let id=reviewSelected;
   run(shell,msg,()=>bridge.update(d=>{id=Model.saveReview(d,card.id,id,values);}),()=>{reviewSelected=id;dirty=false;report(item?'Revisão corrigida e salva.':withReward('Revisão salva com proteção criptográfica.'));drawRecords();},'Criptografando e salvando…','Não foi possível salvar a revisão.');
  });layout.refresh();
 }
 function drawLibraryHome(body,guide,data){
  const library=node('section',null,body,'rs-library-home');library.setAttribute('aria-label','Biblioteca de Ressignificar');
  const tabs=node('div',null,library,'rs-tabs rs-library-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Consultar registros da biblioteca');
  for(const [label,key,mode] of [['Crenças','libraryCards','cards'],['Evidências','libraryEvidence','evidence']]){
   const b=actions(tabs,guide,label,key,()=>{if(libraryMode===mode||busy)return;libraryMode=mode;notice='';drawRecords();});
   b.classList.toggle('active',libraryMode===mode);b.setAttribute('aria-pressed',String(libraryMode===mode));
  }
  const manage=actions(tabs,guide,'Etiquetas','privateTags',()=>tagDialog(guide,{manage:true}));manage.classList.add('rs-tags-manage');
  const content=node('div',null,library,'rs-library-content');
  if(libraryMode==='cards')drawCardList(content,guide,data);else drawLibrary(content,guide,data);
 }
 function drawLibrary(body,guide,data){
  const filter=node('div',null,body,'rs-library-filters');
  const search=field(filter,guide,'Pesquisar','librarySearch',{value:libraryQuery,max:200,placeholder:'Fato, contexto ou crença…'});
  function selectField(label,key,id,options,value){
   const box=node('div',null,filter,'rs-edit-field'),head=node('div',null,box,'rs-field-head'),l=node('label',label,head);l.htmlFor=id;if(key==='libraryTarget')guide.attach(head,key,label);
   const select=node('select',null,box);select.id=id;select.autocomplete='off';
   for(const [v,caption] of options){const option=node('option',caption,select);option.value=v;}
   select.value=options.some(([v])=>v===value)?value:options[0][0];return select;
  }
  const scope=selectField('Ficha','libraryScope','rs-library-scope',[['','Todas as crenças'],...data.cards.map(c=>[c.id,c.title+(c.archivedAt!==null?' (arquivada)':'')])],libraryScope);libraryScope=scope.value;
  const order=selectField('Ordenar','librarySort','rs-library-sort',[['newest','Registros mais recentes'],['oldest','Registros mais antigos']],librarySort);librarySort=order.value;
  const tag=selectField('Etiqueta','privateTagFilter','rs-library-tag',tagOptions(data),validTagFilter(data,libraryTag));libraryTag=tag.value;
  const target=selectField('Copiar para','libraryTarget','rs-library-target',[['','Selecione outra ficha ativa'],...data.cards.filter(c=>c.archivedAt===null).map(c=>[c.id,c.title])],libraryTarget);libraryTarget=target.value;
  const summary=message(body,''),list=node('div',null,body,'rs-library-list'),pager=node('div',null,body,'rs-library-pager');pager.setAttribute('role','group');pager.setAttribute('aria-label','Paginação de evidências');
  const previous=pagerButton(pager,'Anterior',()=>{libraryPage--;renderList();});
  const counter=node('span','',pager,'rs-note');counter.setAttribute('role','status');
  const next=pagerButton(pager,'Próximo',()=>{libraryPage++;renderList();});
  const msg=message(body,notice);
  function renderList(){
   guide.close();list.replaceChildren();
   const results=Model.listEvidence(data,{query:libraryQuery,cardId:libraryScope,sort:librarySort,tagId:libraryTag}),pageSize=layout.size(),total=Math.max(1,Math.ceil(results.length/pageSize));
   libraryPage=Math.min(total-1,Math.max(0,libraryPage));
   summary.textContent=results.length+' evidência(s) encontrada(s)';counter.textContent=(libraryPage+1)+' / '+total;
   previous.disabled=libraryPage===0;next.disabled=libraryPage===total-1;previous.hidden=next.hidden=total===1;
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
  tag.addEventListener('change',()=>{libraryTag=tag.value;libraryPage=0;renderList();});
  const layout=adaptiveList(list,()=>libraryPage,n=>libraryPage=n,3,renderList);renderList();layout.refresh();
 }
 function drawEvidence(form,guide,card){
  const intro=node('div',null,form,'rs-origin-intro');
  const originalRow=node('div',null,intro,'rs-origin-reference');
  showOriginal(originalRow,guide,card.phrase);
  const choice=node('div',null,form,'rs-record-selection'),head=node('div',null,choice,'rs-field-head'),label=node('label','Evidência',head);label.htmlFor='rs-evidence-select';
  const select=node('select',null,choice);select.id='rs-evidence-select';select.autocomplete='off';
  const blank=node('option','Nova evidência',select);blank.value='';
  for(const e of card.evidences){const description=e.fact.length>75?e.fact.slice(0,75)+'…':e.fact;const option=node('option',description||'Evidência registrada',select);option.value=e.id;}
  const item=card.evidences.find(e=>e.id===evidenceSelected)||null;evidenceSelected=item?.id??null;select.value=evidenceSelected||'';
  select.addEventListener('change',()=>{if(!discard()){select.value=evidenceSelected||'';return;}evidenceSelected=select.value||null;editorAnchor=0;notice='';drawRecords();});
  const section=sectionBar(form),grid=node('div',null,form,'rs-edit-grid rs-evidence-grid');
  const fact=field(grid,guide,'Acontecimento','fact',{type:'textarea',value:item?.fact||'',required:true,wide:true});
  const date=field(grid,guide,'Data do acontecimento (opcional)','factDate',{type:'date',value:item?.factDate||''});
  const localToday=()=>{const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');};
  date.max=localToday();
  const place=field(grid,guide,'Local','place',{value:item?.place||''});
  const behavior=field(grid,guide,'O que você fez?','behavior',{type:'textarea',value:item?.behavior||'',wide:true,placeholder:'Opcional'});
  const conditions=field(grid,guide,'Circunstâncias','conditions',{type:'textarea',value:item?.conditions||'',wide:true,placeholder:'Opcional'});
  const relation=relationFields(grid,guide,item?.link);
  const msg=message(form,notice),footer=node('div',null,form,'rs-editor-footer'),bar=node('div',null,footer,'rs-footer');
  actions(bar,guide,'Salvar','saveEvidence',()=>form.requestSubmit(),{primary:true});
  actions(bar,guide,'Cancelar','cancel',()=>{if(discard()){notice='';drawRecords();}});
  actions(bar,guide,'Adicionar','addEvidence',()=>{if(discard()){evidenceSelected=null;editorAnchor=0;notice='';drawRecords();}});
  if(item)actions(bar,guide,'Excluir','deleteEvidence',()=>{
   if(!root.confirm('Excluir permanentemente esta evidência e descartar alterações não salvas? Cópias em outras fichas permanecem.'))return;
   run(shell,msg,()=>bridge.update(d=>{Model.removeEvidence(d,card.id,item.id);}),()=>{evidenceSelected=null;editorAnchor=0;dirty=false;report('Evidência excluída.');drawRecords();});
  });
  const layout=paginateEditor(form,grid,guide,section,[['Testemunha de defesa',3],['Detalhes e condições',2],['Vínculo com uma ação',2]],footer);
  function mark(){dirty=true;msg.textContent='Alterações ainda não salvas.';}
  for(const input of [fact,date,place,behavior,conditions])input.addEventListener('input',mark);
  relation.bind(mark);relation.navigation(bar,msg);
  form.addEventListener('submit',ev=>{
   ev.preventDefault();if(!layout.validate())return;
   const values={fact:fact.value.trim(),factDate:date.value||null,place:place.value,behavior:behavior.value,conditions:conditions.value,link:relation.read()};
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
 if(!Help||!Model){message(shell,'Recursos privados indisponíveis. Verifique as atualizações.');}else if(bridge.isUnlocked()){const target=pendingTarget;pendingTarget=null;if(!target||!openOrbital(target))drawRecords();}else drawLocked();
 if(typeof root.ResizeObserver==='function'){observer=new root.ResizeObserver(scheduleLayout);observer.observe(host);}
 root.addEventListener?.('resize',scheduleLayout);
 return Object.freeze({isDirty:hasDirty,isBusy:()=>busy||bridge.isBusy(),discard,lock,dispose,openOrbital,refreshRegional:()=>{if(!dirty&&!busy&&bridge.isUnlocked()&&!shell.querySelector?.('dialog[open]'))drawRecords();},element:shell});
}
root.OrbitarRessignificarRecordsUI=Object.freeze({mount,fitSecretInput});
})(globalThis);
