'use strict';
const $=id=>document.getElementById(id);
let role='Culprit', py=null, state=null, socket=null, online=false, voice=true, lastLines=0, busy=false, roomCode='', serverUrl='';
const roles=['Police','Lawyer','Culprit','Judge'];
const params=new URLSearchParams(location.search);
$('server').value=params.get('server')||(!location.hostname.endsWith('github.io') && location.protocol.startsWith('http')?location.origin:'');
$('room').value=params.get('room')||'';
document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{role=b.dataset.role;document.querySelectorAll('[data-role]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b));});});
function node(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
function status(text){$('status').textContent=text;}
function lock(value){busy=value;for(const id of ['solo','create','join'])$(id).disabled=value;}
function talk(lines){if(!voice||!('speechSynthesis' in window))return;for(const line of lines.slice(-3)){const u=new SpeechSynthesisUtterance(line.text);u.lang='en-IN';u.pitch=line.role==='Judge'?.7:line.role==='Culprit'?1.35:1;u.rate=1.05;speechSynthesis.speak(u);}}
$('voice').onclick=()=>{voice=!voice;$('voice').textContent=voice?'🔊 Voices on':'🔇 Voices off';$('voice').setAttribute('aria-pressed',String(voice));if(!voice&&'speechSynthesis'in window)speechSynthesis.cancel();};
function render(data){
 state=data.game;$('lobby').hidden=true;$('play').hidden=false;$('caseText').textContent=state.case;$('mode').textContent=online?'LIVE MULTIPLAYER • ROOM '+roomCode:'SOLO • PYTHON ENGINE';$('round').textContent=state.round+'/3';$('chaos').textContent=state.chaos;$('suspicion').textContent=state.suspicion;
 $('roomPanel').hidden=!online;$('start').hidden=data.started;$('roomInfo').textContent='Room '+roomCode+' · Send the invite to your friends. Unfilled roles use bots.';
 $('players').replaceChildren();for(const r of roles){const p=node('div',r,'player'+(r===state.role&&data.started&&!state.finished?' active':''));p.append(node('small',data.players[r]||'Python bot'),node('small',state.points[r]+' points'));$('players').append(p);}
 $('log').replaceChildren();for(const line of state.log){const item=node('div','','lineitem');item.append(node('b',line.role),node('p',line.text));$('log').append(item);}$('log').scrollTop=$('log').scrollHeight;
 if(data.started&&state.log.length>lastLines){talk(state.log.slice(lastLines));lastLines=state.log.length;}
 $('moves').replaceChildren();
 $('turn').textContent=!data.started?'Waiting for the trial to begin':state.finished?'Case closed!':state.role===role?'Your turn — choose your next disaster':state.role+' is deciding…';
 if(data.started&&!state.finished&&state.role===role)state.choices.forEach((choice,i)=>{const b=node('button',choice);b.onclick=()=>move(i);$('moves').append(b);});
 if(state.finished){const b=node('button','Back to lobby','primary');b.onclick=reset;$('moves').append(b);}
}
async function getPython(){if(py)return;status('Loading Python runtime… (first visit may take a moment)');await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js';script.onload=resolve;script.onerror=()=>reject(Error('Python download failed. Check your internet connection.'));document.head.append(script);});const runtime=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'});const response=await fetch('engine.py');if(!response.ok)throw Error('Could not load Python game engine.');await runtime.runPythonAsync(await response.text());py=runtime;}
function localData(game){return {started:true,players:{[role]:$('name').value.trim()||'You'},game:JSON.parse(game)};}
$('solo').onclick=async()=>{if(busy)return;lock(true);try{await getPython();online=false;lastLines=0;const seed=crypto.getRandomValues(new Uint32Array(1))[0];const result=py.runPython('local_start('+seed+', '+JSON.stringify(role)+')');render(localData(result));status('');}catch(e){status(e.message+' You can still play the original story game.');}finally{lock(false);}};
function move(i){if(online){if(socket?.readyState===WebSocket.OPEN){socket.send(JSON.stringify({action:'move',choice:i,revision:state.revision}));$('moves').querySelectorAll('button').forEach(b=>b.disabled=true);}}else{try{render(localData(py.runPython('local_move('+JSON.stringify(role)+','+i+','+state.revision+')')));}catch(e){$('turn').textContent=e.message;}}}
function connect(action){if(busy)return;let u;try{u=new URL($('server').value);if(!['http:','https:'].includes(u.protocol))throw Error();}catch{status('Enter your deployed HTTPS Python server URL.');return;}if(location.protocol==='https:'&&u.protocol!=='https:'){status('Use an HTTPS server for the public game.');return;}const name=$('name').value.trim();if(!name){status('Enter a nickname.');return;}serverUrl=u.origin;u.protocol=u.protocol==='https:'?'wss:':'ws:';u.pathname='/ws';u.search='';u.hash='';lock(true);status('Connecting to Python server…');socket=new WebSocket(u);let joined=false;const connection=socket;
const timer=setTimeout(()=>{if(!joined){connection.close();status('Connection timed out. Check the Python server URL.');lock(false);}},12000);
socket.onopen=()=>connection.send(JSON.stringify({action,name,role,code:$('room').value.trim().toUpperCase()}));
socket.onmessage=e=>{if(socket!==connection)return;const data=JSON.parse(e.data);if(data.type==='joined'){joined=true;clearTimeout(timer);online=true;roomCode=data.code;lastLines=0;status('');lock(false);}else if(data.type==='state')render(data);else if(data.type==='error'){if(joined){$('turn').textContent=data.message;$('moves').querySelectorAll('button').forEach(b=>b.disabled=false);}else{status(data.message);clearTimeout(timer);lock(false);connection.close();}}};
socket.onerror=()=>{status('Could not connect. Is your Python server running?');};
socket.onclose=()=>{clearTimeout(timer);lock(false);if(joined&&online)$('turn').textContent='Connection closed. Return to lobby to rejoin.';};}
$('create').onclick=()=>connect('create');$('join').onclick=()=>connect('join');
$('start').onclick=()=>{if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({action:'start'}));};
$('copyRoom').onclick=async()=>{const invite=new URL(location.href);invite.searchParams.set('server',serverUrl);invite.searchParams.set('room',roomCode);try{await navigator.clipboard.writeText(invite.href);$('copyRoom').textContent='Copied!';}catch{$('roomInfo').textContent=invite.href;}};
function reset(){online=false;if(socket)socket.close();socket=null;if('speechSynthesis'in window)speechSynthesis.cancel();lastLines=0;$('play').hidden=true;$('lobby').hidden=false;status('');lock(false);}
$('reset').onclick=reset;
