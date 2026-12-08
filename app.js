'use strict';
// Base incremental: navegação, preferências e persistência local.
const $=id=>document.getElementById(id);
const palettes={Original:['#F6D6BF','#D8B294','#C08C6B','#9E6A47','#664429'],Terracora:['#FFBFCA','#E6868E','#C55860','#A23B48','#721D2F'],Pistashe:['#EAEDBA','#D3D795','#C2C573','#9A9648','#6B6725'],Jade:['#B1F3C4','#87DE9D','#64C67A','#45A461','#167039'],Celeste:['#B0EDF4','#86CFE4','#60B7D2','#4094AD','#185C75'],Safira:['#C1C0FF','#8E93E2','#585AB9','#314096','#23256B'],Lavanda:['#EBBCFB','#C78DDC','#A05CBC','#7E409C','#55246B'],'Grená':['#FFBEDB','#E18AB2','#C55A7E','#A33A5E','#751D35']};
const pages=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
const menus={Arquivo:['Novo','Projetos','Salvar','Abrir','Imprimir'],Ferramentas:['F1','F2','F3','F4','F5'],Ações:pages,Dados:['D1','D2','D3','D4','D5'],Configurações:['Aparência','C1','C2','C3','C4','C5'],Sistema:['S1','S2','S3','S4','S5'],Ajuda:['Manual','Github','FAQ','Blog','Sobre']};
let state={version:1,theme:'Original',dark:false,grade:15,records:[],tags:[],sidebarPinned:true};
try{const raw=localStorage.getItem('orbitar.v1');if(raw)state={...state,...JSON.parse(raw)}}catch(e){$('status').textContent='Não foi possível ler os dados locais.'}
function save(){try{localStorage.setItem('orbitar.v1',JSON.stringify(state));return true}catch(e){$('status').textContent='Falha ao salvar dados locais.';return false}}
function el(tag,text,parent){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(parent)parent.append(n);return n}
function btn(text,parent,fn){const b=el('button',text,parent);b.type='button';b.onclick=fn;return b}
function theme(){const root=document.documentElement;root.classList.toggle('dark',state.dark);(palettes[state.theme]||palettes.Original).forEach((c,i)=>root.style.setProperty('--color-'+(i+1),c));root.style.setProperty('--grade',state.grade+'%');root.style.setProperty('--line',`color-mix(in srgb,var(--color-4) ${Math.min(85,25+Number(state.grade))}%,var(--surface))`)}
function appearance(){const d=$('dialog');d.replaceChildren();el('h2','Aparência',d);const label=el('label','Tema',d);const s=el('select',undefined,label);Object.keys(palettes).forEach(k=>{const o=el('option','Orbitar '+k,s);o.value=k});s.value=state.theme;const sw=el('div',undefined,d);sw.className='swatches';function preview(){sw.replaceChildren();palettes[state.theme].forEach(c=>el('span',undefined,sw).style.background=c)}s.onchange=()=>{state.theme=s.value;theme();preview();save()};preview();const l=el('label','Modo escuro',d);const check=el('input',undefined,l);check.type='checkbox';check.checked=state.dark;check.onchange=()=>{state.dark=check.checked;theme();save()};const g=el('label','Ampliação da gradação',d);const r=el('input',undefined,g);r.type='range';r.min=5;r.max=60;r.value=state.grade;r.oninput=()=>{state.grade=Number(r.value);theme();save()};btn('Fechar',d,()=>d.close());d.showModal()}
let current='Fazer';const descriptions={Fazer:'Tarefas e relógio de ponto',Habituar:'Hábitos e sequências',Focar:'Sessões de concentração',Agendar:'Acontecimentos futuros',Lançar:'Registros retroativos',Capturar:'Caixa de entrada de ideias',Avaliar:'Revisão diária'};
function render(page){current=page;const w=$('workspace');w.replaceChildren();el('h2',page,w);el('p',descriptions[page],w);const panel=el('div',undefined,w);panel.className='panel';el('h3','Módulo em desenvolvimento',panel);el('p','A estrutura desta página está preparada para a próxima etapa funcional.',panel);document.querySelectorAll('#pages button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));w.focus()}
for(const [name,items] of Object.entries(menus)){const d=el('details',undefined,$('menus'));el('summary',name,d);const list=el('div',undefined,d);list.className='dropdown';for(const item of items)btn(item,list,()=>{d.open=false;if(pages.includes(item))render(item);else if(item==='Aparência')appearance();else $('status').textContent=item+' — Módulo em desenvolvimento.'});d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('nav details').forEach(x=>{if(x!==d)x.open=false})})}
document.addEventListener('click',e=>{if(!e.target.closest('nav'))document.querySelectorAll('nav details').forEach(d=>d.open=false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('nav details').forEach(d=>d.open=false)});// Barra lateral: fixada ocupa espaço; desafixada abre sobre a área principal.
const sidebar=$('sidebar'), toggle=$('sidebar-toggle'), pin=$('sidebar-pin');
let sidebarOpen=false;
function updateSidebar(){
 const expanded=state.sidebarPinned||sidebarOpen;
 sidebar.classList.toggle('pinned',state.sidebarPinned);
 sidebar.classList.toggle('expanded',expanded);
 document.querySelector('main').classList.toggle('sidebar-pinned',state.sidebarPinned);
 toggle.setAttribute('aria-expanded',String(expanded));
 toggle.title=expanded?'Recolher barra':'Expandir barra';toggle.setAttribute('aria-label',toggle.title);
 pin.setAttribute('aria-pressed',String(state.sidebarPinned));
 pin.title=state.sidebarPinned?'Desafixar barra':'Fixar barra';pin.setAttribute('aria-label',pin.title);
 $('tags').inert=!expanded;
}
toggle.onclick=()=>{if(state.sidebarPinned){state.sidebarPinned=false;sidebarOpen=false;save()}else sidebarOpen=!sidebarOpen;updateSidebar()};
pin.onclick=()=>{state.sidebarPinned=!state.sidebarPinned;sidebarOpen=false;save();updateSidebar()};
sidebar.addEventListener('pointerenter',()=>{if(!state.sidebarPinned){sidebarOpen=true;updateSidebar()}});
sidebar.addEventListener('pointerleave',()=>{if(!state.sidebarPinned){sidebarOpen=false;updateSidebar()}});
sidebar.addEventListener('focusout',e=>{if(!sidebar.contains(e.relatedTarget)&&!state.sidebarPinned){sidebarOpen=false;updateSidebar()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!state.sidebarPinned&&sidebarOpen){sidebarOpen=false;updateSidebar();toggle.focus()}});
const pageIcons=['✓','↻','◎','▦','↶','✎','☆'];
pages.forEach((p,i)=>{const b=btn('', $('pages'),()=>{render(p);sidebarOpen=false;updateSidebar()});b.dataset.page=p;b.title=p;b.setAttribute('aria-label',p);const icon=el('span',pageIcons[i],b);icon.className='page-icon';icon.setAttribute('aria-hidden','true');el('span',p,b).className='page-label'});
updateSidebar();el('p','Disponível na etapa de etiquetas.',$('tags'));theme();render(current);if('serviceWorker'in navigator)navigator.serviceWorker.register('./service-worker.js').catch(()=>{$('status').textContent='Cache offline indisponível neste ambiente.'});
