/* Consultas cruzadas optativas. Resultados anônimos, transitórios, sem escrita ou XP. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports;const api=factory(node?require('./data.js'):root.OrbitarRessignificarData,node?require('./projections.js'):root.OrbitarRessignificarProjections,node?require('../temporal.js'):root.OrbitarTemporal);if(node)module.exports=api;else root.OrbitarRessignificarRelated=api;})(globalThis,function(D,P,T){
 'use strict';
 const PAGES=Object.freeze(['Panorama','Evolução','Reflexões','Ritmos','Descobertas','Correlações','Relatórios','Gerenciamento','Privacidade']);
 const periods=Object.freeze([7,30,90,365]);
 const clip=(rows,start,end)=>rows.filter(x=>x.start<end&&x.end>start).map(x=>({...x,start:Math.max(start,x.start),end:Math.min(end,x.end)}));
 const totalPublic=rows=>T.summarize(rows).totalMs;
 const totalPrivate=rows=>T.summarizeDiary([],rows).totalMs;
 function inventory(domain){
  if(!domain||!Array.isArray(domain.cards))throw Error('Cofre indisponível.');
  const out={cards:domain.cards.length,archived:0,originsAnswered:0,evidences:0,versions:0,experiences:0,observations:0,reflections:0,reviews:0,privateTags:(domain.privateTags||[]).length};
  for(const c of domain.cards){if(c.archivedAt!==null)out.archived++;out.originsAnswered+=Object.values(c.origin).filter(q=>q.state==='answered').length;out.evidences+=c.evidences.length;out.versions+=c.interpretations.length;out.experiences+=c.experiences.length;out.observations+=c.experiences.filter(x=>x.observedAt!==null).length;out.reflections+=c.sessions.filter(x=>x.type==='reflection').length;out.reviews+=c.reviews.length;}
  return out;
 }
 function privacy(domain){return {localAnalytics:domain.preferences.localAnalytics===true,showPrivateTitles:domain.preferences.showPrivateTitles===true,reminders:domain.preferences.reminders===true};}
 // Average ranks for ties; constant vectors are intentionally undefined.
 function ranks(a){const s=a.map((v,i)=>({v,i})).sort((x,y)=>x.v-y.v),out=Array(a.length);for(let i=0;i<s.length;){let j=i+1;while(j<s.length&&s[j].v===s[i].v)j++;const r=(i+1+j)/2;for(let k=i;k<j;k++)out[s[k].i]=r;i=j;}return out;}
 function pearson(a,b){if(a.length!==b.length||a.length<5)return null;const n=a.length,m=a.reduce((x,y)=>x+y,0)/n,k=b.reduce((x,y)=>x+y,0)/n;let xx=0,yy=0,xy=0;
  for(let i=0;i<n;i++){const x=a[i]-m,y=b[i]-k;xx+=x*x;yy+=y*y;xy+=x*y;}
  if(xx===0||yy===0)return null;return Math.max(-1,Math.min(1,xy/(Math.sqrt(xx)*Math.sqrt(yy))));
 }
 function correlation(priv,publicRows,days,now){
  const end=new Date(now);end.setHours(0,0,0,0);const start=new Date(end);start.setDate(start.getDate()-days);
  const a=[],b=[];let overlapDays=0,privateDays=0,focusDays=0;
  const focus=publicRows.filter(x=>x.action==='Focar');
  for(let d=new Date(start);+d<+end;){const next=new Date(d);next.setDate(next.getDate()+1);const pr=clip(priv,+d,+next),pu=clip(focus,+d,+next),x=totalPrivate(pr),y=totalPublic(pu);
   if(x>0)privateDays++;if(y>0)focusDays++;
   if(x>0&&y>0){a.push(x);b.push(y);if(T.summarizeDiary(pu,pr).totalMs<x+y)overlapDays++;}d=next;
  }
  return {start:+start,end:+end-1,days,privateDays,focusDays,paired:a.length,overlapDays,pearson:pearson(a,b),spearman:pearson(ranks(a),ranks(b))};
 }
 function query(domain,{page='Panorama',status='all',tag='',days=30,now=Date.now(),generalAuthorized=false,recordsProvider=()=>[]}={}){
  if(!PAGES.includes(page))throw Error('Consulta inválida.');
  if(!domain||!Array.isArray(domain.cards))throw Error('Cofre indisponível.');
  if(page==='Gerenciamento')return {inventory:inventory(domain)};
  if(page==='Privacidade')return {privacy:privacy(domain)};
  if(domain.preferences.localAnalytics!==true)return null;
  if(!periods.includes(days)||!['all','active','archived'].includes(status))throw Error('Recorte inválido.');
  const selected=domain.cards.filter(c=>(status==='all'||(status==='archived')===(c.archivedAt!==null))&&(!tag||(tag==='@untagged'?c.tagIds.length===0:c.tagIds.includes(tag))));
  const scoped={...domain,cards:selected},range=D.bounds(days,now);
  const on=t=>Number.isSafeInteger(t)&&t>=range.start&&t<=range.end;
  // No titles, values, links or IDs are ever returned by these cross-page queries.
  const data=D.report(scoped,{days,now,redact:true});
  const stats=D.indicators(scoped,{days,now});
  const project=P.project(scoped,{now,showTitles:false});
  const out={range,counts:data.counts};
  if(page==='Panorama'||page==='Relatórios'){
   out.activity=stats.activity;out.comparison=stats.comparison;
   out.combined=null;
   if(generalAuthorized){
    const pub=clip(T.sessions(recordsProvider(),now),range.start,range.end),priv=clip(project.intervals,range.start,range.end);
    const publicMs=totalPublic(pub),privateMs=totalPrivate(priv),joint=T.summarizeDiary(pub,priv);
    out.combined={publicMs,privateMs,combinedMs:joint.totalMs,exclusivePrivateMs:joint.byAction.Ressignificar||0,overlapMs:publicMs+privateMs-joint.totalMs};
   }
  }else if(page==='Evolução'){
   out.comparison=stats.comparison;out.rhythm=stats.rhythm;
  }else if(page==='Reflexões'){
   const events=[];
   const add=(at,kind)=>{if(on(at))events.push({at,kind});};
   for(const c of selected){
    for(const s of c.sessions)if(s.status==='completed')add(s.completedAt,s.type==='review'?'Revisão registrada':'Reflexão concluída');
    for(const v of c.interpretations)add(v.recordedAt,'Reinterpretação registrada');
    for(const e of c.evidences)add(e.recordedAt,'Evidência registrada');
    for(const x of c.experiences){add(x.recordedAt,'Experiência planejada');add(x.observedAt,'Observação registrada');}
   }
   out.events=events.sort((a,b)=>b.at-a.at||a.kind.localeCompare(b.kind,'pt-BR'));
  }else if(page==='Ritmos'){
   const weekdays=Array(7).fill(0),bands=Array(4).fill(0);
   for(const c of selected)for(const s of c.sessions)if(s.status==='completed'&&on(s.completedAt)){const d=new Date(s.completedAt);weekdays[d.getDay()]++;bands[Math.floor(d.getHours()/6)]++;}
   out.rhythm={weekdays,bands,total:weekdays.reduce((n,x)=>n+x,0)};
  }else if(page==='Descobertas'){
   out.activity=stats.activity;out.coverage=stats.coverage;out.comparison=stats.comparison;
  }else if(page==='Correlações'){
   out.correlation=generalAuthorized?correlation(project.intervals,T.sessions(recordsProvider(),now),days,now):null;
  }
  return out;
 }
 return Object.freeze({PAGES,periods,inventory,privacy,query,pearson,ranks,correlation});
});
