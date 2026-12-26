/* Ressignificar — apresentação nativa. Não recebe estado pessoal nem grava dados. */
(function(root){
 'use strict';
 const steps=[
  {key:'crença',label:'Crença',heading:'Identifique a crença limitante',intro:'Comece por uma crença que pode ter se desenvolvido ao longo da vida e estar dificultando suas escolhas ou objetivos. Não registre uma frase solta nem tente substituí-la imediatamente por uma afirmação positiva.',fields:[['phrase','Crença limitante original'],['context','Situações em que aparece'],['combinedEmotion','Emoções e possíveis impactos'],['conviction','Convicção percebida (opcional)']],example:'“Eu nunca termino nada.” Essa frase costuma aparecer quando abandono um projeto. Posso investigar o contexto sem me definir por ele.'},
  {key:'origem',label:'Origem',heading:'Investigue de onde veio',intro:'Rastreie a origem possível do rótulo. Não é necessário lembrar de tudo nem atribuir culpa.',fields:[['who','Quem disse isso primeiro?'],['age','Que idade eu tinha?'],['situation','Em que situação apareceu?'],['intent','O que essa pessoa poderia estar tentando expressar?']],example:'“Lembro de ouvir essa frase na escola. Não sei exatamente a idade. Talvez fosse uma reação a uma tarefa que não entreguei.”'},
  {key:'evidências',label:'Evidências',heading:'Encontre fatos concretos',intro:'Procure situações reais que contrariem a crença limitante, mesmo que apenas em parte. Não invente evidências.',fields:[['fact','O que aconteceu?'],['factWhenWhere','Quando e onde?'],['behavior','O que fiz?'],['conditions','Quais condições ajudaram?']],example:'Na semana passada, terminei um relatório em duas etapas, com uma lista curta de prioridades e tempo reservado.'},
  {key:'reinterpretação',label:'Reinterpretação',heading:'Descreva um episódio, não uma identidade',intro:'Troque uma definição absoluta por uma descrição contextualizada, preservando a responsabilidade e os fatos.',fields:[['phrase','Crença limitante original'],['episode','Episódio específico'],['reinterpretContext','Contexto e circunstâncias'],['revised','Descrição alternativa']],example:'Em vez de “eu nunca termino nada”, escreva: “Adiei aquele projeto durante um período de sobrecarga. Em outras situações, consegui concluir tarefas.”'},
  {key:'experiências',label:'Experiências',heading:'Observe novas situações',intro:'Escolha um passo pequeno e voluntário para observar o que acontece, sem exigir um resultado específico.',fields:[['experiment','Experiência escolhida'],['resources','Condições e recursos'],['result','O que ocorreu'],['learned','O que aprendi']],example:'Dividir uma tarefa em duas partes, experimentar a primeira e registrar o que facilitou ou dificultou sua execução.'},
  {key:'evolução',label:'Evolução',heading:'Revise sem julgar',intro:'Observe como a compreensão da frase e os fatos se modificam ao longo do tempo. Uma revisão não precisa indicar melhora.',fields:[['reviewDate','Data da revisão'],['newFacts','Novas evidências'],['conviction','Convicção percebida (opcional)'],['contextualReflection','Reflexão contextual']],example:'Hoje a frase ainda aparece em situações difíceis, mas consigo reconhecer que o padrão não é igual em todas elas.'}
 ];
 function node(tag,text,container,className){
  const n=document.createElement(tag); if(text!==null)n.textContent=text;
  if(className)n.className=className;
  if(container)container.appendChild(n);return n;
 }
 function render(container,{sharedGuide=null}={}){
  const section=node('section',null,container,'rs-intro');section.setAttribute('aria-label','Apresentação de Ressignificar');
  const notice=node('div',null,section,'rs-notice');
  node('strong','Percurso de apresentação',notice);
  node('p','Conheça as seis etapas por meio de exemplos fictícios. As abas reais Crença, Origem e Evidências estão em Fichas privadas; a Biblioteca permite consultar evidências de todas as fichas; as demais etapas e o XP ainda não foram liberados.',notice);
  if(!root.OrbitarRessignificarHelp){
   node('p','As orientações estão indisponíveis. Verifique as atualizações do Orbitar.',section);return section;
  }
  const nav=node('div',null,section,'rs-tabs');nav.setAttribute('role','group');nav.setAttribute('aria-label','Etapas de Ressignificar');
  const panel=node('div',null,section,'rs-panel');panel.id='rs-step-panel';panel.setAttribute('role','region');
  const body=node('div',null,panel,'rs-step-body');
  const example=node('div',null,panel,'rs-example');node('strong','Exemplo fictício',example);const exampleText=node('p','',example);
  const guide=sharedGuide||root.OrbitarRessignificarHelp.createGuide(section,panel);guide.setDefault(example);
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
   node('h3',step.heading,body);node('p',step.intro,body,'rs-lead');
   const grid=node('div',null,body,'rs-fields');grid.setAttribute('aria-label','Campos previstos para esta etapa');
   step.fields.forEach(([key,label])=>{
    const field=node('div',null,grid,'rs-field');node('span',label,field,'rs-field-label');guide.attach(field,key,label);
   });
   exampleText.textContent=step.example;
  }
  const footer=node('div',null,section,'rs-footer');
  const protoPair=node('div',null,footer,'rs-control-pair');
  const link=node('a','Protótipo',protoPair,'rs-link');link.href='docs/ressignificar/prototipo.html';link.target='_blank';link.rel='noopener noreferrer';link.title='Abrir protótipo com dados fictícios em outra aba';guide.attach(protoPair,'prototype');
  const sourcePair=node('div',null,footer,'rs-control-pair');
  const source=node('a','Fonte',sourcePair,'rs-link');source.href='https://www.youtube.com/watch?v=b4XEHUTnI4w';source.target='_blank';source.rel='noopener noreferrer';source.title='Abrir vídeo que inspirou o método';guide.attach(sourcePair,'source');
  node('p','Ferramenta de reflexão pessoal; não substitui acompanhamento profissional.',section,'rs-note');
  activate(0);
  return section;
 }
 root.OrbitarRessignificarUI=Object.freeze({render,labels:Object.freeze(steps.map(s=>s.label))});
})(globalThis);
