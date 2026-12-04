const $=id=>document.getElementById(id);
let busy=false,chatHistory=[],lastQuestion='',lastScope='',answerWriter;
function message(text,type='bot'){const d=document.createElement('div');d.className='chat-message '+type;d.textContent=text;$('chatlog').append(d);$('chatlog').scrollTop=$('chatlog').scrollHeight;return d}
function scope(){$('chatscope').textContent=current?current.name:t('chatScopeAll');$('chatinput').placeholder=current?t('chatPlaceholderPlace'):t('chatPlaceholder')}
window.updateChatScope=scope;
window.openAtlasChat=()=>{$('chatpanel').hidden=false;scope();$('chatinput').focus({preventScroll:true})};$('chatinput').onfocus=()=>{$('chatpanel').hidden=false;scope()};$('chatcollapse').onclick=()=>{$('chatpanel').hidden=true};
function clear(){if(busy)return;$('chatlog').replaceChildren();chatHistory=[];lastQuestion='';lastScope='';message(t('chatHello'));scope()}
$('chatprompt').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('chatinput').value=b.textContent;$('chatform').requestSubmit()});
async function onlineAnswer(q,onDelta){
 const response=await fetch('/api/chat?lang='+lang,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,placeId:current?.id??null,history:chatHistory}),signal:AbortSignal.timeout(90000)});
 if(!response.ok){let error;try{error=(await response.json()).error}catch{}throw Error(error||'connection')}
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',answer='',sources=[],finished=false;
 while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});let end;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1);if(!line)continue;const event=JSON.parse(line);if(event.error)throw Error(event.error);if(event.sources)sources=event.sources;if(event.delta){answer+=event.delta;onDelta(event.delta)}if(event.done)finished=true}if(done)break}
 if(!finished)throw Error('stream_failed');return {answer,sources};
}
$('chatform').onsubmit=async e=>{e.preventDefault();if(busy)return;const q=$('chatinput').value.trim();if(!q)return;window.openAtlasChat();message(q,'user');$('chatinput').value='';if(!records.length){message(t('chatLoadingData'));return}const scopeKey=lang+':'+(current?.id??'all');if(scopeKey!==lastScope){chatHistory=[];lastScope=scopeKey}
if(/^(hola|buenas|bon dia|gracies|gracias|muchas gracias)[!. ]*$/i.test(normalize(q))){message(/graci/.test(normalize(q))?t('chatThanks'):t('chatGreeting'));return}
busy=true;$('chatsend').disabled=true;document.querySelectorAll('[data-lang]').forEach(b=>b.disabled=true);const pending=message('');pending.textContent=t('chatReading');
try{pending.textContent='';answerWriter=typewriter(pending,{speed:1,onUpdate:()=>{const log=$('chatlog');if(log.scrollHeight-log.scrollTop-log.clientHeight<120)log.scrollTop=log.scrollHeight}});const response=await onlineAnswer(q,delta=>answerWriter.append(delta));const result=response.answer;const passages=response.sources.map(s=>{const r=records.find(r=>r.id===s.id);return r&&{r,text:r.paragraphs[s.index]}}).filter(Boolean);if(typeof result!=='string'||!result.trim())throw Error('empty');await answerWriter.finish();chatHistory.push({role:'user',content:q},{role:'assistant',content:result});chatHistory=chatHistory.slice(-4);lastQuestion=q;
const refs=document.createElement('details'),title=document.createElement('summary');title.textContent=t('chatSourceLink');refs.append(title);passages.filter((h,i,all)=>all.findIndex(x=>x.r.id===h.r.id)===i).forEach((h,i)=>{const b=document.createElement('button');b.textContent=h.r.name;b.onclick=()=>{openPlace(h.r);window.showHistory();$('chatpanel').hidden=true};refs.append(b)});pending.append(refs)
}catch(error){answerWriter?.cancel();const ca=lang==='ca';const errors={
not_configured:ca?'El servei encara no està activat al servidor.':'El servicio todavía no está activado en el servidor.',
no_evidence:t('chatNoEvidence'),rate_limit:ca?'Espera un minut abans de tornar a preguntar.':'Espera un minuto antes de volver a preguntar.',
provider_auth:ca?'El servidor no ha pogut autenticar-se amb DeepInfra. Cal revisar la configuració.':'El servidor no ha podido autenticarse con DeepInfra. Hay que revisar la configuración.',
provider_balance:ca?'DeepInfra indica que cal revisar el saldo del servei.':'DeepInfra indica que hay que revisar el saldo del servicio.',
provider_busy:ca?'El servei està ocupat. Torna-ho a provar d’aquí a uns segons.':'El servicio está ocupado. Vuelve a intentarlo en unos segundos.',
provider_timeout:ca?'El servei ha trigat massa a respondre. Torna-ho a provar.':'El servicio ha tardado demasiado en responder. Vuelve a intentarlo.',
empty_response:ca?'El model no ha generat cap resposta. Torna-ho a provar.':'El modelo no ha generado ninguna respuesta. Vuelve a intentarlo.',
output_limit:ca?'La resposta ha arribat al límit de longitud. Pots demanar que continuï.':'La respuesta ha alcanzado el límite de longitud. Puedes pedir que continúe.',
stream_failed:ca?'S’ha interromput la connexió mentre arribava la resposta.':'Se ha interrumpido la conexión mientras llegaba la respuesta.'};
const text=errors[error.message]||t('chatError');if(pending.textContent.trim()){const note=document.createElement('p');note.className='note';note.textContent=text;pending.append(note)}else pending.textContent=text;
}finally{busy=false;$('chatsend').disabled=false;document.querySelectorAll('[data-lang]').forEach(b=>b.disabled=false);}};
window.addEventListener('atlaslanguage',()=>{clear()});clear();scope();
