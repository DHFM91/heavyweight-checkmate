// ---------------------------------------------------------------------------
// PLAY A FRIEND ONLINE. One player makes a link; whoever opens it plays the other side.
// Only the moves travel, through the relay in online/. Each player's own copy of the game plays the fights,
// so the two can run at different speeds: moves that arrive early wait in a queue.
// Chess rules here and at the relay come from the same engine, and the relay's record is always the true one.
// ---------------------------------------------------------------------------
const RELAY=window.__relay||'https://heavyweight-checkmate.dhfm91.workers.dev';
const DRAWS={stalemate:'Stalemate',draw50:'Draw, 50 moves without progress',draw3:'Draw by repetition',drawMaterial:'Draw, not enough pieces'};
const SEATS='heavyweight-online-v1';
// NET is the current online game, or null:
// code, key (proof of which player you are), ws, st (last state from the relay), live (board is set up), round,
// log (every move known here, in order), queue (moves waiting for their animation), was (settings to put back after)
let NET=null;
const sameMove=(a,b)=>a.from===b.from&&a.to===b.to&&(a.promo||null)===(b.promo||null);
const seats=()=>{try{return JSON.parse(localStorage.getItem(SEATS))||{};}catch(e){return{};}};
function keepSeat(code,key){const s=seats();delete s[code];if(key)s[code]={key,at:Date.now()};for(const k in s)if(Date.now()-s[k].at>30*864e5)delete s[k];try{localStorage.setItem(SEATS,JSON.stringify(s));}catch(e){}}
// The newest unfinished online game on this device, for getting back in without the link.
const lastSeat=()=>{const s=seats();return Object.keys(s).sort((a,b)=>s[b].at-s[a].at)[0];};
const framed=()=>window.top!==window||!/^https?:$/.test(location.protocol);
const codeInLink=()=>(location.hash.match(/^#game=([a-z2-9]{12})$/)||[])[1];
function setHash(code){try{history.replaceState(null,'',location.pathname+location.search+(code?'#game='+code:''));}catch(e){}}
// On its own web page the game links to itself. Inside another site's frame, or as a file, it links to the relay's copy.
const gameLink=()=>(framed()?RELAY+'/':location.origin+location.pathname)+'#game='+NET.code;
const onlineNow=()=>!!(NET&&NET.live&&S.mode==='online');
const friend=()=>S.side==='w'?'b':'w';

function send(o){if(NET&&NET.ws&&NET.ws.readyState===1&&NET.ready){NET.ws.send(JSON.stringify(o));return true;}return false;}
function connect(){
  const N=NET;if(!N||N.ws&&N.ws.readyState<2)return;clearTimeout(N.retry);
  const ws=N.ws=new WebSocket(RELAY.replace(/^http/,'ws')+'/v1/games/'+N.code);N.ready=false;N.heard=Date.now();
  ws.onopen=()=>{ws.send(JSON.stringify({t:'hello',key:N.key||undefined}));};
  ws.onmessage=e=>{if(N!==NET||ws!==N.ws)return;N.heard=Date.now();if(e.data==='pong')return;let m;try{m=JSON.parse(e.data);}catch(_){return;}N.ready=true;N.tries=0;N.chain=N.chain.then(()=>N===NET&&hear(m)).catch(x=>console.error(x));};
  ws.onclose=e=>{if(N!==NET||ws!==N.ws)return;N.ready=false;if(e.code===4004)return lost();N.tries=(N.tries||0)+1;N.retry=setTimeout(connect,Math.min(15000,500*2**N.tries));say();netPanel();};
}
// Notice dead connections: phones and laptops often drop them without telling the page.
setInterval(()=>{const N=NET;if(!N||!N.ws)return;if(N.ws.readyState===1){if(Date.now()-N.heard>65000){N.ws.onclose({code:1006});N.ws.close();connect();}else if(Date.now()-N.heard>25000)N.ws.send('ping');}},10000);
const wake=()=>{if(NET&&document.visibilityState==='visible'){if(!NET.ws||NET.ws.readyState>1){NET.tries=0;connect();}else if(NET.ws.readyState===1)NET.ws.send('ping');document.title=TITLE;}};
addEventListener('online',wake);document.addEventListener('visibilitychange',wake);
addEventListener('hashchange',()=>{const c=codeInLink();if(c&&(!NET||NET.code!==c))location.reload();});
const TITLE=document.title;
function callBack(){if(document.hidden&&onlineNow()&&!G.over&&cur().turn===S.side)document.title='Your move - '+TITLE;}

async function hear(m){
  if(m.t==='online'){if(NET.st)NET.st.online=m.online;say();netPanel();}
  else if(m.t==='seat'){NET.key=m.key;keepSeat(NET.code,m.key);}
  else if(m.t==='move'){
    if(!NET.live||m.round!==NET.round||m.n>NET.log.length)return void send({t:'hello',key:NET.key});   // missed something: ask for the whole game
    if(m.n===NET.log.length){NET.log.push(m.m);NET.queue.push(m.m);pump();callBack();}}
  else if(m.t==='full')NET.full=true,netPanel();
  else if(m.t==='gone')lost();
  else if(m.t==='state'){
    const s=NET.st=m;
    if(!s.you){if(NET.key){NET.key=null;keepSeat(NET.code);}NET.full=!!(s.teams.w&&s.teams.b);if(!NET.full){S.side=s.teams.w?'b':'w';}await showNet();}
    else if(!s.teams.w||!s.teams.b){S.side=s.you;await showNet();}
    else if(!NET.live||NET.round!==s.round)await begin(s);
    else await catchUp(s);
    say();
  }
}
// ---- setting up
function joinGame(code){
  leave(true);const k=seats()[code];
  NET={code,key:k&&k.key,log:[],queue:[],chain:Promise.resolve(),was:{mode:S.mode==='online'?'cpu':S.mode,side:S.side,teamW:S.teamW,teamB:S.teamB,arena:S.arena}};
  if(before&&menu&&before.mode!=='online')NET.was={mode:before.mode,side:before.side,teamW:before.teamW,teamB:before.teamB,arena:before.arena};
  setHash(code);connect();
}
async function hostGame(){
  const b=$('m-start'),side=S.side,team=side==='w'?S.teamW:S.teamB,arena=S.arena;b.disabled=true;b.textContent='Making the link';$('m-note').textContent='';
  try{
    const r=await fetch(RELAY+'/v1/games',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({team,arena,side})});if(!r.ok)throw r.status;
    const {code,key}=await r.json();keepSeat(code,key);joinGame(code);await showNet();
    b.disabled=false;return;
  }catch(e){b.disabled=false;drawMenu();$('m-note').textContent=e===429?'Too many links made just now. Wait a minute and try again.':'Could not make a link. Check your internet connection and try again.';}
}
// Leave the online game. With quiet, only the connection is dropped; otherwise the settings from before come back too.
function leave(quiet){if(!NET)return;const N=NET;if(N.live&&G.over)keepSeat(N.code);NET=null;clearTimeout(N.retry);if(N.ws){N.ws.onclose=null;try{N.ws.close();}catch(e){}}setHash('');document.title=TITLE;if(!quiet){Object.assign(S,N.was);showOpts();}}
function lost(){if(!NET)return;keepSeat(NET.code);NET.goneFor=true;NET.live=false;showNet();}

// ---- the panel for sharing the link, or for joining
async function showNet(){
  const s=NET.st;if(s){S.mode='online';if(s.teams.w)S.teamW=s.teams.w;if(s.teams.b)S.teamB=s.teams.b;if(!NET.picked&&!s.you&&!NET.full)S[S.side==='w'?'teamW':'teamB']=NET.was[S.side==='w'?'teamW':'teamB'];if(ARENAS[s.arena])S.arena=s.arena;}
  if(!menu)await openMenu();
  if(!NET)return;
  ['start','list','options','moves'].forEach(p=>{$('p-'+p).hidden=true;$('b-'+p).setAttribute('aria-expanded',false);});
  document.body.dataset.panel='net';$('p-net').hidden=false;size();buildWorld();netPanel();preview();
}
function netPanel(){
  if(!NET||$('p-net').hidden)return;const s=NET.st,wait=s&&s.you,open=s&&!s.you&&!NET.full&&!NET.goneFor,mine=S.side==='w'?'teamW':'teamB',theirs=S.side==='w'?'teamB':'teamW',side=S.side==='w'?'the light side and move first':'the dark side and move second';
  $('net-share').hidden=!wait||NET.goneFor;$('net-join').hidden=!open;$('net-go').hidden=!open;$('net-go').disabled=!NET.ready;
  $('net-title').textContent=open?'Join the game':wait&&!NET.goneFor?'Invite a friend':'Play a friend online';
  $('net-text').textContent=NET.goneFor?'This game is no longer available. Links stop working when a game is canceled or left alone for a long time.':NET.full?'This game already has two players. If you are one of them, open the link in the browser you started with.':!s?'Connecting to the game.':
    wait?'Send this link to one person. The game starts when they open it and pick a team.':`Your friend is playing ${TEAMS[S[theirs]].name}. You play ${side}. Pick your team.`;
  if(wait){$('net-link').value=gameLink();$('net-send').hidden=!navigator.share;}
  if(open)$('net-teams').innerHTML=Object.keys(TEAMS).map(t=>`<button class="team" data-t="${t}" aria-pressed="${S[mine]===t}">${swatch(S.side==='b'&&t===S.teamW?recolor(t):TEAMS[t])}${TEAMS[t].name}</button>`).join('');
  $('net-status').textContent=NET.goneFor||NET.full?'':!NET.ready&&NET.tries?'Connection lost. Trying again.':wait?'Waiting for your friend to join. '+(framed()?'If you close this page, use Rejoin in the New game menu to come back.':'Keep this page open, or come back with the same link.'):'';
}
function hideNet(){$('p-net').hidden=true;if(document.body.dataset.panel==='net')document.body.dataset.panel='';size();}
async function cancelNet(){if(NET&&NET.st&&NET.st.you&&!NET.live){send({t:'cancel'});keepSeat(NET.code);}leave();if(before)Object.assign(before,{mode:S.mode,side:S.side,teamW:S.teamW,teamB:S.teamB,arena:S.arena});hideNet();buildWorld();document.body.dataset.panel='start';$('p-start').hidden=false;$('b-start').setAttribute('aria-expanded',true);size();drawMenu();preview();say();}

// ---- playing
async function begin(s){
  NET.live=true;NET.round=s.round;NET.log=s.moves.slice();NET.queue=[];hideNet();
  Object.assign(S,{mode:'online',side:s.you,teamW:s.teams.w,teamB:s.teams.b});if(ARENAS[s.arena]&&!NET.placed){S.arena=s.arena;NET.placed=true;}
  for(const k of['teamW','teamB'])if(!TEAMS[S[k]])S[k]='birch';
  $('end').hidden=true;buildWorld();
  if(s.moves.length||s.over){menu=false;tasks.length=0;closeDrawers();showOpts();await jump(s.moves);setView();finish();}
  else{const N=NET;startGame().then(()=>{if(N===NET)pump();});}
  if(s.you===(s.moves.length%2?'b':'w'))callBack();
}
// Put the board straight to a position, without animations.
async function jump(moves){
  await settle();if(!stageHidden())await closeStage();thinkId++;
  G={states:[E.newState()],moves:[],sans:[],over:null};
  for(const q of moves){const st=cur(),m=E.legalMoves(st,q.from).find(x=>sameMove(x,q));if(!m)break;G.sans.push(E.san(st,m));G.states.push(E.apply(st,m));G.moves.push(m);}
  sel=-1;targets=[];const e=E.status(cur());if(e==='checkmate')G.over={win:cur().turn==='w'?'b':'w',why:'Checkmate'};else if(DRAWS[e])G.over={win:null,why:DRAWS[e]};
  for(const i in units){units[i].remove();delete units[i];}sync();log();say();
}
// Compare our moves with the relay's after a reconnect, then send or play whatever is missing.
async function catchUp(s){
  const N=NET,L=N.log,n=Math.min(L.length,s.moves.length);
  if(L.slice(0,n).some((m,i)=>!sameMove(m,s.moves[i]))||L.length>s.moves.length+1){N.log=s.moves.slice();N.queue=[];await jump(N.log);}
  else if(L.length>s.moves.length){if(s.over||!send({t:'move',round:N.round,n:L.length-1,m:L[L.length-1]})||N.resent===L.length){N.log=s.moves.slice();N.queue=[];await jump(N.log);}N.resent=L.length;}
  else if(s.moves.length>L.length){const add=s.moves.slice(L.length);N.log=s.moves.slice();N.queue.push(...add);if(N.queue.length>2){const last=N.queue[N.queue.length-1];N.queue=[last];await jump(N.log.slice(0,-1));}}
  pump();finish();endAgain();
}
function pump(){
  if(!onlineNow()||busy||menu||!stageHidden())return;
  if(NET.queue.length){const q=NET.queue.shift(),m=E.legalMoves(cur(),q.from).find(x=>sameMove(x,q));if(m)doMove(m);else{NET.log=[];send({t:'hello',key:NET.key});}}
  else finish();
}
// Resigning is the one ending that arrives as a message; the rest follow from the moves.
function finish(){const o=onlineNow()&&NET.st&&NET.st.round===NET.round&&NET.st.over;if(o&&o.why==='Resignation'&&!G.over&&!NET.queue.length&&!busy)endByResign(o.win==='w'?'b':'w');}
function myMove(m){if(onlineNow()){const q={from:m.from,to:m.to,promo:m.promo};NET.log.push(q);send({t:'move',round:NET.round,n:NET.log.length-1,m:q});}return doMove(m);}
function netSay(){
  const mine=cur().turn===S.side;if(!NET)return'';
  if(!NET.ready)return'Connection lost. Reconnecting';
  const away=NET.st&&!NET.st.online[friend()];
  if(mine)return`Your move, ${armyName(S.side)}`+(E.inCheck(cur())?', you are in check':'')+(away?'. Your friend is away':'');
  return away?'Your friend is away. The game continues when they come back':`Waiting for your friend, ${armyName(friend())}`;
}
function endAgain(){
  const on=onlineNow()&&!!G.over;$('e-again').hidden=!on;if(!on)return;const a=NET.st&&NET.st.again||{};
  $('e-again').disabled=!!a[S.side]||!NET.ready;$('e-again').textContent=a[S.side]?'Waiting for your friend':a[friend()]?'Accept Rematch':'Rematch, Swap Sides';
  $('e-again').className=on?'b main':'b';$('e-new').className='b';
}
function wireOnline(){
  $('net-cancel').onclick=cancelNet;$('m-rejoin').onclick=()=>{const c=lastSeat();if(c){joinGame(c);showNet();}};
  $('net-copy').onclick=async()=>{const i=$('net-link');let ok=false;try{await navigator.clipboard.writeText(i.value);ok=true;}catch(e){i.select();try{ok=document.execCommand('copy');}catch(_){}}$('net-copy').textContent=ok?'Copied':'Select the link and copy it';setTimeout(()=>$('net-copy').textContent='Copy link',2000);};
  $('net-send').onclick=()=>navigator.share({title:TITLE,text:'Play me at Heavyweight Checkmate',url:$('net-link').value}).catch(()=>{});
  $('net-link').onfocus=e=>e.target.select();
  $('net-teams').onclick=e=>{const b=e.target.closest('.team');if(!b)return;const m=mirror();S[S.side==='w'?'teamW':'teamB']=b.dataset.t;NET.picked=true;netPanel();document.querySelector(`#net-teams [data-t="${b.dataset.t}"]`).focus({preventScroll:true});preview(m!==mirror()?null:[S.side]);};
  $('net-go').onclick=()=>{if(send({t:'join',team:S[S.side==='w'?'teamW':'teamB']}))$('net-go').disabled=true;};
  $('e-again').onclick=()=>{send({t:'again'});};
  setInterval(pump,400);
}
