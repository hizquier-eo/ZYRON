(()=>{
'use strict'
const get=id=>document.getElementById(id),op=get('zc-open'),all=JSON.parse(get('zc-data').textContent)
// Los sectores usan la misma lista de funciones que se muestra al pie de la página.
for(const m of all)if(m.sectorial){
 const source=document.querySelector('[data-zyron-sector="'+m.id+'"]')
 m.functions=Array.from(source.querySelectorAll('li'),li=>li.textContent.trim())
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const icon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg>'
const opts=arr=>arr.map(x=>'<option>'+esc(x)+'</option>').join('')
const d=document.createElement('dialog');d.id='zc-dialog';d.lang='es';d.setAttribute('aria-labelledby','zc-title')
document.body.appendChild(d)
const cols=['Módulo y estado','Qué hace','Funciones e informes','IA aplicada','Modalidad y requisitos','Relación con otros módulos','Inversión y cuotas','Siguiente paso']
d.innerHTML=`
<header><div><small>ZYRON &nbsp; / &nbsp; MÓDULOS Y PRECIOS</small><h2 id="zc-title">Comparar módulos</h2></div>
<button id="zc-wide" aria-pressed="false">${icon}<span>Ampliar tabla</span></button><button id="zc-x" aria-label="Cerrar comparador" title="Cerrar comparador">×</button></header>
<div id="zc-tools"><label class="zc-find">Buscar por nombre o función<input type="search" id="zc-q" placeholder="Ej. cobros o FODA" autocomplete="off"></label>
<button id="zc-toggle" aria-expanded="false" aria-controls="zc-filters">Filtros</button>
<div id="zc-filters">
<label>Sector<select id="zc-sec"><option value="">Todos los sectores</option>${opts([...new Set(all.map(m=>m.sector))].sort((a,b)=>a.localeCompare(b,'es')))}</select></label>
<label>Modalidad<select id="zc-mod"><option value="">Todas</option><option value="web">Web</option><option value="win">Web y Windows</option><option value="unknown">Por confirmar</option></select></label>
<label>Estado<select id="zc-state"><option value="">Todos</option>${opts([...new Set(all.map(m=>m.status))])}</select></label>
<button id="zc-reset">Limpiar</button></div></div>
<div class="zc-bar"><span id="zc-count" role="status"></span><div id="zc-pages" hidden><button aria-label="Columnas anteriores" title="Columnas anteriores" id="zc-prev">←</button><button aria-label="Columnas siguientes" title="Columnas siguientes" id="zc-next">→</button></div><button id="zc-pick" disabled>Comparar selección</button></div>
<div id="zc-scroll" tabindex="0" role="region" aria-label="Resultados de la comparación. Desplázate para consultar todas las columnas."></div>
<footer><span>USD antes del IVA · Total de hoy con IVA en Venezuela.</span><span id="zc-help">Marca dos o más módulos para verlos juntos.</span></footer>`
const view=get('zc-scroll'),needle=get('zc-q'),mode=get('zc-mod'),state=get('zc-state'),sec=get('zc-sec'),pick=get('zc-pick'),wide=get('zc-wide'),toggle=get('zc-toggle')
const mobile=matchMedia('(max-width: 760px)'),selected=new Set(),find=id=>all.find(x=>x.id===id)
const btn=(m,title)=>'<button class="zc-action" data-act="'+m.id+'">'+title+'</button>'
const plans=new Map()
function current(m){
 const i=plans.get(m.id)||0
 return '<strong class="zc-today">Hoy '+m.q.monthly[i][2]+'</strong>'+(i?'Con prepago anual':'Con primera cuota')+' e IVA del '+m.q.rate+' %.'
}
const quote=m=>{
 if(!m.q)return '<b>Por confirmar</b><br>Sin tarifa de venta.'
 const q=m.q
 return (m.venta?'':'<b>Solo referencia</b><br>')+
 (m.edu?'Sin entrada. Al mes, '+m.edu[0]+' por estudiante activo y '+m.edu[1]+' por docente habilitado.<br>Con 100 y 10, respectivamente, el prepago es '+q.annual+'.':
 'Entrada <b>'+q.entry+'</b><br>Al mes <b>'+q.month+'</b>'+'<br>Prepago de 12 cuotas (−'+q.discount+' %) <b>'+q.annual+'</b>')+
 (m.venta?'<span data-current>'+current(m)+'</span>':'<br>Solo como referencia.')
}
const route=document.querySelector('#ruta-contacto').dataset
const steps=key=>'<span class="zc-steps"><b>Qué sigue</b>'+esc(route[key])+'</span>'
function related(m){
 if(!['estados-financieros','educacion','prospectiva'].includes(m.id)&&!(m.sectorial&&m.web))return ''
 const q=find('indicadores').q
 return '<details class="zc-extra"><summary>Precio de Indicadores</summary>Entrada '+q.entry+' y '+q.month+' al mes antes del IVA. Con primera cuota e IVA en Venezuela, '+q.monthly[0][2]+'.<a data-go href="#zyron-map-indicadores">Ver ficha y precio de Indicadores</a></details>'
}
function fields(m){
 const list=m.functions, more=m.extra||[], dev=m.sectorial
 const info=(a)=>'<ul>'+a.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul>'
 const links=(dev&&m.web?'Integración opcional. Cuando esté disponible incluirá tres indicadores básicos. Para crear, ajustar o consolidar mediciones necesitarás otra licencia.':m.link).split('. ')
 const ai=esc(m.why)+'<em>Ejemplo · «'+esc(m.ask)+'»</em>'
 return ['<span class="zc-status '+(dev?'build':m.venta?'sale':'trial')+'">'+m.status+'</span><b class="zc-name">'+esc(m.name)+'</b><span class="zc-sector">'+esc(m.sector)+'</span>',
 esc(m.what),
 esc(list.slice(0,2).join(' · '))+'<details><summary>Ver funciones ('+(list.length+more.length)+')</summary>'+info(list)+(more.length?'<b>Otras funciones</b>'+info(more):'')+'</details><span class="zc-report">'+esc(m.report)+'</span>',
 '<b>'+m.ai+'</b><br>'+(m.venta?'Los cálculos funcionan sin IA. ':'')+ai,
 (m.web?'<b>Web · '+m.status+'</b><br>'+(dev?'Se utiliza en el navegador.':'Navegador y cuenta. Sin instalación.'+(m.closed?' Requiere revisión profesional.':'')):'<b>Por confirmar</b><br>Instalación por confirmar.')+(m.win?'<span class="zc-report"><b>Windows · No disponible</b><br>Requiere instalación. No se vende para Windows.</span>':m.edu?'<span class="zc-report">Windows por confirmar.</span>':''),
 '<b>'+esc(links.shift())+'</b><br>'+esc(links.join('. '))+(related(m)?'<span class="zc-separate">Indicadores de Gestión se contrata por separado.</span>'+related(m):''),
 quote(m),
 dev?'<details><summary>Ver ejemplo</summary>'+esc(m.example)+'</details><a data-go href="#zyron-map-sector-'+m.id+'">Ver ficha</a>':btn(m,m.venta?'Cotizar':'Solicitar demostración')+(m.venta?'':steps('demo'))+'<a href="#zyron-map-'+m.anchor+'" data-go>Ver ficha</a>']
}
function quoteForm(m){
 const q=m.q
 return '<form class="zc-calc" data-id="'+m.id+'"><label>Forma de pago<select aria-label="Forma de pago"><option>Mensual</option><option>Prepago anual</option></select></label><div class="zc-calc-rows"></div><button class="zc-action">Pedir cotización</button><a class="guia-compra35" href="manual-del-comprador-zyron.pdf" target="_blank" rel="noopener" aria-label="Cómo comprar módulos (PDF, abre en otra pestaña)">Cómo comprar módulos</a>'+steps('quote')+'</form>'
}
function showTotal(form){
 const m=find(form.dataset.id),q=m.q,i=form.querySelector('select').selectedIndex,[base,iva,total]=q.monthly[i]
 plans.set(m.id,i)
 const summary=form.closest('[data-module]').querySelector('[data-current]')
 summary.hidden=true
 const quick=form.closest('[data-module]').querySelector('.zc-quick')
 if(quick)quick.textContent=total+' con IVA · Cotizar'
 summary.innerHTML=current(m)
 form.querySelector('div').setAttribute('aria-live','polite')
 form.querySelector('div').innerHTML='Inversión inicial '+q.entry+'<br>'+(i?'Prepago de 12 cuotas (−'+q.discount+' %) '+q.annual:'Primera cuota '+q.month)+'<br>Base '+base+'<br>IVA '+q.rate+' % · '+iva+'<strong class="zc-today">Hoy '+total+'</strong>'
}
let only=false
function availability(m){return !mode.value||(mode.value==='web'?m.web&&!m.win:mode.value==='win'?m.web&&m.win:!m.web&&!m.win)}
function render(){
 const query=norm(needle.value).trim()
 const porEstado=['disponible','no disponible'].includes(query)
 const words=porEstado?[]:query.split(/\s+/)
 const exact=all.find(m=>norm(m.name)===norm(needle.value.trim()))
 const set=all.filter(m=>only?selected.has(m.id):(!exact||m===exact)&&(!sec.value||m.sector===sec.value)&&(!state.value||m.status===state.value)&&availability(m)&&(!porEstado||norm(m.status)===query)&&words.every(w=>norm([m.name,m.sector,m.what,...m.functions,...m.extra||[],m.report,m.ask,m.link,m.id,m.ai,m.why,m.id==='rrhh'?'Talento Humano':''].join(' ')).includes(w)))
 get('zc-count').textContent=set.length+' de '+all.length+' módulos'
 get('zc-tools').hidden=only;toggle.textContent='Filtros'+([state,mode,sec].some(s=>s.value)?' ('+[state,mode,sec].filter(s=>s.value).length+')':'')
 const cards=mobile.matches
 const rows=set.map(m=>{
 const f=fields(m),check='<label class="zc-select"><input type="checkbox" data-choice="'+m.id+'" aria-label="Comparar '+esc(m.name)+'" '+(selected.has(m.id)?'checked':'')+'>Comparar</label>'
 return cards?'<article data-module="'+m.id+'"><details class="zc-card"><summary>'+f[0]+(m.venta?'<span class="zc-quick">'+m.q.monthly[plans.get(m.id)||0][2]+' con IVA · Cotizar</span>':m.sectorial?'':'<span class="zc-quick">Solicitar demostración</span>')+'</summary>'+f.slice(1).map((v,i)=>'<div><h3>'+cols[i+1]+'</h3>'+v+'</div>').join('')+'</details>'+check+'</article>':
 '<tr data-module="'+m.id+'"><th scope="row">'+f[0]+check+'</th>'+f.slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 }).join('')
 view.innerHTML=!rows?'<div class="zc-empty">No encontramos módulos con esos filtros. <button data-clear>Limpiar filtros</button></div>':cards?rows:'<table aria-label="Comparación de módulos de ZYRON"><thead><tr>'+cols.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table>'
 view.scrollTo(0,0);refresh()
}
function arrows(){
 get('zc-pages').hidden=mobile.matches||view.scrollWidth<=view.clientWidth+1
 get('zc-prev').disabled=view.scrollLeft<1;get('zc-next').disabled=view.scrollLeft+view.clientWidth>=view.scrollWidth-1
}
new ResizeObserver(arrows).observe(view);view.onscroll=arrows
get('zc-prev').onclick=()=>view.scrollBy({left:-view.clientWidth*.65})
get('zc-next').onclick=()=>view.scrollBy({left:view.clientWidth*.65})
function refresh(){arrows()
 pick.disabled=!only&&selected.size<2
 pick.textContent=only?'Volver a la lista':'Comparar selección ('+selected.size+')'
 get('zc-help').textContent=only?'Comparación seleccionada':selected.size<2?'Marca dos o más módulos para verlos juntos.':'Pulsa Comparar selección para verlos juntos.'
 view.querySelectorAll('[data-choice]').forEach(x=>x.closest('[data-module]').classList.toggle('chosen',x.checked))
}
function reset(){only=false;needle.value=sec.value=state.value=mode.value='';selected.clear();plans.clear();render();needle.focus()}
function open(){
 if(d.open)return
 d.showModal();document.documentElement.classList.add('zc-lock');render();(mobile.matches?get('zc-x'):needle).focus()
}
function request(m,i=0){
 const form=document.querySelector('#contacto form'),sel=form.elements.servicio,field=form.elements.mensaje
 const line=(m.venta?'Solicito una cotización de ':'Solicito una demostración de ')+m.name+(m.venta?' · Web · '+(i?'Prepago anual':'Mensual')+' · Total de referencia con IVA en Venezuela '+m.q.monthly[i][2]:'')+'.'
 sel.value=m.venta?'Cotización de módulo':'Demostración de módulo'
 const keep=field.value.split('\n').filter(a=>a!==field.dataset.zc).join('\n')
 field.value=line+(keep?'\n'+keep:'');field.dataset.zc=line;field.dataset.type=sel.value;sel.dispatchEvent(new Event('change',{bubbles:true}))
 if(d.open)d.close()
 location.hash='contacto'
 setTimeout(()=>{form.scrollIntoView({block:'start'});if(!mobile.matches)form.elements.nombre.focus({preventScroll:true})},240)
}
// Las fichas se muestran con :target. Navegar antes de que los enlaces generales sustituyan solo la URL.
window.addEventListener('click',e=>{
 const a=e.target.closest?.('[data-solicitar],[data-go]')
 if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 e.stopPropagation()
 if(a.hasAttribute('data-go')){
   if(d.open)d.close()
   location.hash=a.hash; reveal()
 }else request(find(a.dataset.solicitar),plans.get(a.dataset.solicitar)||0)
},true)
function reveal(){
 const id=location.hash.slice(1)
 if(id==='zyron-map-validacion'){location.replace('#zyron-map-modulos');return}
 if(!id.startsWith('zyron-map-sector-'))return
 const detail=get(id)
 if(!detail?.matches('[data-zyron-sector] details'))return
 detail.open=true
 detail.scrollIntoView({block:'center'})
 detail.querySelector('summary').focus({preventScroll:true})
}
window.addEventListener('hashchange',reveal)
reveal()
op.addEventListener('click',open)
get('zc-x').onclick=()=>d.close()
d.addEventListener('close',()=>{document.documentElement.classList.remove('zc-lock');if(new URL(location.href).searchParams.has('comparar')){const u=new URL(location.href);u.searchParams.delete('comparar');history.replaceState(null,'',u)}})
wide.onclick=()=>{const v=d.classList.toggle('wide');wide.setAttribute('aria-pressed',v);wide.querySelector('span').textContent=v?'Reducir tabla':'Ampliar tabla'}
toggle.onclick=()=>{toggle.setAttribute('aria-expanded',get('zc-filters').classList.toggle('unfold'))}
for(const el of [sec,state,mode])el.onchange=render
needle.oninput=render;get('zc-reset').onclick=reset
pick.onclick=()=>{only=!only;render();if(pick.disabled)needle.focus()}
view.onchange=e=>{
 const x=e.target
 if(x.dataset.choice){
 if(x.checked)selected.add(x.dataset.choice);else selected.delete(x.dataset.choice)
 if(only){if(selected.size<2)only=false;render();(pick.disabled?needle:pick).focus()}else refresh()
 }else if(x.closest('form'))showTotal(x.closest('form'))
}
view.onclick=e=>{
 const b=e.target.closest('[data-act]')
 if(e.target.closest('[data-clear]'))reset()
 if(!b)return
 const m=find(b.dataset.act)
 if(!m.venta)return request(m)
 let form=b.nextElementSibling
 if(form?.tagName==='FORM'){const row=b.closest('[data-module]');row.querySelector('[data-current]').hidden=false;form.remove();b.textContent='Cotizar';return}
 b.insertAdjacentHTML('afterend',quoteForm(m));b.textContent='Cerrar cálculo';form=b.nextElementSibling;form.querySelector('select').selectedIndex=plans.get(m.id)||0;showTotal(form);form.querySelector('select').focus()
}
view.onsubmit=e=>{e.preventDefault();request(find(e.target.dataset.id),e.target.querySelector('select').selectedIndex)}
mobile.addEventListener('change',()=>{if(d.open)render()})
if(new URL(location.href).searchParams.get('estado')==='disponible')state.value='Disponible'
if(new URL(location.href).searchParams.get('comparar')==='1'&&location.hash==='#zyron-map-precios')open()
})();
