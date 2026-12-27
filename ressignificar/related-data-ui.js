/* Abas protegidas nas demais páginas de Dados. Uma sessão privada por consulta. */
(function(root){'use strict';
const API=root.OrbitarRessignificarRelated,Model=root.OrbitarRessignificarModel,Help=root.OrbitarRessignificarHelp;
const supports=page=>API.PAGES.includes(page);
const node=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;if(parent)parent.append(n);return n;};
const btn=(parent,label,fn,cls)=>{const b=node('button',label,parent,cls);b.type='button';b.addEventListener('click',fn);return b;};
const select=(parent,label,options,value,fn)=>{const l=node('label',label,parent,'rs-data-select'),s=node('select',null,l);s.setAttribute('aria-label',label);for(const [id,name] of options)node('option',name,s).value=id;s.value=value;s.addEventListener('change',()=>fn(s.value));return s;};
const percent=n=>n==null?'—':new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:1}).format(n);
const signed=(n,fmt=String)=>n===0?fmt(0):(n>0?'+':'−')+fmt(Math.abs(n));
const coef=n=>n==null?'—':n.toFixed(2).replace('.',',');
const management=page=>page==='Gerenciamento'||page==='Privacidade';
function mount(panel,{page,bridge=null,recordsProvider=()=>[],generalEnabled=()=>false,formatDate=t=>new Date(t).toLocaleString('pt-BR'),formatDay=t=>new Date(t).toLocaleDateString('pt-BR'),duration=t=>String(t),weekOrder=()=>[0,1,2,3,4,5,6],openAction=()=>{},openData=()=>{},onPrint=()=>{},clock=()=>Date.now()}={}){
 if(!supports(page))throw Error('Consulta privada indisponível.');
 panel.classList.add('rs-intro','rs-data-page','rs-related-page');
 const content=node('div',null,panel,'rs-data-content'),guideHost=node('div',null,panel,'rs-guide-host'),guide=Help.createGuide(panel,guideHost);
 let status='all',tag='',days=30,mode='weekdays',offset=0,busy=false,disposed=false,message='';
 function clear(){status='all';tag='';days=30;mode='weekdays';offset=0;message='';}
 function lock(){bridge?.lock();clear();busy=false;guide.close();content.replaceChildren();if(!disposed)draw();}
 function dispose(){if(disposed)return;disposed=true;bridge?.lock();clear();guide.destroy();panel.removeEventListener('reportprint',draw);panel.refreshRecords=()=>{};content.replaceChildren();}
 function change(fn){fn();offset=0;draw();}
 async function changePreference(key,value){
  if(busy||disposed||!bridge?.isUnlocked())return;
  if(value&&root.confirm&&!root.confirm(key==='localAnalytics'?'Autorizar análises locais de Ressignificar? Nenhum texto será incluído na análise geral ou enviado à IA.':'Mostrar títulos apenas nas consultas privadas que os admitem? A impressão continua genérica.'))return;
  busy=true;message='Salvando…';draw();
  try{await bridge.update(d=>{Model.updatePrivatePreferences(d,{[key]:value});});if(!disposed)message='Preferência salva.';}
  catch{if(!disposed)message='Não foi possível salvar a preferência.';}
  finally{busy=false;if(!disposed)draw();}
 }
 function login(){
  node('h3','Ressignificar · Consulta privada',content);
  if(!bridge){node('p','Nenhum cofre de Ressignificar neste arquivo.',content);btn(content,'Abrir Ressignificar',openAction);return;}
  node('p','Informe o PIN ou a senha de Ressignificar.',content);
  const form=node('form',null,content,'actions rs-data-login'),pass=node('input',null,form,'rs-data-pin');pass.type='password';pass.autocomplete='current-password';pass.placeholder='PIN';pass.required=true;pass.maxLength=256;pass.disabled=busy;pass.setAttribute('aria-label','PIN ou senha de Ressignificar');
  pass.addEventListener('input',()=>pass.classList.toggle('rs-data-pin',/^[0-9]{0,4}$/.test(pass.value)));
  const b=node('button','Desbloquear',form);b.type='submit';b.disabled=busy;
  form.addEventListener('submit',async e=>{e.preventDefault();if(busy||disposed||!pass.value)return;let secret=pass.value;pass.value='';busy=true;message='Desbloqueando…';draw();
   try{await bridge.unlock(secret);if(!disposed)message='';}catch{if(!disposed)message='Não foi possível desbloquear. Verifique o PIN ou a senha.';}finally{secret='';busy=false;if(!disposed)draw();}
  });
  if(message)node('p',message,content,'rs-data-message').setAttribute('role','status');
 }
 function draw(){
  if(disposed)return;guide.close();content.replaceChildren();const printing=panel.dataset.printAll==='true';let domain=null;
  if(bridge?.isUnlocked())try{domain=bridge.snapshot();}catch{bridge.lock();clear();message='Cofre bloqueado. Reabra a consulta.';}
  content.classList.toggle('orbitar-password-panel',!domain&&!printing);
  if(!domain){if(printing)node('p','Nenhum dado privado incluído.',content);else login();return;}
  const head=node('div',null,content,'rs-related-head actions');node('h3','Ressignificar · '+page,head);
  if(!printing){btn(head,'Bloquear',lock).disabled=busy;guide.attach(head,'relatedScope');}
  const consent=domain.preferences.localAnalytics===true;
  if(!management(page)&&!consent){
   node('p','Análises privadas desativadas.',content,'rs-data-empty');
   if(!printing){node('p','Esta consulta exige a autorização local de Ressignificar; o histórico básico permanece disponível.',content,'rs-data-note');const bar=node('div',null,content,'actions');btn(bar,'Autorizar',()=>changePreference('localAnalytics',true)).disabled=busy;btn(bar,'Ressignificações',()=>openData('Ressignificações'));}
   if(message&&!printing)node('p',message,content,'rs-data-message').setAttribute('role','status');return;
  }
  if(!management(page)&&!printing){
   const filters=node('div',null,content,'rs-data-filters');
   select(filters,'Situação',[['all','Todas'],['active','Ativas'],['archived','Arquivadas']],status,x=>change(()=>{status=x;}));
   select(filters,'Etiquetas',[['','Todas'],['@untagged','Sem etiquetas'],...Model.listTags(domain).map(t=>[t.id,t.name])],tag,x=>change(()=>{tag=x;}));
   select(filters,'Período',API.periods.map(n=>[String(n),n+' dias']),String(days),x=>change(()=>{days=Number(x);}));
   guide.attach(filters,'dataScope');
  }
  const q=API.query(domain,{page,status,tag,days,now:clock(),generalAuthorized:generalEnabled()===true,recordsProvider});
  if(!q)return;
  const out=node('div',null,content,'rs-data-output');
  if(printing&&!management(page))node('p','Recorte: '+days+' dias · '+(status==='all'?'todas as fichas':status==='active'?'fichas ativas':'fichas arquivadas')+(tag?' · etiqueta privada selecionada':'')+'. Nenhum título, texto, valor de convicção ou etiqueta privada incluído.',out,'rs-data-note');
  function metrics(items){const grid=node('div',null,out,'rs-data-metrics');for(const [label,value,detail] of items){const cell=node('div',null,grid,'rs-data-metric');node('span',label,cell);node('strong',value,cell);if(detail)node('small',detail,cell);}}
  function table(headers,rows){
   if(!rows.length){node('p','Nenhum registro neste recorte.',out,'rs-data-empty');return;}
   const wrap=node('div',null,out,'rs-data-table-wrap'),t=node('table',null,wrap,'rs-data-table'),h=node('tr',null,node('thead',null,t));for(const label of headers)node('th',label,h).setAttribute('scope','col');
   const body=node('tbody',null,t),nav=node('div',null,out,'rs-data-pager actions');let cap=printing?rows.length:((root.innerHeight||900)<720?3:5);
   function render(){const pages=Math.max(1,Math.ceil(rows.length/cap));if(!printing)offset=Math.min(Math.max(0,offset),pages-1);body.replaceChildren();nav.replaceChildren();
    for(const row of (printing?rows:rows.slice(offset*cap,(offset+1)*cap))){const r=node('tr',null,body);for(const v of row)node('td',v,r);}
    nav.hidden=printing||pages<=1;if(!nav.hidden){btn(nav,'Anterior',()=>{offset--;render();}).disabled=offset===0;node('span',(offset+1)+' / '+pages,nav).setAttribute('role','status');btn(nav,'Próximo',()=>{offset++;render();}).disabled=offset+1===pages;}
   }
   render();if(!printing){const bottom=panel.closest?.('#workspace')?.getBoundingClientRect?.().bottom;if(Number.isFinite(bottom)&&bottom>0){const anchor=offset*cap;while(cap>1&&out.getBoundingClientRect?.().bottom>bottom-35){cap--;offset=Math.floor(anchor/cap);render();}}}
  }
  function subtitle(label,key){const row=node('div',null,out,'rs-data-heading');node('strong',label,row);if(!printing&&key)guide.attach(row,key);}
  function comparison(c,keys){
   if(!c)return;
   node('p','Atual: '+formatDay(c.current.start)+' — '+formatDay(c.current.end)+' · Anterior: '+formatDay(c.previous.start)+' — '+formatDay(c.previous.end)+'.',out,'rs-data-note');
   const labels={completed:'Sessões concluídas',evidences:'Evidências',versions:'Reinterpretações',planned:'Experiências',observed:'Observações',timeMs:'Tempo registrado'};
   table(['Registros','Atual','Anterior','Diferença'],keys.map(key=>{const x=c.metrics[key],fmt=key==='timeMs'?duration:String;return [labels[key],fmt(x.current),fmt(x.previous),signed(x.difference,fmt)+(x.relative===null?'':' ('+signed(x.relative,percent)+')')];}));
  }
  if(page==='Panorama'||page==='Relatórios'){
   const c=q.counts;metrics([['Fichas',c.cards,c.active+' ativas · '+c.archived+' arquivadas'],['Sessões concluídas',c.completed,c.reflections+' reflexões · '+c.reviews+' revisões'],['Evidências',c.evidences,'Registros no período'],['Tempo privado',duration(c.timeMs),'União dos intervalos privados']]);
   subtitle('Tempo integrado','relatedJoint');
   if(q.combined){const j=q.combined;metrics([['Demais ações',duration(j.publicMs),'Sem filtros privados'],['Ressignificar exclusivo',duration(j.exclusivePrivateMs),'Fora da sobreposição'],['Sobreposição',duration(j.overlapMs),'Não somada duas vezes'],['Total consolidado',duration(j.combinedMs),'Demais ações + recorte privado']]);}
   else node('p','Análise geral desativada: apenas os registros privados estão incluídos. Ative a análise em Dados > Privacidade para combinar os tempos.',out,'rs-data-note');
   if(page==='Relatórios')node('p',c.versions+' reinterpretações · '+c.observations+' observações · '+c.scheduled+' revisões futuras · '+c.overdue+' atrasadas (situação atual).',out,'rs-data-note');
  }else if(page==='Evolução'){
   subtitle('Comparação de períodos','relatedEvolution');
   comparison(q.comparison,['completed','evidences','versions','observed','timeMs']);
   node('p','Mesmas fichas selecionadas hoje, janelas civis com o mesmo horário de corte; ausência de variação percentual quando o valor anterior é zero.',out,'rs-data-note');
  }else if(page==='Reflexões'){
   subtitle('Registros privados recentes','relatedReflections');
   if(!printing)btn(out,'Abrir Ressignificar',openAction).className='rs-related-open';
   table(['Horário do registro','Atividade'],q.events.map(x=>[formatDate(x.at),x.kind]));
  }else if(page==='Ritmos'){
   subtitle('Sessões concluídas por horário','relatedRhythm');
   if(!printing)select(out,'Agrupar por',[['weekdays','Dia da semana'],['bands','Faixa horária']],mode,x=>change(()=>{mode=x;}));
   const x=q.rhythm,labels=mode==='weekdays'?['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado']:['Madrugada (00–05h)','Manhã (06–11h)','Tarde (12–17h)','Noite (18–23h)'],values=x[mode],order=mode==='weekdays'?weekOrder():[0,1,2,3];
   if(!x.total)node('p','Nenhuma sessão concluída no recorte.',out,'rs-data-empty');
   else{const chart=node('div',null,out,'rs-data-rhythm');for(const i of order){const row=node('div',null,chart,'rs-data-rhythm-row');node('span',labels[i],row);const track=node('div',null,row,'rs-data-rhythm-track');track.setAttribute('aria-hidden','true');node('i',null,track,'rs-data-bar-reflection').style.width=(100*values[i]/x.total)+'%';node('span',values[i]+' · '+percent(values[i]/x.total),row,'rs-data-rhythm-total');}}
  }else if(page==='Descobertas'){
   subtitle('Observações dos registros','relatedFindings');const a=q.activity,c=q.coverage;
   metrics([['Dias com sessão',a.distinctDays+' / '+a.calendarDays,'Dias civis do recorte'],['Fichas com evidência',c.evidence+' / '+c.denominator,'Fichas distintas'],['Fichas com revisão',c.review+' / '+c.denominator,'Fichas distintas'],['Fichas com observação',c.observation+' / '+c.denominator,'Fichas distintas']]);
   if(q.comparison){const s=q.comparison.metrics.completed;node('p',s.current+' sessões no período e '+s.previous+' no anterior. A diferença descreve registros, não mudança psicológica.',out,'rs-data-note');}
   node('p','Dias sem registro não significam ausência de reflexão.',out,'rs-data-note');
  }else if(page==='Correlações'){
   subtitle('Tempo de Ressignificar × tempo de Focar','relatedCorrelation');
   const c=q.correlation;
   if(!c){node('p','Ative também a análise pessoal em Dados > Privacidade para consultar esta associação.',out,'rs-data-empty');if(!printing)btn(out,'Privacidade',()=>openData('Privacidade'));}
   else{metrics([['Dias pareados',c.paired+' / '+c.days,'Ambas as durações positivas'],['Pearson',coef(c.pearson),'Associação linear'],['Spearman',coef(c.spearman),'Associação por postos'],['Dias com sobreposição',c.overlapDays+' / '+c.paired,'Entre intervalos pareados']]);
    node('p',formatDay(c.start)+' — '+formatDay(c.end)+' · dias completos, excluindo hoje. Mínimo de cinco pares e variação em ambas as medidas. Sobreposição e seleção de dias podem influenciar a associação; não implica causalidade.',out,'rs-data-note');}
  }else if(page==='Gerenciamento'){
   subtitle('Inventário protegido','relatedManagement');
   const c=q.inventory;table(['Tipo','Registros'],[['Crenças ativas',c.cards-c.archived],['Crenças arquivadas',c.archived],['Respostas de origem',c.originsAnswered],['Evidências',c.evidences],['Reinterpretações',c.versions],['Experiências',c.experiences],['Observações',c.observations],['Sessões de reflexão (todos os estados)',c.reflections],['Revisões',c.reviews],['Etiquetas privadas',c.privateTags]]);
   if(!printing)btn(out,'Gerenciar fichas',openAction).className='rs-related-open';
  }else if(page==='Privacidade'){
   subtitle('Preferências privadas','relatedPrivacy');const p=q.privacy;
   for(const [key,label] of [['localAnalytics','Análises locais privadas'],['showPrivateTitles','Títulos nas consultas privadas']]){
    const row=node('div',null,out,'rs-related-pref');node('span',label+' · '+(p[key]?'Ativo':'Desativado'),row);
    if(!printing)btn(row,p[key]?'Desativar':'Ativar',()=>changePreference(key,!p[key])).disabled=busy;
   }
   node('p','Estas preferências pertencem ao cofre de Ressignificar. Não alteram a coleta geral, a senha, os registros ou as cópias já exportadas.',out,'rs-data-note');
   if(!printing)btn(out,'Abrir Ressignificar',openAction).className='rs-related-open';
  }
  if(message&&!printing)node('p',message,out,'rs-data-message').setAttribute('role','status');
 }
 function print(){if(disposed||busy||!bridge?.isUnlocked())return;if(root.confirm&&!root.confirm('Imprimir somente a consulta protegida? Os resultados genéricos, horários e contagens podem revelar sua rotina.'))return;onPrint();}
 panel.addEventListener('reportprint',draw);panel.refreshRecords=draw;draw();return Object.freeze({dispose,lock,refresh:draw,print});
}
root.OrbitarRessignificarRelatedUI=Object.freeze({supports,mount});
})(globalThis);
