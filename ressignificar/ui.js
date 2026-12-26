/* Ressignificar — apresentação nativa. Não recebe estado pessoal nem grava dados. */
(function(root){
 'use strict';
 const steps=[
  {key:'crença',label:'Crença',heading:'Identifique a crença limitante',fields:[['phrase','Crença limitante original'],['context','Situações em que aparece'],['combinedEmotion','Emoções e possíveis impactos'],['conviction','Convicção percebida (opcional)']]},
  {key:'origem',label:'Origem',heading:'Investigue de onde veio',fields:[['who','Quem disse isso primeiro?'],['age','Que idade eu tinha?'],['situation','Em que situação apareceu?'],['intent','O que essa pessoa poderia estar tentando expressar?']]},
  {key:'evidências',label:'Evidências',heading:'Encontre fatos concretos',fields:[['fact','O que aconteceu?'],['factWhenWhere','Quando e onde?'],['behavior','O que fiz?'],['conditions','Quais condições ajudaram?']]},
  {key:'reinterpretação',label:'Reinterpretação',heading:'Descreva um episódio, não uma identidade',fields:[['phrase','Crença limitante original'],['episode','Episódio específico'],['reinterpretContext','Contexto e circunstâncias'],['revised','Descrição alternativa']]},
  {key:'experiências',label:'Experiências',heading:'Observe novas situações',fields:[['experiment','Experiência escolhida'],['resources','Condições e recursos'],['result','O que ocorreu'],['learned','O que aprendi']]},
  {key:'evolução',label:'Evolução',heading:'Revise sem julgar',fields:[['reviewDate','Data da revisão'],['newFacts','Novas evidências'],['conviction','Convicção percebida (opcional)'],['contextualReflection','Reflexão contextual']]}
 ];
 function node(tag,text,container,className){
  const n=document.createElement(tag); if(text!==null)n.textContent=text;
  if(className)n.className=className;
  if(container)container.appendChild(n);return n;
 }
 function render(container,{sharedGuide=null}={}){
  const section=node('section',null,container,'rs-intro');section.setAttribute('aria-label','Apresentação de Ressignificar');
  const heading=node('div',null,section,'rs-preview-heading');node('h3','Percurso de apresentação (fictício)',heading);
  if(!root.OrbitarRessignificarHelp){
   node('p','As orientações estão indisponíveis. Verifique as atualizações do Orbitar.',section);return section;
  }
  const nav=node('div',null,section,'rs-tabs');nav.setAttribute('role','group');nav.setAttribute('aria-label','Etapas de Ressignificar');
  const panel=node('div',null,section,'rs-panel');panel.id='rs-step-panel';panel.setAttribute('role','region');
  const body=node('div',null,panel,'rs-step-body');
  const guide=sharedGuide||root.OrbitarRessignificarHelp.createGuide(section,panel);guide.attach(heading,'preview','Percurso de apresentação');
  const buttons=steps.map((step,i)=>{
   const pair=node('div',null,nav,'rs-control-pair');
   const b=node('button',step.label,pair,'rs-step-button');b.type='button';b.id='rs-tab-'+i;b.setAttribute('aria-controls',panel.id);
   b.addEventListener('click',()=>activate(i));b.addEventListener('keydown',ev=>{
    let next;
    if(ev.key==='ArrowRight')next=(i+1)%steps.length;
    else if(ev.key==='ArrowLeft')next=(i+steps.length-1)%steps.length;
    else if(ev.key==='Home')next=0;else if(ev.key==='End')next=steps.length-1;else return;
    ev.preventDefault();activate(next);buttons[next].focus();
   });
   guide.attach(pair,step.key,step.label);
   return b;
  });
  function activate(i){
   guide.close();
   const step=steps[i];buttons.forEach((b,j)=>{const selected=i===j;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
   panel.setAttribute('aria-labelledby',buttons[i].id);body.replaceChildren();
   const stepHeading=node('div',null,body,'rs-preview-heading');node('h3',step.heading,stepHeading);guide.attach(stepHeading,step.key,step.label);
   const grid=node('div',null,body,'rs-fields');grid.setAttribute('aria-label','Campos previstos para esta etapa');
   step.fields.forEach(([key,label])=>{
    const field=node('div',null,grid,'rs-field');node('span',label,field,'rs-field-label');guide.attach(field,key,label);
   });
  }
  const footer=node('div',null,section,'rs-footer');
  const protoPair=node('div',null,footer,'rs-control-pair');
  const link=node('a','Protótipo',protoPair,'rs-link');link.href='docs/ressignificar/prototipo.html';link.target='_blank';link.rel='noopener noreferrer';link.title='Abrir protótipo com dados fictícios em outra aba';guide.attach(protoPair,'prototype');
  const sourcePair=node('div',null,footer,'rs-control-pair');
  const source=node('a','Fonte',sourcePair,'rs-link');source.href='https://www.youtube.com/watch?v=b4XEHUTnI4w';source.target='_blank';source.rel='noopener noreferrer';source.title='Abrir vídeo que inspirou o método';guide.attach(sourcePair,'source');
  activate(0);
  return section;
 }
 root.OrbitarRessignificarUI=Object.freeze({render,labels:Object.freeze(steps.map(s=>s.label))});
})(globalThis);
