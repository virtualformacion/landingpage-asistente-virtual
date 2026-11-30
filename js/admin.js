const $=s=>document.querySelector(s),notice=t=>$('#notice').textContent=t;let entries=[],cfg;async function api(p,b){let r=await fetch('/api/'+p,b===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}),x=await r.json();if(!r.ok)throw Error(x.error);return x}function safe(fn){return async e=>{e?.preventDefault?.();try{await fn(e)}catch(x){notice(x.message)}}}async function load(){cfg=await api('admin/config');$('#login').hidden=true;$('#dashboard').hidden=false;let f=$('#config');for(let k of ['knowledge','personality','payments','phone','start','end'])f.elements[k].value=cfg[k];f.elements.enabled.checked=cfg.enabled;$('#days').replaceChildren();['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].forEach((n,i)=>{let l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=i;c.checked=cfg.days.includes(i);l.append(c,n);$('#days').append(l)});await refresh()}$('#loginform').onsubmit=safe(async e=>{await api('login',Object.fromEntries(new FormData(e.target)));e.target.reset();await load()});$('#logout').onclick=safe(async()=>{await api('logout',{});location.reload()});$('#config').onsubmit=safe(async e=>{let f=e.target,c=Object.fromEntries(new FormData(f));c.enabled=f.elements.enabled.checked;c.days=[...$('#days').querySelectorAll('input:checked')].map(x=>Number(x.value));await api('admin/config',c);notice('Configuración guardada')});let deleting=false, listVersion=0;
const clearButton=document.createElement('button');
clearButton.type='button';clearButton.textContent='Limpiar todo';clearButton.style.background='#b42318';
$('#refresh').after(clearButton);
const typeLabel=t=>t==='orders'?'comprobantes':'conversaciones';
async function refresh(){
  const version=++listVersion,type=$('#type').value;
  $('#detail').replaceChildren();entries=[];render();
  const result=await api('admin/list',{type});
  if(version!==listVersion)return;
  entries=result;render();
}
function render(){
  const type=$('#type').value,q=$('#search').value.toLowerCase().replace(/^gmz-/,'');
  $('#items').replaceChildren();
  clearButton.disabled=deleting||!entries.length;
  entries.filter(x=>x.includes(q)).forEach(x=>{
    const id=x.replace(/\.json$/,''),row=document.createElement('div'),b=document.createElement('button'),del=document.createElement('button');
    b.textContent=(type==='orders'?'GMZ-':'')+id.toUpperCase();b.onclick=safe(()=>detail(id));
    del.textContent='Eliminar';del.style.background='#b42318';del.disabled=deleting;
    del.onclick=safe(async()=>{
      if(deleting||!confirm('¿Eliminar este registro de '+typeLabel(type)+'?'))return;
      await withDeletion(async()=>{await api('admin/delete',{type,id});notice('Registro eliminado');});
    });row.append(b,del);$('#items').append(row);
  });
}
async function withDeletion(fn){
  deleting=true;$('#type').disabled=true;$('#refresh').disabled=true;render();
  try{await fn();}finally{deleting=false;$('#type').disabled=false;$('#refresh').disabled=false;await refresh();}
}
clearButton.onclick=safe(async()=>{
  if(deleting||!entries.length)return;
  const type=$('#type').value,ids=entries.map(x=>x.replace(/\.json$/,''));
  if(!confirm('¿Eliminar los '+ids.length+' registros de '+typeLabel(type)+'? No se limita a la búsqueda.'))return;
  if(prompt('Escribe ELIMINAR para confirmar')!=='ELIMINAR')return;
  await withDeletion(async()=>{
    let count=0,failed=0;
    for(let i=0;i<ids.length;i+=10){
      const result=await api('admin/clear',{type,ids:ids.slice(i,i+10),confirm:true});
      count+=result.deleted;failed+=result.failed.length;
      notice('Eliminados: '+count+' · Errores: '+failed);
    }
    notice('Limpieza finalizada. Eliminados: '+count+' · Errores: '+failed);
  });
});
async function detail(id){let type=$('#type').value,o=await api('admin/item',{type,id}),d=$('#detail');if(type!==$('#type').value||deleting)return;d.replaceChildren();if(!o)return;let pre=document.createElement('pre');let {image,mime,...rest}=o;pre.textContent=JSON.stringify(rest,null,2);d.append(pre);if(image){let img=document.createElement('img');img.src='data:'+mime+';base64,'+image;d.append(img);let a=document.createElement('a');a.href=img.src;a.download=o.code; a.textContent='Descargar captura';d.append(a);for(let status of ['Verificado','Rechazado','Pendiente']){let b=document.createElement('button');b.textContent=status;b.onclick=safe(async()=>{await api('admin/status',{id,status});await detail(id)});d.append(b)}}}$('#refresh').onclick=safe(refresh);$('#type').onchange=safe(refresh);$('#search').oninput=render;load().catch(()=>{});
