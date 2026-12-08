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
// Etiquetas globais: IDs estáveis, nomes únicos e referências por registro.
let activeTag='';
function tagName(name){return name.trim().normalize('NFC')}
function tagEditor(id){
 const d=$('dialog'), existing=state.tags.find(t=>t.id===id);d.replaceChildren();
 el('h2',existing?'Editar etiqueta':'Nova etiqueta',d);
 const f=el('form',undefined,d), l=el('label','Nome',f), input=el('input',undefined,l);input.required=true;input.maxLength=60;input.value=existing?.name||'';
 const cl=el('label','Cor',f), color=el('input',undefined,cl);color.type='color';color.value=existing?.color||'#9e6a47';
 const error=el('p','',f);error.setAttribute('role','alert');
 const actions=el('div',undefined,f);actions.className='actions';const submit=el('button','Salvar',actions);submit.type='submit';btn('Cancelar',actions,()=>d.close());
 f.onsubmit=e=>{e.preventDefault();const name=tagName(input.value);if(!name||state.tags.some(t=>t.id!==id&&t.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))){error.textContent='Informe um nome não vazio e único.';return}const previous=state.tags;state.tags=existing?previous.map(t=>t.id===id?{...t,name,color:color.value}:t):[...previous,{id:crypto.randomUUID(),name,color:color.value}];if(!save()){state.tags=previous;error.textContent='Não foi possível salvar.';return}d.close();renderTags();render(current)};
 d.showModal();input.focus();
}
function deleteTag(id){const t=state.tags.find(t=>t.id===id);if(!t||!confirm('Excluir permanentemente a etiqueta “'+t.name+'”? Os registros serão preservados.'))return;const oldTags=state.tags,oldRecords=state.records;state.tags=oldTags.filter(t=>t.id!==id);state.records=oldRecords.map(r=>({...r,tagIds:(r.tagIds||[]).filter(x=>x!==id)}));if(!save()){state.tags=oldTags;state.records=oldRecords;return}if(activeTag===id)activeTag='';renderTags();render(current)}
function renderTags(){const host=$('tags');host.replaceChildren();btn('+ Nova etiqueta',host,()=>tagEditor());const all=btn('Todas as etiquetas',host,()=>setTagFilter(''));all.classList.toggle('active',!activeTag);if(!state.tags.length)el('p','Nenhuma etiqueta criada.',host).className='muted';for(const t of state.tags){const row=el('div',undefined,host);row.className='tag-row';const b=btn('',row,()=>setTagFilter(t.id));b.className='tag-filter';b.classList.toggle('active',activeTag===t.id);const dot=el('span','',b);dot.className='tag-dot';dot.style.background=t.color;el('span',t.name,b);el('small',String(state.records.filter(r=>(r.tagIds||[]).includes(t.id)).length),b);const edit=btn('✎',row,()=>tagEditor(t.id));edit.title='Editar '+t.name;edit.setAttribute('aria-label',edit.title);const del=btn('×',row,()=>deleteTag(t.id));del.title='Excluir '+t.name;del.setAttribute('aria-label',del.title)}}
function setTagFilter(id){activeTag=id;renderTags();render(current)}
function renderTagFilter(host){const l=el('label','Filtrar por etiqueta',host);l.className='tag-select';const s=el('select',undefined,l);el('option','Todas as etiquetas',s).value='';for(const t of state.tags)el('option',t.name,s).value=t.id;s.value=activeTag;s.onchange=()=>setTagFilter(s.value)}
// API reutilizável pelas futuras páginas CRUD, sem criar registros fictícios.
function tagPicker(host,selected=[]){const group=el('fieldset',undefined,host);el('legend','Etiquetar',group);for(const t of state.tags){const l=el('label',t.name,group), c=el('input',undefined,l);c.type='checkbox';c.value=t.id;c.checked=selected.includes(t.id)}return ()=>Array.from(group.querySelectorAll('input:checked'),c=>c.value)}
function recordsFor(page){return state.records.filter(r=>r.page===page&&(!activeTag||(r.tagIds||[]).includes(activeTag)))}
function assignTags(recordId,ids){const old=state.records;state.records=old.map(r=>r.id===recordId?{...r,tagIds:[...new Set(ids)].filter(id=>state.tags.some(t=>t.id===id))}:r);if(!save()){state.records=old;return false}renderTags();return true}
let current='Fazer';const descriptions={Fazer:'Tarefas e relógio de ponto',Habituar:'Hábitos e sequências',Focar:'Sessões de concentração',Agendar:'Acontecimentos futuros',Lançar:'Registros retroativos',Capturar:'Caixa de entrada de ideias',Avaliar:'Revisão diária'};
function render(page){current=page;const w=$('workspace');w.replaceChildren();el('h2',page,w);el('p',descriptions[page],w);renderTagFilter(w);const panel=el('div',undefined,w);panel.className='panel';el('h3','Módulo em desenvolvimento',panel);el('p','A estrutura desta página está preparada para a próxima etapa funcional.',panel);document.querySelectorAll('#pages button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));w.focus()}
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
sidebar.addEventListener('click',e=>{if(!sidebar.classList.contains('expanded')&&!e.target.closest('button')){sidebarOpen=true;updateSidebar()}});
sidebar.addEventListener('pointerleave',()=>{if(!state.sidebarPinned){sidebarOpen=false;updateSidebar()}});
sidebar.addEventListener('focusout',e=>{if(!sidebar.contains(e.relatedTarget)&&!state.sidebarPinned){sidebarOpen=false;updateSidebar()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!state.sidebarPinned&&sidebarOpen){sidebarOpen=false;updateSidebar();toggle.focus()}});
const pageIcons=['✓','↻','◎','▦','↶','✎','☆'];
pages.forEach((p,i)=>{const b=btn('', $('pages'),()=>{if(!sidebar.classList.contains('expanded')){sidebarOpen=true;updateSidebar();return}render(p);sidebarOpen=false;updateSidebar()});b.dataset.page=p;b.title=p;b.setAttribute('aria-label',p);const icon=el('span',pageIcons[i],b);icon.className='page-icon';icon.setAttribute('aria-hidden','true');el('span',p,b).className='page-label'});
updateSidebar();renderTags();theme();render(current);if('serviceWorker'in navigator)navigator.serviceWorker.register('./service-worker.js').catch(()=>{$('status').textContent='Cache offline indisponível neste ambiente.'});
