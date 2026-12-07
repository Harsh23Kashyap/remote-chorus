'use strict';
const $ = id => document.getElementById(id);
let study, current = 64, view = 'case', page = 0, timer = null, token = -1;
const source = {paper:'https://proceedings.mlr.press/v306/liu26fx.html',implementation:'https://github.com/xl1990/Astra/tree/c959791453fb5627027825b019ab20ca9384e6ad'};
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fraction(value) { const [n,d='1'] = String(value).split('/'); return [BigInt(n),BigInt(d)]; }
function compare(a,b) { const [an,ad]=fraction(a),[bn,bd]=fraction(b); const v=an*bd-bn*ad; return v<0n?-1:v>0n?1:0; }
function numeric(value) { const [n,d]=String(value).split('/').map(Number); return n/(d||1); }
function decimal(value) { const x=numeric(value); return x===0?'0.00000':x<.00001?'<0.00001':x.toFixed(5); }
function sha(bytes) { return crypto.subtle.digest('SHA-256',bytes).then(v=>Array.from(new Uint8Array(v),b=>b.toString(16).padStart(2,'0')).join('')); }
function selected() { return study.cases[current-1]; }
function budgetDecision(row) { return row.result.decisions.find(d=>d.budget===$('budget').value); }
function stop() { clearInterval(timer); timer=null; $('play').textContent='Play once'; }
function highlight() {
  document.querySelectorAll('[data-token]').forEach(e=>e.classList.toggle('active',Number(e.dataset.token)===token));
  if(token<0) $('signal-copy').textContent='Eight tokens, partitioned evenly across '+selected().input.devices+' devices. Step through a shared error path.';
  else { const row=selected(); $('signal-copy').textContent='Token '+(token+1)+' belongs to D'+(row.input.owners[token]+1)+'. Its same error reaches the other '+(row.input.devices-1)+' devices; its owner keeps the exact value.'; }
}
function renderCase() {
  stop(); token=-1;
  const {input:c,result:r}=selected();
  $('case-id').value=current; $('case-title').textContent='Case '+String(current).padStart(3,'0')+' · '+c.devices+' devices';
  $('case-caption').textContent=c.profile.replaceAll('_',' ')+' attention · '+c.scale_pattern+' residual scale · '+c.bias_pattern+' residual mean';
  const heads = '<tr><th scope="col">Receiver</th>'+r.attention.map((a,j)=>'<th scope="col" data-token="'+j+'">T'+(j+1)+'<br><small>'+esc(a)+'</small></th>').join('')+'</tr>';
  const rows = Array.from({length:c.devices},(_,i)=>'<tr><th scope="row">D'+(i+1)+'</th>'+c.owners.map((owner,j)=>'<td class="'+(owner===i?'local':'remote')+'" data-token="'+j+'">'+(owner===i?'local':'↳ ε'+(j+1))+'</td>').join('')+'</tr>').join('');
  $('routing').innerHTML='<table class="routing-grid"><caption>Column headers show each token’s exact attention weight.</caption><thead>'+heads+'</thead><tbody>'+rows+'</tbody></table>';
  const specs=[['Independence prediction',r.independent_receipt_mse,''],['Actual shared, uniform',r.uniform_mse,'actual'],['Oracle pooling',r.oracle_mse,'oracle'],['Best single device',r.best_single_mse,'']];
  const max=Math.max(...specs.map(x=>numeric(x[1])));
  $('bars').innerHTML=specs.map(([label,v,cls])=>'<div class="bar-row"><span>'+label+'</span><strong title="Exact: '+esc(v)+'">'+decimal(v)+'</strong><div class="bar-track" aria-hidden="true"><div class="bar-fill '+cls+'" style="--width:'+numeric(v)/max*100+'%"></div></div></div>').join('');
  $('weights').innerHTML=r.oracle_weights.map((w,i)=>'<div class="weight-row"><span>D'+(i+1)+'</span><div class="weight-track" aria-hidden="true"><div class="weight-fill" style="--width:'+numeric(w)*100+'%"></div></div><output title="Exact: '+esc(w)+'">'+(numeric(w)*100).toFixed(2)+'%</output></div>').join('');
  $('weights-copy').textContent=compare(r.oracle_mse,r.uniform_mse)===0?'The oracle ties uniform pooling in this case.':'The oracle shifts weight toward devices whose local exact tokens remove more shared error. Best single: D'+(r.best_single_device+1)+'.';
  $('covariance').innerHTML='<table class="matrix"><caption>Exact covariance in authored value-error units².</caption><thead><tr><th scope="col">Device</th>'+Array.from({length:c.devices},(_,i)=>'<th scope="col">D'+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+r.covariance.map((cells,i)=>'<tr><th scope="row">D'+(i+1)+'</th>'+cells.map((v,j)=>'<td class="'+(i===j?'':'off')+'">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  $('covariance-copy').textContent='Cross-device covariance adds '+r.covariance_penalty+' ('+decimal(r.covariance_penalty)+') to uniform MSE. Shared / independence ratio: '+numeric(r.shared_independent_ratio).toFixed(3)+'×.';
  $('exact').textContent=JSON.stringify({input:c,result:r},null,2);
  $('decisions').innerHTML='<table><thead><tr><th scope="col">Budget</th><th scope="col">Independence accepts</th><th scope="col">Shared uniform accepts</th><th scope="col">Oracle accepts</th></tr></thead><tbody>'+r.decisions.map(d=>'<tr><th scope="row">'+esc(d.budget)+'</th><td>'+yes(d.independence_accept)+'</td><td>'+yes(d.uniform_actual_accept)+'</td><td>'+yes(d.oracle_accept)+'</td></tr>').join('')+'</tbody></table>';
  $('prev').disabled=current===1; $('next').disabled=current===study.cases.length;
  highlight(); renderDecision();
}
function yes(v) { return v?'Yes':'No'; }
function renderDecision() {
  const d=budgetDecision(selected());
  let message=d.false_accept?'Independence accepts, but actual uniform pooling exceeds this budget.':d.uniform_actual_accept?'Actual uniform pooling meets this budget.':'Actual uniform pooling exceeds this budget.';
  message+=' Oracle pooling '+(d.oracle_accept?'meets':'exceeds')+' it; the best single device '+(d.best_single_accept?'meets':'exceeds')+' it.';
  $('consequence').innerHTML='<strong>Budget '+esc(d.budget)+'</strong><br>'+esc(message);
}
function openCase(value,update=true) {
  const valid=/^\d+$/.test(String(value))&&Number(value)>=1&&Number(value)<=study.cases.length;
  $('invalid').hidden=valid; $('case-body').hidden=!valid; $('export-case').disabled=!valid;
  if(!valid) { stop();$('invalid').textContent='Choose a whole-number case from 1 to '+study.cases.length+'. The previous result is hidden until a valid case is opened.';return; }
  current=Number(value); renderCase();
  if(update){const u=new URL(location.href);u.searchParams.set('case',current);history.replaceState(null,'',u);}
  $('status').textContent='Saved case '+current+' loaded. Exact results replayed; no model ran.';
}
function filtered() {
  const device=$('devices').value,property=$('property').value,query=$('search').value.trim().toLowerCase();
  return study.cases.filter(row=>{const c=row.input,r=row.result;return (device==='all'||c.devices===Number(device))&&(!query||(c.profile+' '+c.scale_pattern+' '+c.bias_pattern+' '+c.id).toLowerCase().includes(query))&&(property==='all'||property==='false'&&budgetDecision(row).false_accept||property==='tie'&&compare(r.oracle_mse,r.uniform_mse)===0||property==='improve'&&compare(r.oracle_mse,r.uniform_mse)<0||property==='zero'&&c.bias_pattern==='zero');});
}
function renderCensus() {
  const all=filtered(),pages=Math.max(1,Math.ceil(all.length/12)); page=Math.min(page,pages-1);
  $('census-count').textContent=all.length+' of 162 cases · budget '+$('budget').value+'. MSE in authored value-error units².';
  $('page-count').textContent='Page '+(page+1)+' / '+pages;
  $('back-page').disabled=page===0; $('forward-page').disabled=page>=pages-1; $('export-census').disabled=all.length===0;
  if(!all.length){$('census-table').innerHTML='<p class="empty">No saved cases match these filters. Clear filters to restore the cohort.</p>';return;}
  $('census-table').innerHTML='<table><thead><tr><th scope="col">Case</th><th scope="col">Devices / profile</th><th scope="col">Scale / mean</th><th scope="col">Independent</th><th scope="col">Shared uniform</th><th scope="col">Oracle</th><th scope="col">False acceptance</th></tr></thead><tbody>'+all.slice(page*12,page*12+12).map(({input:c,result:r})=>'<tr><td><button data-open="'+c.id+'">'+String(c.id).padStart(3,'0')+'</button></td><td>'+c.devices+' / '+esc(c.profile)+'</td><td>'+esc(c.scale_pattern)+' / '+esc(c.bias_pattern)+'</td><td>'+decimal(r.independent_receipt_mse)+'</td><td>'+decimal(r.uniform_mse)+'</td><td>'+decimal(r.oracle_mse)+'</td><td>'+yes(budgetDecision({input:c,result:r}).false_accept)+'</td></tr>').join('')+'</tbody></table>';
}
function showView(next) {
  stop();view=next;
  for(const v of ['case','census','methods']) $(v+'-view').hidden=v!==next;
  document.querySelectorAll('[data-view]').forEach(b=>{if(b.dataset.view===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(next==='census')renderCensus();
}
function download(name,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  $('status').textContent='Export prepared: '+name+'.';
}
async function load() {
  $('content').hidden=true;$('load-error').hidden=true;$('status').textContent='Loading and verifying saved study…';
  try {
    const response=await fetch('study.json',{cache:'no-store'});if(!response.ok)throw Error('Study request returned HTTP '+response.status);
    const bytes=await response.arrayBuffer(), expected=document.querySelector('meta[name="study-sha256"]').content;
    if(await sha(bytes)!==expected)throw Error('Saved study checksum does not match this release');
    const data=JSON.parse(new TextDecoder().decode(bytes));
    if(data.schema!=='remote-chorus-browser-v1'||!Array.isArray(data.cases)||data.cases.length!==162||data.cases.some((r,i)=>r.input.id!==i+1||r.result.id!==i+1||r.result.decisions.length!==4))throw Error('Saved study schema is invalid');
    study=data;$('content').hidden=false;
    $('hashes').textContent='Raw scientific results SHA-256: '+study.raw_sha256+'\nProtocol SHA-256: '+study.protocol_sha256+'\nInput SHA-256: '+study.input_sha256+'\nThis browser data file SHA-256: '+expected+'. The export contains a selected record and evidence links; its whole-file hash differs from these source-file hashes.';
    openCase(new URL(location.href).searchParams.get('case')||64,false);showView('case');
  } catch(error) { $('status').textContent='Study unavailable.';$('error-copy').textContent=error.message+'. Retry to request a fresh copy.';$('load-error').hidden=false; }
}
$('retry').addEventListener('click',load);
$('open-case').addEventListener('click',()=>openCase($('case-id').value));
$('case-id').addEventListener('keydown',e=>{if(e.key==='Enter')openCase(e.target.value);});
$('prev').addEventListener('click',()=>openCase(current-1));$('next').addEventListener('click',()=>openCase(current+1));
$('budget').addEventListener('change',()=>{renderDecision();page=0;if(view==='census')renderCensus();});
$('step').addEventListener('click',()=>{stop();token=(token+1)%8;highlight();});
$('play').addEventListener('click',()=>{
  if(timer){stop();return;}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){token=(token+1)%8;highlight();return;}
  token=0;highlight();$('play').textContent='Pause';timer=setInterval(()=>{if(token===7){stop();return;}token++;highlight();},850);
});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
$('theme').addEventListener('click',()=>{const light=document.body.classList.toggle('light');$('theme').textContent=light?'Dark theme':'Light theme';});
for(const id of ['devices','property','search']) $(id).addEventListener(id==='search'?'input':'change',()=>{page=0;renderCensus();});
$('clear').addEventListener('click',()=>{$('devices').value='all';$('property').value='all';$('search').value='';page=0;renderCensus();});
$('back-page').addEventListener('click',()=>{page--;renderCensus();});$('forward-page').addEventListener('click',()=>{page++;renderCensus();});
$('census-table').addEventListener('click',e=>{const button=e.target.closest('[data-open]');if(button){openCase(button.dataset.open);showView('case');$('case-title').scrollIntoView({block:'start'});}});
$('export-case').addEventListener('click',()=>{const row=selected();download('remote-chorus-case-'+String(current).padStart(3,'0')+'.json',JSON.stringify({schema:'remote-chorus-export-v1',kind:'saved exact authored case; no model execution',case:row,selected_budget:$('budget').value,decision:budgetDecision(row),source,raw_sha256:study.raw_sha256,protocol_sha256:study.protocol_sha256,input_sha256:study.input_sha256},null,2)+'\n','application/json');});
$('export-census').addEventListener('click',()=>{const rows=[['case','devices','attention_profile','residual_scale','residual_mean','independent_mse','shared_uniform_mse','oracle_mse','budget','false_acceptance']];for(const {input:c,result:r} of filtered())rows.push([c.id,c.devices,c.profile,c.scale_pattern,c.bias_pattern,r.independent_receipt_mse,r.uniform_mse,r.oracle_mse,$('budget').value,budgetDecision({input:c,result:r}).false_accept]);download('remote-chorus-census.csv',rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n','text/csv');});
load();
