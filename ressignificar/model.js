/* Ressignificar — domínio puro v1. Sem DOM, rede, storage ou gamificação. */
(function(root,factory){'use strict';const api=factory(root.crypto);if(typeof module==='object'&&module.exports)module.exports=api;else root.OrbitarRessignificarModel=api;})(globalThis,function(crypto){
 'use strict';
 const VERSION=1,MAX_BYTES=1024*1024,MAX_CARDS=500,MAX_ENTRIES=2000,MAX_DATE=8640000000000000;
 const TOOLS=['Memorizadora','Mapeadora','Periodizadora'];
 const ORIGIN_KEYS=['who','age','situation','intent'], ACTIONS=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
 const fail=()=>{throw new Error('Estrutura de Ressignificar inválida ou incompatível.');};
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function shape(v,keys){if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).length!==keys.length||keys.some(k=>!own(v,k)))fail();return v;}
 function text(s,max=4000,required=false){if(typeof s!=='string'||s.length>max||(required&&!s.trim()))fail();return s;}
 function uid(v){if(typeof v!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/.test(v))fail();return v;}
 function newId(){if(!crypto||typeof crypto.randomUUID!=='function')throw Error('Gerador seguro indisponível.');return crypto.randomUUID();}
 function timestamp(t,now=MAX_DATE){if(!Number.isSafeInteger(t)||t<0||t>Math.min(now,MAX_DATE))fail();return t;}
 function maybeTime(t,now){return t===null?null:timestamp(t,now);}
 function dateOnly(v){if(v===null)return null;if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))fail();const d=new Date(v+'T00:00:00.000Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==v)fail();return v;}
 function conviction(v){if(v!==null&&(!Number.isInteger(v)||v<0||v>100))fail();return v;}
 function bool(v){if(typeof v!=='boolean')fail();return v;}
 function choice(v,values){if(!values.includes(v))fail();return v;}
 function rows(v,max=MAX_ENTRIES){if(!Array.isArray(v)||v.length>max||Object.keys(v).length!==v.length)fail();for(let i=0;i<v.length;i++)if(!own(v,i))fail();return v;}
 function unique(v){if(new Set(v).size!==v.length)fail();return v;}
 function link(v){if(v===null)return null;shape(v,['page','recordId','occurrenceId']);return {page:choice(v.page,ACTIONS),recordId:text(v.recordId,160,true),occurrenceId:v.occurrenceId===null?null:text(v.occurrenceId,160,true)};}
 // Copia somente os identificadores da interface para o domínio privado.
 function actionLink(v){if(v===null)return null;if(!v||typeof v!=='object'||Object.keys(v).length!==3||['page','recordId','occurrenceId'].some(k=>!own(v,k)))fail();return link({page:v.page,recordId:v.recordId,occurrenceId:v.occurrenceId});}
 // A ficha guarda só referências estáveis; nunca textos ou cópias das ferramentas.
 function toolLink(v){
  shape(v,['tool','containerId','itemId']);
  const tool=choice(v.tool,TOOLS),containerId=text(v.containerId,160,true),itemId=v.itemId===null?null:text(v.itemId,160,true);
  if(tool==='Mapeadora'&&itemId!==null)fail();return {tool,containerId,itemId};
 }
 function toolKey(v){const x=toolLink(v);return JSON.stringify([x.tool,x.containerId,x.itemId]);}
 function projectTools({decks=[],maps=[],grades=[]}={}){
  const out=[],seen=new Set();
  function add(tool,containerId,itemId,label){
   try{const ref=toolLink({tool,containerId,itemId}),key=toolKey(ref);if(!seen.has(key)){seen.add(key);out.push({ref,label:String(label).slice(0,180)});}}catch{}
  }
  for(const d of decks){add('Memorizadora',d.id,null,'Baralho · '+d.name);for(const c of d.cards||[])add('Memorizadora',d.id,c.id,d.name+' · '+String(c.front).slice(0,85));}
  for(const m of maps)add('Mapeadora',m.id,null,m.name);
  for(const g of grades){add('Periodizadora',g.id,null,'Grade · '+g.name);for(const x of g.slots||[])add('Periodizadora',g.id,x.id,g.name+' · '+x.name);}
  return out;
 }
 function setToolLink(domain,cardId,raw,enabled,now=Date.now()){
  const card=domain.cards.find(c=>c.id===cardId);if(!card)throw Error('Ficha indisponível.');
  const ref=toolLink(raw),key=toolKey(ref),old=card.toolLinks||[];
  if(enabled&&old.some(x=>toolKey(x)===key))return;
  if(enabled&&old.length>=100)throw Error('Limite de 100 vínculos por ficha.');
  if(!enabled&&!old.some(x=>toolKey(x)===key))return;
  card.toolLinks=enabled?[...old,ref]:old.filter(x=>toolKey(x)!==key);
  card.updatedAt=timestamp(now);
 }
 function originAnswer(v){shape(v,['state','text']);const state=choice(v.state,['unanswered','unknown','answered']),answer=text(v.text);if(state==='answered'?!answer.trim():answer!=='')fail();return {state,text:answer};}
 function origin(v){shape(v,ORIGIN_KEYS);return Object.fromEntries(ORIGIN_KEYS.map(k=>[k,originAnswer(v[k])]));}
 const LEADS=Object.freeze([0,5,10,15,30,60]);
 function preference(v){shape(v,['showPrivateTitles','localAnalytics','reminders',...(own(v,'reminderLead')?['reminderLead']:[])]);const out={showPrivateTitles:bool(v.showPrivateTitles),localAnalytics:bool(v.localAnalytics),reminders:bool(v.reminders)};if(own(v,'reminderLead'))out.reminderLead=choice(v.reminderLead,LEADS);return out;}
 function updatePrivatePreferences(domain,patch){const next=preference({...domain.preferences,...patch});domain.preferences=next;return next;}
 function resetPrivatePreferences(domain){domain.preferences=defaultPreferences();return domain.preferences;}
 const normalizedTag=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('pt-BR');
 function tagName(v){const name=text(v,60,true).trim().replace(/\s+/g,' ');if(!name||/[\u0000-\u001f\u007f]/.test(name))fail();return name;}
 function listTags(domain){return [...(domain.privateTags||[])].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{sensitivity:'base'})||a.id.localeCompare(b.id));}
 function saveTag(domain,id,name){
  const clean=tagName(name),tags=domain.privateTags||[];
  if(tags.some(t=>t.id!==id&&normalizedTag(t.name)===normalizedTag(clean)))throw Error('Já existe uma etiqueta com esse nome.');
  if(id){const t=tags.find(x=>x.id===id);if(!t)throw Error('Etiqueta indisponível.');t.name=clean;return id;}
  if(tags.length>=200)throw Error('Limite de 200 etiquetas privadas.');
  const tag={id:newId(),name:clean};domain.privateTags=[...tags,tag];return tag.id;
 }
 function removeTag(domain,id,now=Date.now()){
  if(!domain.privateTags?.some(t=>t.id===id))throw Error('Etiqueta indisponível.');
  timestamp(now);domain.privateTags=domain.privateTags.filter(t=>t.id!==id);
  for(const c of domain.cards)if(c.tagIds.includes(id)){c.tagIds=c.tagIds.filter(x=>x!==id);c.updatedAt=Math.max(c.updatedAt,now);}
 }
 function setCardTags(domain,cardId,selected,now=Date.now()){
  const c=domain.cards.find(x=>x.id===cardId);if(!c)throw Error('Ficha indisponível.');
  const allowed=new Set([...(domain.privateTags||[]).map(x=>x.id),...c.tagIds]);
  const ids=unique(rows(selected,100).map(x=>{if(!allowed.has(x))throw Error('Etiqueta indisponível.');return text(x,160,true);}));
  timestamp(now);if(JSON.stringify(c.tagIds)!==JSON.stringify(ids)){c.tagIds=ids;c.updatedAt=Math.max(c.updatedAt,now);}
 }
 function tagMatches(card,tagId){return tagId==='@untagged'?card.tagIds.length===0:!tagId||card.tagIds.includes(tagId);}
 function searchTags(domain,query=''){const q=normalizedTag(String(query));return listTags(domain).filter(t=>normalizedTag(t.name).includes(q));}
 function defaultPreferences(){return {showPrivateTitles:false,localAnalytics:false,reminders:false};}
 function empty(){return {version:VERSION,cards:[],preferences:defaultPreferences()};}
 function createCard(now=Date.now()){timestamp(now);return {id:newId(),title:'Nova crença',phrase:'',context:'',emotions:'',consequences:'',conviction:null,createdAt:now,updatedAt:now,archivedAt:null,tagIds:[],origin:Object.fromEntries(ORIGIN_KEYS.map(k=>[k,{state:'unanswered',text:''}])),evidences:[],interpretations:[],experiences:[],sessions:[],reviews:[]};}
 function createEvidence(now=Date.now()){timestamp(now);return {id:newId(),recordedAt:now,factDate:null,fact:'',place:'',behavior:'',conditions:'',link:null};}
 // The library is a projection of the authenticated domain, never a second store.
 function listCards(domain,{query='',status='all',sort='newest',tagId=''}={}){
  const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const words=normalize(query).trim().split(/\s+/).filter(Boolean);
  const cards=domain.cards.filter(c=>{
   if(status==='active'&&c.archivedAt!==null||status==='archived'&&c.archivedAt===null||!tagMatches(c,tagId))return false;
   const searchable=normalize([c.title,c.phrase,c.context,c.consequences,...(domain.privateTags||[]).filter(t=>c.tagIds.includes(t.id)).map(t=>t.name)].join(' '));
   return words.every(w=>searchable.includes(w));
  });
  return cards.sort((a,b)=>{
   if(sort==='alphabetical')return a.title.localeCompare(b.title,'pt-BR',{sensitivity:'base'})||a.id.localeCompare(b.id);
   return (sort==='oldest'?1:-1)*(a.updatedAt-b.updatedAt)||a.id.localeCompare(b.id);
  });
 }
 function listEvidence(domain,{query='',cardId='',sort='newest',tagId=''}={}){
  const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const words=normalize(query).trim().split(/\s+/).filter(Boolean);
  const found=[];
  for(const c of domain.cards){
   if(cardId&&c.id!==cardId||!tagMatches(c,tagId))continue;
   for(const e of c.evidences){
    const searchable=normalize([c.title,c.phrase,e.fact,e.factDate,e.place,e.behavior,e.conditions,...(domain.privateTags||[]).filter(t=>c.tagIds.includes(t.id)).map(t=>t.name)].join(' '));
    if(words.every(w=>searchable.includes(w)))found.push({cardId:c.id,title:c.title,archived:c.archivedAt!==null,evidence:e});
   }
  }
  const order=sort==='oldest'?1:-1;
  return found.sort((a,b)=>order*(a.evidence.recordedAt-b.evidence.recordedAt)||a.evidence.id.localeCompare(b.evidence.id));
 }
 function copyEvidence(domain,sourceId,evidenceId,targetId,now=Date.now()){
  timestamp(now);const source=domain.cards.find(c=>c.id===sourceId),target=domain.cards.find(c=>c.id===targetId);
  const e=source?.evidences.find(x=>x.id===evidenceId);
  if(!e||!target||source===target||target.archivedAt!==null)throw Error('Selecione outra ficha ativa como destino.');
  const fields=['fact','factDate','place','behavior','conditions'];
  if(target.evidences.some(x=>fields.every(k=>x[k]===e[k])))throw Error('Esta evidência já existe na ficha de destino.');
  const copy=createEvidence(now);for(const key of fields)copy[key]=e[key];
  // A copy has its own ID and timestamp; any external action link is not duplicated.
  target.evidences.push(copy);target.updatedAt=now;return copy.id;
 }
 function removeEvidence(domain,cardId,evidenceId,now=Date.now()){
  timestamp(now);const card=domain.cards.find(c=>c.id===cardId);
  if(!card||!card.evidences.some(e=>e.id===evidenceId))throw Error('Evidência indisponível.');
  card.evidences=card.evidences.filter(e=>e.id!==evidenceId);card.updatedAt=now;
 }
 // A reinterpretação é aditiva: não altera a crença, as evidências ou a versão anterior.
 function appendInterpretation(domain,cardId,description,note='',now=Date.now()){
  timestamp(now);const card=domain.cards.find(c=>c.id===cardId);
  if(!card)throw Error('Ficha indisponível.');
  if(typeof description!=='string'||!description.trim())throw Error('Escreva uma descrição contextualizada.');
  description=text(description.trim(),4000,true);note=text(note,4000).trim();
  const previous=card.interpretations.at(-1);
  if(previous&&previous.description===description&&(previous.note||'')===note)return {id:previous.id,created:false};
  if(now<card.updatedAt)throw Error('O horário atual é anterior à última atualização da ficha.');
  if(card.interpretations.length>=MAX_ENTRIES)throw Error('Limite de versões desta ficha atingido.');
  const entry={id:newId(),recordedAt:now,description,previousId:previous?.id??null};
  // Extensão opcional do registro v1. Backups anteriores sem observações
  // permanecem válidos; não inserir um campo novo em versões antigas.
  if(note)entry.note=note;
  card.interpretations.push(entry);card.updatedAt=now;return {id:entry.id,created:true};
 }
 function createSession(type='reflection',timed=false){return {id:newId(),xpToken:newId(),type:choice(type,['reflection','review']),timed:bool(timed),status:'draft',startedAt:null,activeSince:null,pausedAt:null,completedAt:null,cancelledAt:null,intervals:[]};}
 function session(v,now){
  shape(v,['id','xpToken','type','timed','status','startedAt','activeSince','pausedAt','completedAt','cancelledAt','intervals']);
  const s={id:uid(v.id),xpToken:uid(v.xpToken),type:choice(v.type,['reflection','review']),timed:bool(v.timed),status:choice(v.status,['draft','running','paused','completed','cancelled']),startedAt:maybeTime(v.startedAt,now),activeSince:maybeTime(v.activeSince,now),pausedAt:maybeTime(v.pausedAt,now),completedAt:maybeTime(v.completedAt,now),cancelledAt:maybeTime(v.cancelledAt,now),intervals:rows(v.intervals).map(i=>{shape(i,['start','end']);const start=timestamp(i.start,now),end=timestamp(i.end,now);if(end<=start)fail();return {start,end};})};
  const {status,startedAt,activeSince,pausedAt,completedAt,cancelledAt,intervals,timed}=s;
  if(s.id===s.xpToken||(!timed&&(activeSince!==null||intervals.length)))fail();
  if((status==='completed')!==(completedAt!==null)||(status==='cancelled')!==(cancelledAt!==null)||(status==='paused')!==(pausedAt!==null)||(status==='running'&&timed)!==(activeSince!==null))fail();
  if(status==='draft'&&(startedAt!==null||intervals.length))fail();
  if(['running','paused'].includes(status)&&startedAt===null)fail();
  if(timed&&status==='completed'&&startedAt===null)fail();
  if(startedAt===null&&(activeSince!==null||pausedAt!==null||intervals.length))fail();
  const end=completedAt??cancelledAt??pausedAt??activeSince??now;
  if(startedAt!==null&&end<startedAt)fail();
  let last=startedAt??0;
  for(const i of intervals){if(i.start<last||i.end>end)fail();last=i.end;}
  return s;
 }
 function transition(raw,kind,at=Date.now()){
  timestamp(at);const s=session(raw,at);const finishSegment=()=>{if(s.activeSince!==null){if(at<s.activeSince)fail();if(at>s.activeSince)s.intervals.push({start:s.activeSince,end:at});s.activeSince=null;}};
  if(kind==='start'){
   if(!['draft','paused'].includes(s.status))fail();
   if(s.pausedAt!==null&&at<s.pausedAt)fail();
   s.startedAt=s.startedAt??at;s.activeSince=s.timed?at:null;s.pausedAt=null;s.status='running';
  }else if(kind==='pause'){
   if(s.status!=='running')fail();finishSegment();s.pausedAt=at;s.status='paused';
  }else if(kind==='complete'||kind==='cancel'){
   if(!['draft','running','paused'].includes(s.status)||(kind==='complete'&&s.timed&&s.status==='draft'))fail();
   if(s.pausedAt!==null&&at<s.pausedAt)fail();
   finishSegment();s.pausedAt=null;s.status=kind==='complete'?'completed':'cancelled';s[kind==='complete'?'completedAt':'cancelledAt']=at;
  }else fail();
  return session(s,at);
 }
 // A projeção operacional é deliberadamente pequena e não contém texto,
 // etiquetas, convicções, evidências, intervalos ou tokens de XP.
 function localDay(at){const d=new Date(at);return d.getFullYear().toString().padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
 function activeReflection(card){return card.sessions.find(s=>s.status==='running'||s.status==='paused')||null;}
 function changeReflection(domain,cardId,kind,{timed=false,now=Date.now()}={}){
  const card=domain.cards.find(c=>c.id===cardId);if(!card||card.archivedAt!==null)throw Error('Ficha indisponível ou arquivada.');
  timestamp(now);if(now<card.updatedAt)throw Error('Horário anterior à última alteração.');
  const active=activeReflection(card);
  if(active&&active.type!=='reflection')throw Error('Há outra sessão em andamento.');
  if(!active&&kind!=='start')throw Error('Não há sessão aberta.');
  if(!active&&card.sessions.length>=MAX_ENTRIES)throw Error('Limite de sessões atingido.');
  const next=transition(active||createSession('reflection',timed),kind,now);
  if(active)card.sessions[card.sessions.indexOf(active)]=next;else card.sessions.push(next);
  card.updatedAt=now;return next.id;
 }
 function orbitalIndex(domain,envelope){
  const items=[...domain.cards].sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id)).map(c=>{
   const active=activeReflection(c),latest=[...c.sessions].reverse().filter(x=>x.status==='completed'||x.status==='cancelled').sort((a,b)=>(b.completedAt??b.cancelledAt)-(a.completedAt??a.cancelledAt))[0];
   const review=[...c.reviews].reverse().sort((a,b)=>b.recordedAt-a.recordedAt)[0];
   const due=c.archivedAt===null?review?.nextAt??null:null;
   const status=active?active.status:c.archivedAt!==null?'inactive':due!==null?'pending':latest?.status==='completed'?'done':'pending';
   return {id:c.id,status,day:localDay(active?.startedAt??(c.archivedAt??(latest?.completedAt??latest?.cancelledAt??c.createdAt))),due};
  });
  return {version:1,iv:envelope.iv,reminders:domain.preferences.reminders,items,...(own(domain.preferences,'reminderLead')?{reminderLead:domain.preferences.reminderLead}:{})};
 }
 function validateOrbitalIndex(raw,envelope){
  if(raw==null||!envelope)return null;
  try{
   shape(raw,['version','iv','reminders','items',...(own(raw,'reminderLead')?['reminderLead']:[])]);if(raw.version!==1||raw.iv!==envelope.iv||typeof raw.iv!=='string')fail();
   const items=rows(raw.items,MAX_CARDS).map(v=>{
    shape(v,['id','status','day','due']);const status=choice(v.status,['running','paused','inactive','pending','done']),date=dateOnly(v.day);
    if(!date)fail();const due=maybeTime(v.due,MAX_DATE);if(due!==null&&status!=='pending'&&status!=='running'&&status!=='paused')fail();
    return {id:uid(v.id),status,day:date,due};
   });
   unique(items.map(x=>x.id));return {version:1,iv:raw.iv,reminders:bool(raw.reminders),items,...(own(raw,'reminderLead')?{reminderLead:choice(raw.reminderLead,LEADS)}:{})};
  }catch{return null;}
 }
 // Classificação recomputada no relógio atual: não gravar atraso no cofre.
 function orbitalRows(index,now=Date.now()){
  if(!index)return [];
  return index.items.map((x,i)=>{
   const active=x.status==='running'||x.status==='paused',planned=!active&&x.status==='pending'&&x.due!==null;
   const status=planned&&x.due<now?'late':x.status,date=active?localDay(now):planned?localDay(x.due):x.day;
   return {id:x.id,page:'Ressignificar',name:'Reflexão privada '+(i+1),tagIds:[],date,statusDate:date,privateStatus:status,privateDue:planned?x.due:null,detail:active?'Sessão privada '+(status==='paused'?'pausada':'em andamento'):planned?'Revisão programada':status==='done'?'Sessão concluída':status==='inactive'?'Ficha arquivada':'Ficha privada pendente',planned};
  });
 }
 function evidence(v,now){shape(v,['id','recordedAt','factDate','fact','place','behavior','conditions','link']);return {id:uid(v.id),recordedAt:timestamp(v.recordedAt,now),factDate:dateOnly(v.factDate),fact:text(v.fact),place:text(v.place),behavior:text(v.behavior),conditions:text(v.conditions),link:link(v.link)};}
 function interpretation(v,now){
  const keys=['id','recordedAt','description','previousId'];const hasNote=!!v&&own(v,'note');shape(v,hasNote?[...keys,'note']:keys);
  const result={id:uid(v.id),recordedAt:timestamp(v.recordedAt,now),description:text(v.description),previousId:v.previousId===null?null:uid(v.previousId)};
  if(hasNote)result.note=text(v.note);return result;
 }
 function experience(v,now){
  const keys=['id','recordedAt','description','link','observedAt','result'],hasDate=!!v&&own(v,'reviewDate');
  shape(v,hasDate?[...keys,'reviewDate']:keys);const recordedAt=timestamp(v.recordedAt,now),observedAt=maybeTime(v.observedAt,now);
  if(observedAt!==null&&observedAt<recordedAt)fail();
  const entry={id:uid(v.id),recordedAt,description:text(v.description),link:link(v.link),observedAt,result:text(v.result)};
  if(hasDate)entry.reviewDate=dateOnly(v.reviewDate);return entry;
 }
 function saveExperience(domain,cardId,id,values,now=Date.now()){
  timestamp(now);const card=domain.cards.find(c=>c.id===cardId);
  if(!card)throw Error('Ficha indisponível.');
  if(now<card.updatedAt)throw Error('O horário atual é anterior à última atualização da ficha.');
  const prior=id?card.experiences.find(e=>e.id===id):null;
  if(id&&!prior)throw Error('Experiência indisponível.');
  if(!prior&&card.experiences.length>=MAX_ENTRIES)throw Error('Limite de experiências atingido.');
  const description=text(values.description,4000,true).trim(),result=text(values.result??'').trim(),related=link(values.link??null),reviewDate=dateOnly(values.reviewDate??null);
  const entry={id:prior?.id??newId(),recordedAt:prior?.recordedAt??now,description,link:related,observedAt:result?(prior?.result===result?prior.observedAt??now:now):null,result};
  if(reviewDate!==null)entry.reviewDate=reviewDate;
  const validated=experience(entry,now);
  if(prior)card.experiences[card.experiences.indexOf(prior)]=validated;else card.experiences.push(validated);
  card.updatedAt=now;return validated.id;
 }
 function removeExperience(domain,cardId,id,now=Date.now()){
  timestamp(now);const card=domain.cards.find(c=>c.id===cardId);
  if(!card||!card.experiences.some(e=>e.id===id))throw Error('Experiência indisponível.');
  if(now<card.updatedAt)throw Error('O horário atual é anterior à última atualização da ficha.');
  card.experiences=card.experiences.filter(e=>e.id!==id);card.updatedAt=now;
 }
 function review(v,now){shape(v,['id','sessionId','recordedAt','description','before','after','nextAt']);const recordedAt=timestamp(v.recordedAt,now),nextAt=maybeTime(v.nextAt,MAX_DATE);if(nextAt!==null&&nextAt<recordedAt)fail();return {id:uid(v.id),sessionId:uid(v.sessionId),recordedAt,description:text(v.description),before:conviction(v.before),after:conviction(v.after),nextAt};}
 // Uma revisão é uma sessão concluída sem duração conhecida: um único token,
 // um único instante de registro. Corrigir texto não recria a sessão.
 function saveReview(domain,cardId,id,values,now=Date.now()){
  timestamp(now);const card=domain.cards.find(c=>c.id===cardId);
  if(!card)throw Error('Ficha indisponível.');
  if(now<card.updatedAt)throw Error('O horário atual é anterior à última atualização da ficha.');
  const prior=id?card.reviews.find(x=>x.id===id):null;
  if(id&&!prior)throw Error('Revisão indisponível.');
  if(!prior&&(card.reviews.length>=MAX_ENTRIES||card.sessions.length>=MAX_ENTRIES))throw Error('Limite de revisões ou sessões atingido.');
  const description=text(values.description,4000,true).trim(),before=conviction(values.before??null),after=conviction(values.after??null),nextAt=maybeTime(values.nextAt??null,MAX_DATE);
  if(nextAt!==null&&nextAt<now&&nextAt!==prior?.nextAt)throw Error('Escolha uma próxima revisão no futuro ou deixe vazia.');
  if(prior){
   const updated=review({...prior,description,before,after,nextAt},now);
   if(prior.description===description&&prior.before===before&&prior.after===after&&prior.nextAt===nextAt)return prior.id;
   card.reviews[card.reviews.indexOf(prior)]=updated;card.updatedAt=now;return prior.id;
  }
  const completed=transition(createSession('review',false),'complete',now);
  const entry=review({id:newId(),sessionId:completed.id,recordedAt:now,description,before,after,nextAt},now);
  card.sessions.push(completed);card.reviews.push(entry);card.updatedAt=now;return entry.id;
 }
 function removeReview(domain,cardId,id,now=Date.now()){
  timestamp(now);const card=domain.cards.find(c=>c.id===cardId),entry=card?.reviews.find(x=>x.id===id);
  if(!entry||!card.sessions.some(x=>x.id===entry.sessionId&&x.type==='review'&&x.status==='completed'))throw Error('Revisão indisponível.');
  if(now<card.updatedAt)throw Error('O horário atual é anterior à última atualização da ficha.');
  card.reviews=card.reviews.filter(x=>x.id!==id);card.sessions=card.sessions.filter(x=>x.id!==entry.sessionId);card.updatedAt=now;
 }
 function validate(raw,{now=Date.now()}={}){
  timestamp(now);shape(raw,['version','cards','preferences',...(own(raw,'privateTags')?['privateTags']:[])]);if(raw.version!==VERSION)fail();
  const ids=new Set();const add=id=>{uid(id);if(ids.has(id))fail();ids.add(id);return id;};
  const cards=rows(raw.cards,MAX_CARDS).map(v=>{
   shape(v,['id','title','phrase','context','emotions','consequences','conviction','createdAt','updatedAt','archivedAt','tagIds','origin','evidences','interpretations','experiences','sessions','reviews',...(own(v,'toolLinks')?['toolLinks']:[])]);
   const createdAt=timestamp(v.createdAt,now),updatedAt=timestamp(v.updatedAt,now),archivedAt=maybeTime(v.archivedAt,now);
   if(updatedAt<createdAt||archivedAt!==null&&(archivedAt<createdAt||archivedAt>updatedAt))fail();
   const data={id:add(v.id),title:text(v.title,120,true),phrase:text(v.phrase,1000),context:text(v.context),emotions:text(v.emotions),consequences:text(v.consequences),conviction:conviction(v.conviction),createdAt,updatedAt,archivedAt,tagIds:unique(rows(v.tagIds,100).map(x=>text(x,160,true))),origin:origin(v.origin),evidences:rows(v.evidences).map(e=>evidence(e,now)),interpretations:rows(v.interpretations).map(e=>interpretation(e,now)),experiences:rows(v.experiences).map(e=>experience(e,now)),sessions:rows(v.sessions).map(e=>session(e,now)),reviews:rows(v.reviews).map(e=>review(e,now))};
   if(own(v,'toolLinks')){data.toolLinks=rows(v.toolLinks,100).map(toolLink);unique(data.toolLinks.map(toolKey));}
   const within=t=>t===null||t>=createdAt&&t<=updatedAt;
   const versions=new Set();let lastVersionAt=createdAt;
   for(const x of data.interpretations){add(x.id);if(!within(x.recordedAt)||x.recordedAt<lastVersionAt||x.previousId!==null&&!versions.has(x.previousId))fail();versions.add(x.id);lastVersionAt=x.recordedAt;}
   for(const x of [...data.evidences,...data.experiences]){add(x.id);if(!within(x.recordedAt)||own(x,'observedAt')&&!within(x.observedAt))fail();}
   const ss=new Map();
   for(const x of data.sessions){add(x.id);add(x.xpToken);for(const t of [x.startedAt,x.activeSince,x.pausedAt,x.completedAt,x.cancelledAt,...x.intervals.flatMap(i=>[i.start,i.end])])if(!within(t))fail();ss.set(x.id,x);}
   if(data.sessions.filter(s=>s.status==='running'||s.status==='paused').length>1)fail();
   const reviewed=new Set();
   for(const x of data.reviews){add(x.id);const s=ss.get(x.sessionId);if(!within(x.recordedAt)||!s||s.type!=='review'||s.status!=='completed'||s.completedAt!==x.recordedAt||reviewed.has(s.id))fail();reviewed.add(s.id);}
   if(data.sessions.some(s=>s.type==='review'&&s.status==='completed'&&!reviewed.has(s.id)))fail();
   return data;
  });
  const value={version:VERSION,cards,preferences:preference(raw.preferences)};
  if(own(raw,'privateTags')){value.privateTags=rows(raw.privateTags,200).map(t=>{shape(t,['id','name']);const name=tagName(t.name);if(t.name!==name)fail();return {id:add(t.id),name};});unique(value.privateTags.map(t=>normalizedTag(t.name)));}
  if(new TextEncoder().encode(JSON.stringify(value)).byteLength>MAX_BYTES)throw Error('Limite de conteúdo privado excedido.');
  return value;
 }
 return Object.freeze({VERSION,MAX_BYTES,MAX_CARDS,ACTIONS:Object.freeze([...ACTIONS]),TOOLS:Object.freeze([...TOOLS]),toolLink,toolKey,projectTools,setToolLink,LEADS,defaultPreferences,updatePrivatePreferences,resetPrivatePreferences,listTags,searchTags,saveTag,removeTag,setCardTags,empty,createCard,createEvidence,actionLink,listCards,listEvidence,copyEvidence,removeEvidence,appendInterpretation,saveExperience,removeExperience,saveReview,removeReview,createSession,transition,activeReflection,changeReflection,orbitalIndex,validateOrbitalIndex,orbitalRows,validate,dateOnly});
});
