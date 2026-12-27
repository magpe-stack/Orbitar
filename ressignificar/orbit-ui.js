/* Consulta pontual. Este módulo não possui armazenamento, histórico, voz ou acesso à rede. */
(function(root){
'use strict';
const node=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.appendChild(n);return n;};
const providerLabels={demo:'Orientação local',local:'IA do navegador',gemini:'Gemini',groq:'Groq',openrouter:'OpenRouter',openai:'OpenAI',anthropic:'Anthropic',custom:'Endpoint personalizado'};
function sources(card,stage,selection={}){
 const fields=[];const add=(label,v)=>{if(typeof v==='string'&&v.trim())fields.push({label,text:v});};
 // Only the chosen, saved record in the current step. Never expose IDs or conviction.
 if(stage==='belief'){add('Crença original',card.phrase);add('Situações',card.context);add('Emoções',card.emotions);add('Impactos',card.consequences);}
 if(stage==='origin'){for(const [k,label] of [['who','Quem'],['age','Idade'],['situation','Situação'],['intent','Possível intenção']])if(card.origin?.[k]?.state==='answered')add(label,card.origin[k].text);}
 if(stage==='evidence'){const e=card.evidences.find(e=>e.id===selection.evidence)||card.evidences.at(-1);if(e){add('Fato',e.fact);add('Local',e.place);add('Comportamento',e.behavior);add('Condições',e.conditions);}}
 if(stage==='reinterpret'){const i=card.interpretations.at(-1);if(i){add('Descrição contextualizada',i.description);add('Observações',i.note);}}
 if(stage==='experience'){const e=card.experiences.find(e=>e.id===selection.experience)||card.experiences.at(-1);if(e){add('Experiência proposta',e.description);add('Observação',e.result);}}
 if(stage==='review'){const e=card.reviews.find(e=>e.id===selection.review)||card.reviews.at(-1);if(e)add('Reflexão da revisão',e.description);}
 return fields;
}
function connectLabel(c){return (providerLabels[c.provider]||'Indisponível')+(c.provider==='custom'&&c.endpoint?' · '+c.endpoint:'')+(c.model&&c.provider!=='demo'&&c.provider!=='local'?' · '+c.model:'');}
function pages(text,size){const out=[];let str=Array.from(text||'');while(str.length){let n=Math.min(size,str.length);if(n<str.length){let split=n;while(split>Math.floor(n/2)&&!/\s/.test(str[split-1]))split--;if(/\s/.test(str[split-1]))n=split;}out.push(str.slice(0,n).join(''));str=str.slice(n);}return out.length?out:[''];}
function open(host,{getSources=()=>[],stage,guide,connection,ask,valid,onClose=()=>{}}){
 const A=root.OrbitArchitecture,chosen=A.reflectionGuide(stage),limit=A.PRIVATE_LIMIT,options=[];
 const dialog=node('dialog',null,host,'rs-context-guide rs-orbit-dialog');dialog.setAttribute('aria-label','Consulta privada com Orbit');
 const head=node('div',null,dialog,'rs-help-head');node('strong','Orbit · '+chosen.label,head);const close=node('button','×',head,'rs-help-close');close.type='button';close.setAttribute('aria-label','Fechar consulta');
 const body=node('div',null,dialog,'rs-credential-body rs-orbit-body'),bar=node('div',null,dialog,'rs-orbit-footer');
 let dead=false,controller=null,mode='guide',answer='',page=0;
 function button(label,parent,fn){const b=node('button',label,parent);b.type='button';b.addEventListener('click',fn);return b;}
 function dismiss(){if(dead)return;dead=true;controller?.abort();controller=null;options.length=0;answer='';guide.close();dialog.replaceChildren();if(dialog.open&&dialog.close)dialog.close();else dialog.removeAttribute?.('open');dialog.remove?.();onClose();}
 close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});dialog.addEventListener('close',dismiss);
 function showText(text,heading,doc=false){
  mode='result';answer=String(text);page=0;body.replaceChildren();bar.replaceChildren();
  node('strong',heading,body);const output=node('p','',body,'rs-orbit-output');output.setAttribute('role','status');
  const steps=node('div',null,body,'rs-orbit-pager'),prev=button('Anterior',steps,()=>draw(page-1)),count=node('span','',steps),next=button('Próximo',steps,()=>draw(page+1));
  const parts=pages(answer,(root.innerHeight||800)<500?180:320);
  function draw(i){page=Math.max(0,Math.min(parts.length-1,i));output.textContent=parts[page];prev.disabled=page===0;next.disabled=page===parts.length-1;steps.hidden=parts.length<=1;count.textContent=(page+1)+' / '+parts.length;}
  draw(0);if(doc){const links=node('div',null,body,'rs-orbit-links');for(const link of A.documentationLinks){const a=node('a',link.label,links);a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';}}
  button('Voltar',bar,showGuide);button('Fechar',bar,dismiss);
 }
 function showGuide(){
  if(dead)return;mode='guide';answer='';options.length=0;body.replaceChildren();bar.replaceChildren();
  node('strong','Orientação sem envio de dados',body);const help=node('div',null,body,'rs-orbit-local-guide');node('p',chosen.guide,help,'rs-orbit-output');
  const links=node('div',null,body,'rs-orbit-links');for(const link of A.documentationLinks){const a=node('a',link.label,links);a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';}
  button('Consultar IA',bar,showPreview);button('Fechar',bar,dismiss);
 }
 function showPreview(){
  if(dead||!valid()){dismiss();return;}mode='preview';answer='';body.replaceChildren();bar.replaceChildren();let config;
  try{config=connection();}catch{config={enabled:false,provider:'demo'};}
  node('p',config.enabled?connectLabel(config):'Orbit está desativado em Configurações > Inteligência.',body,'rs-note rs-orbit-provider');
  if(!config.enabled||config.provider==='demo'||(config.provider!=='local'&&root.navigator?.onLine===false)){
   node('p','A orientação local continua disponível. Para uma consulta personalizada, configure um provedor de IA disponível.',body,'rs-note');button('Voltar',bar,showGuide);button('Fechar',bar,dismiss);return;
  }
  options.length=0;try{options.push(...getSources());}catch{dismiss();return;}
  // Explicit selection begins empty. Neither the field name nor the text is transmitted
  // until the user confirms exactly the editable preview.
  const f=node('div',null,body,'rs-edit-field'),fh=node('div',null,f,'rs-field-head'),label=node('label','Trecho de origem',fh);guide.attach(fh,'orbitExcerpt',label);
  const select=node('select',null,f);select.id='rs-orbit-source';label.htmlFor=select.id;node('option','Escolha um campo ou escreva livremente',select).value='';options.forEach((o,i)=>{node('option',o.label,select).value=String(i);});select.value='';
  const g=node('div',null,body,'rs-edit-field'),gh=node('div',null,g,'rs-field-head'),gl=node('label','Prévia exata do trecho a enviar',gh);guide.attach(gh,'orbitPreview',gl);
  const excerpt=node('textarea',null,g);excerpt.id='rs-orbit-excerpt';gl.htmlFor=excerpt.id;excerpt.maxLength=limit;excerpt.rows=4;excerpt.autocomplete='off';excerpt.spellcheck=false;excerpt.value='';excerpt.placeholder='Remova nomes e detalhes identificáveis.';
  const detail=node('p','',body,'rs-note');node('p',config.provider==='local'?'Uma consulta à IA do navegador. Não entra no histórico do Orbit.':'O trecho será enviado ao provedor acima, que pode armazená-lo. Não entra no histórico do Orbit.',body,'rs-orbit-warning');
  const consentRow=node('label',null,body,'rs-orbit-consent'),consent=node('input',null,consentRow);consent.type='checkbox';consent.checked=false;node('span','Autorizo somente este envio',consentRow);guide.attach(consentRow,'orbitConsent');
  const msg=node('p','',body,'rs-record-status');msg.setAttribute('role','status');
  const send=button('Enviar',bar,async()=>{
   if(dead||mode!=='preview'||controller||!consent.checked||!excerpt.value.trim())return;if(!valid()){dismiss();return;}
   const approved=excerpt.value;if(Array.from(approved).length>limit)return;
   consent.checked=false;send.disabled=true;select.disabled=excerpt.disabled=consent.disabled=true;
   const c=new AbortController();controller=c;msg.textContent='Consultando Orbit…';
   try{
    const result=await ask({stage,excerpt:approved,connection:config,signal:c.signal});
    if(dead||c.signal.aborted)return;if(!valid()){dismiss();return;}
    if(!result?.fala)throw Error('Sem resposta.');
    controller=null;excerpt.value='';showText(result.fala,'Resposta de Orbit',result.documentacao);
   }catch{
    if(dead||c.signal.aborted)return;
    msg.textContent='Não foi possível concluir a consulta. Confira a conexão e autorize novamente se desejar.';
    select.disabled=excerpt.disabled=consent.disabled=false;consent.checked=false;send.disabled=true;
   }finally{if(controller===c)controller=null;}
  });send.classList.add('primary');
  button('Voltar',bar,()=>{controller?.abort();controller=null;excerpt.value='';showGuide();});button('Fechar',bar,dismiss);
  function sync(){consent.checked=false;detail.textContent=Array.from(excerpt.value).length+' / '+limit+' caracteres · revise antes de enviar.';send.disabled=true;}
  select.addEventListener('change',()=>{excerpt.value=select.value===''?'':Array.from(options[Number(select.value)]?.text||'').slice(0,limit).join('');sync();});
  excerpt.addEventListener('input',sync);consent.addEventListener('change',()=>{send.disabled=!consent.checked||!excerpt.value.trim()||Array.from(excerpt.value).length>limit;});sync();
 }
 showGuide();if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');close.focus();return dismiss;
}
const api=Object.freeze({sources,pages,connectLabel,open});if(typeof module==='object'&&module.exports)module.exports=api;else root.OrbitarRessignificarOrbitUI=api;
})(globalThis);
