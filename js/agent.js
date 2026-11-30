(()=>{const root=document.createElement('div');root.id='gamaz-agent';root.innerHTML=`<button id="ga-open">💬 Asistente GAMAZ</button><section hidden id="ga-panel"><header>Asistente GAMAZ · 24/7 <button id="ga-close">×</button></header><div id="ga-log" aria-live="polite"></div><small>No envíes contraseñas ni datos bancarios en texto. Los comprobantes adjuntos serán verificados antes de iniciar la activacion de tu servicio.</small><form id="ga-form"><input id="ga-text" maxlength="1500" placeholder="Escribe tu consulta" required><button>Enviar</button></form><div class="ga-actions"><button id="ga-end" type="button">Finalizar conversación</button><button id="ga-human">Asesor</button><button id="ga-receipt">Adjuntar comprobante</button></div><form id="ga-upload" hidden><input name="name" placeholder="Nombre" maxlength="100"><input name="country" placeholder="País" maxlength="80"><select name="plan"><option>Básico</option><option>Pro</option><option>Ultra</option></select><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required><label><input type="checkbox" required> Acepto revisar mi comprobante para verificar el pago.</label><button>Registrar comprobante</button></form></section>`;document.body.append(root);const $=s=>root.querySelector(s);let session,busy=false,history=[];const storageKey='gamaz-chat-v1';let opened=false;try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(saved){session=saved.session;history=Array.isArray(saved.history)?saved.history:[];opened=!!saved.opened}}catch{}function save(){try{sessionStorage.setItem(storageKey,JSON.stringify({session,history,opened}))}catch{}}async function api(p,b){let r=await fetch('/api/'+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}),x=await r.json();if(!r.ok)throw Error(x.error);return x}function msg(t,who='bot',url,restore=false){if(!restore){history.push({t,who,url});save()}let d=document.createElement('div');d.className='ga-msg '+who;d.textContent=t;$('#ga-log').append(d);if(url){let a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent='Continuar por WhatsApp';d.append(document.createElement('br'),a)}d.scrollIntoView({block:'nearest'})}
function pageContext(){
  const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
  const excluded='#gamaz-agent,script,style,noscript,template,input,textarea,select,[contenteditable],iframe,object,embed,[data-private],[data-ai-exclude]';
  const visible=el=>{for(let n=el;n&&n.nodeType===1;n=n.parentElement){const s=getComputedStyle(n);if(n.hidden||n.getAttribute('aria-hidden')==='true'||s.display==='none'||s.visibility==='hidden')return false}return true};
  const chunks=[];
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const n=walker.currentNode,el=n.parentElement;
    if(el&&!el.closest(excluded)&&visible(el)){const t=clean(n.textContent);if(t)chunks.push(t)}
  }
  // Los planes y FAQ son públicos aunque el visitante no haya abierto su paso.
  const publicText=selector=>Array.from(document.querySelectorAll(selector)).filter(el=>!el.closest(excluded)).map(el=>{const copy=el.cloneNode(true);copy.querySelectorAll(excluded).forEach(n=>n.remove());return clean(copy.textContent)}).filter(Boolean).join('\n');
  const promo=window.APP_CONFIG?.promo;
  const end=Date.parse(promo?.endAt||'');
  const active=promo?.enabled===true&&Number.isFinite(end)&&Date.now()<end;
  const status=clean(document.getElementById('promoStatus')?.textContent);
  const notice=clean(document.getElementById('countdownText')?.textContent);
  const codes=Array.isArray(promo?.discountCodes)?promo.discountCodes.filter(x=>typeof x==='string'&&x.length<=100):[];
  let savedCoupon='';
  try { savedCoupon=localStorage.getItem('promoCoupon_'+(promo?.campaignId||'default'))||''; } catch {}
  const coupon=active?(codes.find(x=>notice.includes(x))||codes.find(x=>x===savedCoupon)||''):'';
  return {visible:chunks.join('\n').slice(0,24000),plans:publicText('#planSelection').slice(0,8000),faq:publicText('.faq-section').slice(0,8000),evaluation:publicText('#evaluacion .step-card:not([data-step="4"]):not(.rejected)').slice(0,6000),promotion:{active,status,endAt:active?String(promo.endAt):'',coupon,notice:active?notice:''}};
}
// Indicador temporal: no se guarda en el historial.
function showTyping(){
  const d=document.createElement('div');
  d.className='ga-msg bot';
  d.id='ga-typing';
  d.style.fontStyle='italic';
  d.style.opacity='0.8';
  d.setAttribute('aria-label','Escribiendo');
  const label=document.createElement('span');
  label.textContent='Escribiendo';
  const dots=document.createElement('span');
  dots.style.display='inline-block';
  dots.style.minWidth='1.5em';
  dots.setAttribute('aria-hidden','true');
  dots.textContent='.';
  d.append(label,dots);
  $('#ga-log').append(d);
  d.scrollIntoView({block:'nearest'});
  let n=1;
  const timer=setInterval(()=>{n=n%3+1;dots.textContent='.'.repeat(n)},400);
  return ()=>{clearInterval(timer);d.remove()};
}
async function run(p,b){if(busy)return;busy=true;let stopTyping=()=>{};try{if(p==='chat')stopTyping=showTyping();if(!session){session=await api('start',{});save()}if(p==='chat'){try{b={...b,page:pageContext()}}catch{ /* El chat sigue funcionando si falla la lectura. */ }}let x=await api(p,{...session,...b});stopTyping();msg(x.text,'bot',x.url)}catch(e){stopTyping();msg(e.message||'Error de conexión')}finally{stopTyping();busy=false}}$('#ga-open').onclick=()=>{opened=true;save();$('#ga-panel').hidden=false;$('#ga-open').hidden=true};$('#ga-close').onclick=()=>{opened=false;save();$('#ga-panel').hidden=true;$('#ga-open').hidden=false};$('#ga-form').onsubmit=e=>{e.preventDefault();if(busy)return;let t=$('#ga-text').value;$('#ga-text').value='';msg(t,'user');run('chat',{text:t})};$('#ga-human').onclick=()=>run('human',{});$('#ga-receipt').onclick=()=>$('#ga-upload').hidden=!$('#ga-upload').hidden;$('#ga-upload').onsubmit=async e=>{e.preventDefault();if(busy)return;let f=new FormData(e.target),file=f.get('file');if(file.size>5000000){msg('La captura debe pesar menos de 5 MB.');return}let data=await new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)});await run('receipt',{image:data.split(',')[1],mime:file.type,name:f.get('name'),country:f.get('country'),plan:f.get('plan')})};const greet=()=>msg('¡Hola! Soy el asistente de GAMAZ. ¿En qué puedo ayudarte acerca de nuestro servicio de Automatizacion de códigos Streaming?');$('#ga-end').onclick=()=>{if(busy||!confirm('¿Deseas finalizar esta conversación?'))return;session=undefined;history=[];$('#ga-log').replaceChildren();$('#ga-text').value='';$('#ga-upload').reset();$('#ga-upload').hidden=true;save();greet()};if(history.length){for(const m of history)msg(m.t,m.who,m.url,true)}else greet();if(opened)$('#ga-open').click()})();
