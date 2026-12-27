/* Consulta privada de Ressignificações. DOM descartável, sem armazenamento. */
(function(root){'use strict';
const API=root.OrbitarRessignificarData,Model=root.OrbitarRessignificarModel,Help=root.OrbitarRessignificarHelp;
const TABS=Object.freeze([['overview','Panorama','dataPanorama'],['cards','Crenças','dataCards'],['origins','Origens','dataOrigins'],['evidence','Evidências','dataEvidence'],['evolution','Evolução','dataEvolution'],['experiences','Experiências','dataExperience'],['reviews','Revisões','dataReviews']]);
const node=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;if(parent)parent.append(n);return n;};
const button=(parent,label,fn,cls='')=>{const b=node('button',label,parent,cls);b.type='button';b.addEventListener('click',fn);return b;};
const select=(parent,label,options,value,change)=>{const box=node('label',label,parent,'rs-data-select'),s=node('select',null,box);s.setAttribute('aria-label',label);for(const [id,text] of options){const o=node('option',text,s);o.value=id;}s.value=value;s.addEventListener('change',()=>change(s.value));return s;};
const states={answered:'Respondida',unknown:'Não sei',unanswered:'Não respondida'};
const periods=[['0','Todas as datas'],['7','Últimos 7 dias'],['30','Últimos 30 dias'],['90','Últimos 90 dias'],['365','Últimos 365 dias']];
function mount(panel,{bridge=null,formatDate=t=>new Date(t).toLocaleString('pt-BR'),formatDay=t=>String(t),duration=t=>String(t),openCard=()=>{},openAction=()=>{},onPrint=()=>{},onReopen=()=>{},clock=()=>Date.now()}={}){
 panel.classList.add('rs-intro','rs-data-page');
 const content=node('div',null,panel,'rs-data-content'),helpHost=node('div',null,panel,'rs-guide-host'),guide=Help.createGuide(panel,helpHost);
 let tab='overview',status='all',tag='',days=0,cardId='',evolutionMode='reviews',overviewMode='summary',statsMode='activity',page=0,disposed=false,busy=false,message='',resizePending=false;
 const clearState=()=>{tab='overview';status='all';tag='';days=0;cardId='';evolutionMode='reviews';overviewMode='summary';statsMode='activity';page=0;message='';};
 function lock(){bridge?.lock();clearState();busy=false;guide.close();content.replaceChildren();if(!disposed)draw();}
 function dispose(){if(disposed)return;disposed=true;bridge?.lock();clearState();guide.destroy();root.removeEventListener?.('resize',resize);panel.removeEventListener?.('reportprint',draw);panel.refreshRecords=()=>{};content.replaceChildren();node('p','Cofre bloqueado. Reabra a consulta para acessar os dados privados.',content);button(content,'Reabrir',onReopen);}
 function resize(){if(disposed||resizePending)return;resizePending=true;const run=()=>{resizePending=false;if(!disposed&&!busy&&bridge?.isUnlocked())draw();};if(root.requestAnimationFrame)root.requestAnimationFrame(run);else run();}
 root.addEventListener?.('resize',resize);
 function change(fn){fn();page=0;draw();}
 async function authorize(value){
  if(busy||disposed||!bridge?.isUnlocked())return;
  if(value&&root.confirm&&!root.confirm('Autorizar indicadores privados calculados apenas neste dispositivo? Nenhum resultado ou texto será enviado à IA ou a eventos analíticos gerais.'))return;
  busy=true;message='Salvando preferência…';draw();
  try{await bridge.update(d=>{Model.updatePrivatePreferences(d,{localAnalytics:value});});if(!disposed)message='';}
  catch{if(!disposed)message='Não foi possível salvar a preferência de análise.';}
  finally{busy=false;if(!disposed)draw();}
 }
 const date=t=>t==null?'—':formatDate(t);
 const day=t=>t==null?'—':formatDay(t);
 const score=n=>n==null?'Não informado':n+'%';
 const percent=n=>n==null?'—':new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:1}).format(n);
 const signed=(n,fmt=String)=>n===0?fmt(0):(n>0?'+':'−')+fmt(Math.abs(n));
 const spanDays=w=>w?day(w.start)+' — '+day(w.end):'Sem registros';
 function locked(){
  node('h3','Consulta privada',content);
  if(!bridge){node('p','Nenhum cofre de Ressignificar disponível neste arquivo.',content);button(content,'Ressignificar',openAction);return;}
  node('p','Informe o PIN ou a senha de Ressignificar para consultar o histórico. Nenhum dado privado é incluído enquanto o cofre estiver bloqueado.',content);
  const form=node('form',null,content,'rs-data-login actions'),pass=node('input',null,form,'rs-data-pin');
  pass.type='password';pass.placeholder='PIN';pass.setAttribute('aria-label','PIN ou senha de Ressignificar');pass.required=true;pass.maxLength=256;pass.autocomplete='current-password';pass.disabled=busy;
  pass.addEventListener('input',()=>pass.classList.toggle('rs-data-pin',/^[0-9]{0,4}$/.test(pass.value)));
  const submit=node('button','Desbloquear',form);submit.type='submit';submit.disabled=busy;
  form.addEventListener('submit',async e=>{e.preventDefault();if(busy||disposed||!pass.value)return;let secret=pass.value;pass.value='';busy=true;message='Desbloqueando…';draw();try{await bridge.unlock(secret);if(!disposed)message='';}catch{if(!disposed)message='Não foi possível desbloquear. Verifique o PIN ou a senha.';}finally{secret='';busy=false;if(!disposed)draw();}});
  if(message)node('p',message,content,'rs-data-message').setAttribute('role','status');
 }
 function draw(){
  if(disposed)return;
  guide.close();content.replaceChildren();
  let domain=null;const printing=panel.dataset.printAll==='true';
  if(bridge?.isUnlocked()){try{domain=bridge.snapshot();}catch{bridge.lock();clearState();message='O cofre foi bloqueado por alteração dos dados. Reabra o Orbitar.';}}
  content.classList.toggle('orbitar-password-panel',!domain&&!printing);
  if(!domain){if(printing)node('p','Cofre bloqueado. Nenhum dado privado incluído.',content);else locked();return;}
  // Redaction happens before any printable DOM is created.
  const data=API.report(domain,{status,tag,days,now:clock(),showTitles:!printing,redact:printing});
  const active=TABS.find(x=>x[0]===tab);
  const allowed=domain.preferences.localAnalytics===true;
  if(!allowed&&evolutionMode==='stats')evolutionMode='reviews';
  if(!printing){
   const top=node('div',null,content,'rs-data-top actions');node('span','Cofre desbloqueado',top,'rs-data-unlocked');
   button(top,'Bloquear',lock);const printGroup=node('span',null,top,'rs-control-pair');
   button(printGroup,'Imprimir',()=>{if(root.confirm&&!root.confirm('Imprimir a consulta atual sem títulos, convicções e outros detalhes privados? Datas, contagens e tipos de registro ainda podem revelar sua rotina.'))return;onPrint();});guide.attach(printGroup,'dataPrint');
   const tabs=node('div',null,content,'rs-data-tabs actions');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Consultas de Ressignificações');
   for(const [id,label] of TABS){const b=button(tabs,label,()=>change(()=>{tab=id;}),id===tab?'active':'');b.setAttribute('aria-pressed',String(id===tab));}
   const filters=node('div',null,content,'rs-data-filters');
   select(filters,'Situação',[['all','Todas'],['active','Ativas'],['archived','Arquivadas']],status,x=>change(()=>{status=x;cardId='';}));
   select(filters,'Etiquetas',[['','Todas'],['@untagged','Sem etiquetas'],...Model.listTags(domain).map(t=>[t.id,t.name])],tag,x=>change(()=>{tag=x;cardId='';}));
   select(filters,'Período',periods,String(days),x=>change(()=>{days=Number(x);}));
   guide.attach(filters,'dataScope','Filtros de consulta');
  }
  const row=node('div',null,content,'rs-data-heading');node('h3',active[1],row);if(!printing)guide.attach(row,active[2]);
  if(printing)node('p','Recorte: '+(status==='active'?'fichas ativas':status==='archived'?'fichas arquivadas':'todas as fichas')+' · '+(days?day(data.range.start)+' — '+day(data.range.end):'Todas as datas')+(tag?' · etiqueta privada selecionada':'')+'. Relatório genérico: títulos, etiquetas, convicções e datas privadas dos fatos foram omitidos.',content,'rs-data-note');
  const output=node('div',null,content,'rs-data-output');
  // No text of a belief/evidence/review is ever inserted into the report.
  const cardCell=(parent,x)=>{if(printing)node('span',x.name,parent);else button(parent,x.name,()=>openCard(x.cardId),'rs-data-card-link');};
  const table=(headers,items,rowFn,empty='Nenhum registro neste recorte.')=>{
   if(!items.length){node('p',empty,output,'rs-data-empty');return;}
   const wrap=node('div',null,output,'rs-data-table-wrap'),tbl=node('table',null,wrap,'rs-data-table'),thead=node('thead',null,tbl),tr=node('tr',null,thead);for(const h of headers)node('th',h,tr).setAttribute('scope','col');
   const tbody=node('tbody',null,tbl),pager=node('div',null,output,'rs-data-pager actions');
   let cap=printing?items.length:((root.innerHeight||900)<670?3:5);
   function rows(){
    const pages=Math.max(1,Math.ceil(items.length/cap));if(!printing)page=Math.max(0,Math.min(page,pages-1));tbody.replaceChildren();
    for(const x of (printing?items:items.slice(page*cap,page*cap+cap))){const r=node('tr',null,tbody);const td=(v,cls)=>node('td',v,r,cls);rowFn(x,td);}
    pager.replaceChildren();pager.hidden=printing||pages<=1;
    if(!pager.hidden){button(pager,'Anterior',()=>{page--;rows();}).disabled=page===0;node('span',(page+1)+' / '+pages,pager).setAttribute('role','status');button(pager,'Próximo',()=>{page++;rows();}).disabled=page>=pages-1;}
   }
   rows();
   // Fit the actual table and pager within the useful workspace, without
   // truncating a record. At least one row remains accessible.
   if(!printing){
    const workspace=panel.closest?.('#workspace'),bottom=workspace?.getBoundingClientRect?.().bottom;
    if(Number.isFinite(bottom)&&bottom>0){const anchor=page*cap;while(cap>1&&output.getBoundingClientRect?.().bottom>bottom-34){cap--;page=Math.floor(anchor/cap);rows();}}
   }
  };
  function metricGrid(items){
   const grid=node('div',null,output,'rs-data-metrics');
   for(const [label,value,detail] of items){const cell=node('div',null,grid,'rs-data-metric');node('span',label,cell);node('strong',value,cell);if(detail)node('small',detail,cell);}return grid;
  }
  if(tab==='overview'){
   if(!printing){
    const modes=node('div',null,output,'rs-data-subtabs actions');
    for(const [id,label] of [['summary','Resumo'],['indicators','Indicadores']]){
     const b=button(modes,label,()=>change(()=>{overviewMode=id;}),id===overviewMode?'active':'');b.setAttribute('aria-pressed',String(overviewMode===id));
    }
    guide.attach(modes,'dataStats');
   }
   if(overviewMode==='indicators'){
    if(!allowed){
     node('p','Indicadores privados desativados.',output,'rs-data-empty');
     if(!printing){node('p','Autorize para consultar estatísticas locais da área privada, sem incluir os dados na análise geral.',output,'rs-data-note');const bar=node('div',null,output,'actions');button(bar,'Autorizar',()=>authorize(true)).disabled=busy;if(message)node('p',message,output,'rs-data-message').setAttribute('role','status');}
     return;
    }
    const stats=API.indicators(domain,{status,tag,days,now:data.range.end});
    if(!stats)return;
    if(!printing){
     const control=node('div',null,output,'rs-data-stat-controls actions');
     select(control,'Consulta',[['activity','Atividade'],['rhythm','Ritmo'],['coverage','Percurso'],['comparison','Comparação']],statsMode,x=>change(()=>{statsMode=x;}));
     guide.attach(control,{activity:'dataStatsActivity',rhythm:'dataStatsRhythm',coverage:'dataStatsCoverage',comparison:'dataStatsComparison'}[statsMode]);button(control,'Desativar',()=>authorize(false)).disabled=busy;
     if(message)node('p',message,output,'rs-data-message').setAttribute('role','status');
    }else node('h4',{activity:'Indicadores · Atividade',rhythm:'Indicadores · Ritmo',coverage:'Indicadores · Percurso',comparison:'Indicadores · Comparação'}[statsMode],output);
    if(statsMode==='activity'){
     const a=stats.activity;
     metricGrid([['Dias com sessão',a.distinctDays+' / '+a.calendarDays,'Reflexão ou revisão concluída'],['Frequência observada',percent(a.dayFraction),'Dias do recorte com sessão'],['Tempo registrado',duration(a.timeMs),'União de intervalos no período'],['Mediana por reflexão',a.medianMs===null?'—':duration(Math.round(a.medianMs)),a.observedTimed+' com duração medida · '+a.withoutMeasuredTime+' sem duração medida']]);
     if(a.observedTimed>=4)node('p','50% central das durações individuais: '+duration(Math.round(a.q1Ms))+' a '+duration(Math.round(a.q3Ms))+'.',output,'rs-data-note');
     node('p','Período: '+spanDays(stats.range)+'. Duração integral das reflexões concluídas; frequência não é meta.',output,'rs-data-note');
    }else if(statsMode==='rhythm'){
     if(!stats.rhythm.length){node('p','Nenhum período observável.',output,'rs-data-empty');return;}
     const max=Math.max(1,...stats.rhythm.map(x=>x.completed)),chart=node('div',null,output,'rs-data-rhythm');
     node('strong','Sessões concluídas por bloco de dias',chart);
     const legend=node('div',null,chart,'rs-data-rhythm-legend');node('span','Reflexões',legend,'rs-data-legend-reflection');node('span','Revisões',legend,'rs-data-legend-review');
     for(const x of stats.rhythm){const line=node('div',null,chart,'rs-data-rhythm-row'),label=day(x.start)+(day(x.start)===day(x.end)?'':' — '+day(x.end));node('span',label,line,'rs-data-rhythm-date');const track=node('div',null,line,'rs-data-rhythm-track');track.setAttribute('aria-hidden','true');node('i',null,track,'rs-data-bar-reflection').style.width=(100*x.reflections/max)+'%';node('i',null,track,'rs-data-bar-review').style.width=(100*x.reviews/max)+'%';node('span',x.reflections+' + '+x.reviews+' = '+x.completed,line,'rs-data-rhythm-total');}
     node('p','Blocos civis não sobrepostos. O último pode ser parcial. Somente conclusões efetivamente registradas.',output,'rs-data-note');
    }else if(statsMode==='coverage'){
     const c=stats.coverage,n=c.denominator,o=c.origins;
     const total=n*4;node('p','Origens (estado atual): '+o.answered+' respondidas · '+o.unknown+' não sei · '+o.unanswered+' não respondidas, de '+total+' perguntas.',output,'rs-data-note');
     const values=[['Evidência',c.evidence],['Reinterpretação',c.interpretation],['Experiência planejada',c.experience],['Observação',c.observation],['Revisão',c.review]];
     table(['Fichas com registro no período','Fichas','Proporção'],values,(x,td)=>{td(x[0]);td(x[1]+' / '+n);td(n?percent(x[1]/n):'—');});
     node('p','Cada ficha conta no máximo uma vez por linha. Registros não representam etapas obrigatórias.',output,'rs-data-note');
    }else if(statsMode==='comparison'){
     if(!stats.comparison){node('p','Selecione 7, 30, 90 ou 365 dias para comparar com o período anterior.',output,'rs-data-empty');return;}
     const c=stats.comparison;
     node('p','Atual: '+spanDays(c.current)+' · Anterior: '+spanDays(c.previous)+'. Mesma hora local de corte.',output,'rs-data-note');
     const labels=[['completed','Sessões concluídas'],['evidences','Evidências'],['versions','Reinterpretações'],['planned','Experiências planejadas'],['observed','Observações'],['timeMs','Tempo registrado']];
     table(['Registro','Atual','Anterior','Diferença'],labels,(x,td)=>{const item=c.metrics[x[0]],fmt=x[0]==='timeMs'?duration:String;td(x[1]);td(fmt(item.current));td(fmt(item.previous));td(signed(item.difference,fmt)+(item.relative===null?'':' ('+signed(item.relative,percent)+')'));});
     node('p','Mesmo conjunto atual de fichas e etiquetas. Sem percentual quando o valor anterior é zero; diferenças não avaliam saúde ou desempenho.',output,'rs-data-note');
    }
    return;
   }
   const c=data.counts,grid=node('div',null,output,'rs-data-metrics');
   const metrics=[['Fichas',c.cards,c.active+' ativas · '+c.archived+' arquivadas'],['Sessões concluídas',c.completed,c.reflections+' reflexões · '+c.reviews+' revisões'],['Tempo registrado',duration(c.timeMs),'Sem pausas nem sobreposições'],['Evidências',c.evidences,'Registros no período'],['Reinterpretações',c.versions,'Versões no período'],['Experiências',c.experiences,'Planejamentos no período'],['Observações',c.observations,'Registros no período'],['Revisões programadas',c.scheduled+c.overdue,c.scheduled+' futuras · '+c.overdue+' atrasadas']];
   for(const [label,value,detail] of metrics){const cell=node('div',null,grid,'rs-data-metric');node('span',label,cell);node('strong',value,cell);node('small',detail,cell);}
   node('p','Fichas e revisões programadas representam a situação atual. Contagens de atividades e tempo respeitam o período. Concluir não significa superar uma crença.',output,'rs-data-note');
   if(!c.cards)node('p','Nenhuma ficha corresponde aos filtros selecionados.',output,'rs-data-empty');
  }else if(tab==='cards'){
   table(['Crença','Criada em','Situação','Sessões','Evidências'],data.cards,(x,td)=>{cardCell(td(null),x);td(day(x.createdAt));td(x.archived?'Arquivada':'Ativa');td(x.reflections+x.reviews);td(x.evidences);},'Nenhuma crença neste recorte.');
  }else if(tab==='origins'){
   table(['Crença','Quem?','Idade?','Situação?','Intenção?'],data.origins,(x,td)=>{cardCell(td(null),x);for(const k of ['who','age','situation','intent'])td(states[x.states[k]]);});
   node('p','Estado atual das quatro respostas; os textos não aparecem no relatório.',output,'rs-data-note');
  }else if(tab==='evidence'){
   const headers=printing?['Crença','Registro','Vínculo']:['Crença','Registro','Data do fato','Vínculo'];
   table(headers,data.evidences,(x,td)=>{cardCell(td(null),x);td(date(x.at));if(!printing)td(day(x.factDate));td(x.linked?'Sim':'Não');});
  }else if(tab==='experiences'){
   const headers=printing?['Crença','Planejamento','Observação','Vínculo']:['Crença','Planejamento','Observação','Revisão prevista','Vínculo'];
   table(headers,data.experiences,(x,td)=>{cardCell(td(null),x);td(date(x.recordedAt)+(x.plannedInRange?'':' (fora do período)'));td(date(x.observedAt)+(x.observedAt!=null&&!x.observationInRange?' (fora do período)':''));if(!printing)td(day(x.reviewDate));td(x.linked?'Sim':'Não');});
  }else if(tab==='reviews'){
   table(printing?['Crença','Registro']:['Crença','Registro','Convicção','Próxima revisão'],data.reviews,(x,td)=>{cardCell(td(null),x);td(date(x.at));if(!printing){td(x.before==null&&x.after==null?'Não informada':x.before!=null&&x.after!=null?'Informada':'Parcial');td(date(x.nextAt));}});
  }else if(tab==='evolution'){
   if(!data.cards.some(x=>x.cardId===cardId))cardId='';
   if(!printing){
    const controls=node('div',null,output,'rs-data-evolution-controls actions');
    select(controls,'Crença',[['','Selecione uma crença'],...data.cards.map(c=>[c.cardId,c.name])],cardId,x=>change(()=>{cardId=x;}));
    for(const [id,label] of [['reviews','Convicção'],['versions','Reinterpretações'],...(allowed?[['stats','Estatísticas']]:[])]){const b=button(controls,label,()=>change(()=>{evolutionMode=id;}),id===evolutionMode?'active':'');b.setAttribute('aria-pressed',String(id===evolutionMode));}
   }
   const series=API.evolution(data,cardId);
   if(!series.card){node('p','Selecione uma crença para consultar seu histórico individual.',output,'rs-data-empty');return;}
   if(printing)node('p',series.card.name+' · '+(evolutionMode==='versions'?'Reinterpretações':'Revisões'),output);
   if(evolutionMode==='stats'&&!printing){
    const stats=API.reviewStatistics(domain,data,cardId);
    if(!stats){node('p','Indicadores privados desativados.',output,'rs-data-empty');return;}
    const heading=node('div',null,output,'rs-data-heading');node('strong','Revisões com par de valores',heading);guide.attach(heading,'dataStatsConviction');
    metricGrid([['Pares informados',stats.paired+' / '+stats.total,stats.missing+' sem par completo'],['Valor inferior depois',stats.lower,'Pares com diferença negativa'],['Valor igual',stats.equal,'Sem diferença entre valores'],['Valor superior depois',stats.higher,'Pares com diferença positiva']]);
    node('p',stats.median===null?'Mediana da diferença: disponível com pelo menos três pares completos.':'Mediana da diferença: '+signed(stats.median)+' p.p. (n = '+stats.paired+').',output,'rs-data-note');
    node('p','Somente esta crença; não indica avanço, retrocesso ou efeito terapêutico.',output,'rs-data-note');
   }else if(evolutionMode==='versions'){table(['Versão registrada'],series.versions,(x,td)=>td(date(x.at)),'Nenhuma versão de reinterpretação neste período.');}
   else if(printing){table(['Revisão registrada'],series.reviews,(x,td)=>td(date(x.at)));}
   else{
    node('p','Convicção na ficha: '+score(series.card.conviction)+' · valor atual, sem data histórica associada.',output,'rs-data-note');
    const point=(cell,value)=>{node('span',score(value),cell,'rs-data-value');if(value!==null){const track=node('div',null,cell,'rs-data-point-track');track.setAttribute('aria-hidden','true');const dot=node('i',null,track);dot.style.left=value+'%';}};
    table(['Revisão','Anterior (0–100%)','Atual (0–100%)'],series.reviews,(x,td)=>{td(date(x.at));point(td(null),x.before);point(td(null),x.after);},'Nenhuma revisão neste período.');
    node('p','Pontos observados em uma única crença; sem interpolação, meta de redução ou interpretação clínica.',output,'rs-data-note');
   }
  }
 }
 panel.refreshRecords=draw;panel.addEventListener('reportprint',draw);draw();return Object.freeze({dispose,lock,refresh:draw});
}
root.OrbitarRessignificarDataUI=Object.freeze({mount,TABS});
})(globalThis);
