// ---------------------------------------------------------------------------
// GAME: rules, input, opponent, panels
// ---------------------------------------------------------------------------
const E=makeEngine(),$=i=>document.getElementById(i),KEY='battle-board-v1';
const colorOf=p=>p===p.toUpperCase()?'w':'b';
let G={states:[E.newState()],moves:[],sans:[],over:null},units={},sel=-1,targets=[],busy=false,cursor=-1,flipped=false,thinkId=0,booted=false;
// Shown to players as 1 to 6. S.level and the engine count from 0, so saved games keep their level.
const LEVELS=['1, very easy','2, easy','3, casual','4, steady','5, strong','6, expert'];for(const i of['level','m-level'])$(i).innerHTML=LEVELS.map((n,k)=>`<option value="${k}">${n}</option>`).join('');
const cur=()=>G.states[G.states.length-1];
const nameOf=(c,r)=>{const A=army(c);return A.names?A.names[r]:NAME[r];};
const armyName=c=>army(c).name+(mirror()?c==='w'?' (light)':' (dark)':'');

function spawn(color,role,pos,where=gameGroup){const u=new Unit(color,role);u.pos.copy(pos);where.add(u.root);label(u);return u;}
const glyph={};
function label(u){if(u.tag){u.root.remove(u.tag);u.tag=null;}if(!S.labels)return;const k=u.color+u.role;
  if(!glyph[k]){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle=u.color==='w'?'#fff':'#14131c';x.beginPath();x.arc(48,48,44,0,7);x.fill();x.fillStyle=u.color==='w'?'#14131c':'#fff';x.font='700 58px Figtree,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(u.role,48,52);glyph[k]=new T3.SpriteMaterial({map:new T3.CanvasTexture(c),depthTest:false});}
  u.tag=new T3.Sprite(glyph[k]);u.tag.scale.setScalar(.34);u.tag.position.y=1.62;u.root.add(u.tag);}
// Make the figures match the rules state exactly. Runs after every scene, so no animation can desync the board.
function sync(){const b=cur().b;for(let s=0;s<64;s++){let u=units[s];const p=b[s];
    if(u&&(!p||!u.alive||u.color!==colorOf(p)||u.role!==p.toUpperCase())){u.remove();u=null;delete units[s];}
    if(p&&!u)u=units[s]=spawn(colorOf(p),p.toUpperCase(),sqPos(s));
    if(u){u.pos.copy(sqPos(s));u.root.visible=true;}}
  const keep=new Set(Object.values(units));for(const o of[...gameGroup.children])if(!keep.has(o.userData.unit))o.userData.unit.remove();
  moods();marks();}
function moods(){for(const s in units){const u=units[s];const st=cur();u.loop(+s===sel?'ready':u.role==='K'&&!G.over&&u.color===st.turn&&E.inCheck(st)?'nervous':'idle');}}
function marks(){
  markGroup.clear();if(!stageHidden())return;const T=arena(),st=cur();
  const tile=(s,c,o)=>{const m=new T3.Mesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({color:new T3.Color(c).convertSRGBToLinear(),transparent:true,opacity:o,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(sqPos(s)).setY(.006);markGroup.add(m);};
  const ring=(s,c,a,b)=>{const m=new T3.Mesh(new T3.RingGeometry(a,b,36),new T3.MeshBasicMaterial({color:new T3.Color(c).convertSRGBToLinear(),depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(sqPos(s)).setY(.014);markGroup.add(m);};
  const l=G.moves[G.moves.length-1];if(l){tile(l.from,T.accent,.3);tile(l.to,T.accent,.45);}
  if(E.inCheck(st)&&!G.over)ring(st.b.indexOf(st.turn==='w'?'K':'k'),'#ff2d3d',.36,.48);
  if(sel>=0){tile(sel,T.accent,.75);for(const m of targets)m.captured?ring(m.to,'#ff2d3d',.38,.48):ring(m.to,T.accent,0,.15);}
  if(cursor>=0)ring(cursor,'#ffffff',.42,.46);
}
const human=()=>S.mode==='two'||(S.mode==='cpu'&&cur().turn===S.side)||(onlineNow()&&cur().turn===S.side&&!NET.queue.length);
function kindOf(m){if(m.flag==='ep')return'passant';if(m.piece.toUpperCase()==='N')return'leap';return Math.max(Math.abs((m.from&7)-(m.to&7)),Math.abs((m.from>>3)-(m.to>>3)))===1?'close':'ranged';}

async function doMove(m){
  if(busy)return;busy=true;sel=-1;targets=[];cursor=-1;const st=cur(),nx=E.apply(st,m),a=units[m.from],san=E.san(st,m),dest=sqPos(m.to);moods();marks();say();
  try{
    if(m.captured){const v=units[m.capSq];if(S.battles==='off'){dust(v.pos);v.remove();await moveScene(a,dest);}else await captureScene(a,v,kindOf(m),dest);delete units[m.capSq];}
    else if(m.flag.startsWith('castle')){const k=m.flag==='castleK',r0=m.from+(k?3:-4),r1=m.from+(k?1:-1),r=units[r0];await castleScene(a,r,dest,sqPos(r1));delete units[r0];units[r1]=r;}
    else await moveScene(a,dest);
    delete units[m.from];units[m.to]=a;
    if(m.promo)units[m.to]=await promoteScene(a,p=>spawn(a.color,m.promo.toUpperCase(),p));
  }catch(e){console.error(e);endShot();}
  G.states.push(nx);G.moves.push(m);G.sans.push(san);
  const s=E.status(nx);
  if(s==='check'){sync();sfx('check');const k=nx.b.indexOf(nx.turn==='w'?'K':'k'),at=E.attackers(nx,k,st.turn);if(at.length&&S.battles==='full'){const u=units[at[0]];await face(u,units[k].pos);await u.play('threat');await home(u);}}
  else if(s==='checkmate'){G.over={win:st.turn,why:'Checkmate'};sync();const kq=nx.b.indexOf(nx.turn==='w'?'K':'k'),at=E.attackers(nx,kq,st.turn);
    const q=at.includes(m.to)?m.to:at[0],u=units[q],k=units[kq],d=Math.max(Math.abs((q&7)-(kq&7)),Math.abs((q>>3)-(kq>>3)));
    try{await mateScene(u,k,u.role==='N'?'leap':d===1?'close':'ranged');}catch(e){console.error(e);endShot();}
    delete units[kq];for(const i in units)wait(Math.random()*.4).then(()=>units[i]&&(units[i].color===st.turn?units[i].loop('cheer'):units[i].play('kneel')));}
  else if(s!=='play'){G.over={win:null,why:DRAWS[s]};sync();
    for(const c of['K','k']){const u=units[nx.b.indexOf(c)];if(u)u.play(s==='stalemate'&&colorOf(c)===nx.turn?'trapped':'lower');}}
  else sync();
  if(G.over)marks();
  turbo=false;busy=false;save();say();log();next();
}
// Two players on one screen: swing the board round to whoever moves next.
function faceTurn(){if(S.mode!=='two'||!S.turnBoard||G.over)return;const f=cur().turn==='b';if(f!==flipped){flipped=f;orbit.yaw+=180;}}
function next(){if(!busy&&stageHidden())faceTurn();if(S.mode==='online')return pump();if(busy||G.over||human()||!stageHidden())return;const id=++thinkId;say();think(cur(),S.level).then(m=>{if(id===thinkId&&m&&!busy&&stageHidden())doMove(m);});}
// The opponent thinks in a worker so the figures keep moving; without workers it thinks on the page.
let worker=null,jobs={};
try{worker=new Worker(URL.createObjectURL(new Blob([makeEngine.toString()+';const E=makeEngine();onmessage=e=>postMessage({id:e.data.id,m:E.best(e.data.s,e.data.l)})'],{type:'text/javascript'})));
  worker.onmessage=e=>{jobs[e.data.id]&&jobs[e.data.id].r(e.data.m);delete jobs[e.data.id];};worker.onerror=()=>{worker=null;for(const i in jobs)jobs[i].r(E.best(jobs[i].s,Math.min(3,jobs[i].l)));jobs={};};}catch(e){worker=null;}
let jobN=0;const think=(s,l)=>Promise.all([worker?new Promise(r=>{const id=++jobN;jobs[id]={r,s,l};worker.postMessage({id,s,l});}):new Promise(r=>setTimeout(()=>r(E.best(s,Math.min(3,l))),60)),new Promise(r=>setTimeout(r,350))]).then(x=>x[0]);

// ---- choosing and ordering
let pendingPromo=null;
function click(s){
  if(busy){turbo=true;return;}if(!human()||G.over)return;const st=cur(),p=st.b[s];
  if(sel>=0){const ms=targets.filter(m=>m.to===s);
    if(ms.length>1){pendingPromo=ms;$('promo').hidden=false;$('promo').querySelector('button').focus();return;}
    if(ms.length)return void myMove(ms[0]);
    if(!p||colorOf(p)!==st.turn){const u=units[sel];if(s!==sel)u.play('refuse');sel=-1;targets=[];moods();marks();return;}}
  if(p&&colorOf(p)===st.turn&&s!==sel){sel=s;targets=E.legalMoves(st,s);sfx('step');}else{sel=-1;targets=[];}
  moods();marks();say();
}
function choosePromo(r){$('promo').hidden=true;const m=pendingPromo&&pendingPromo.find(x=>x.promo===r);pendingPromo=null;if(m&&human())myMove(m);}
const ray=new T3.Raycaster();
function pick(x,y){const r=$('view').getBoundingClientRect();ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},camera);
  const sqOf=p=>{const c=Math.floor(p.x+4),w=Math.floor(p.z+4);return c<0||c>7||w<0||w>7?-1:w*8+c;};
  const f=ray.ray.intersectPlane(new T3.Plane(V3(0,1,0),0),V3()),ground=f?sqOf(f):-1;
  if(targets.some(m=>m.to===ground))return ground;                       // a marked square always wins
  const h=ray.intersectObjects(gameGroup.children,true).find(i=>i.object.isMesh);
  if(h){let o=h.object;while(o&&!o.userData.unit)o=o.parent;if(o)return sqOf(o.position);}return ground;}
const view=$('view'),ptr=new Map();let drag=0,pinch=0;
view.addEventListener('pointerdown',e=>{try{view.setPointerCapture(e.pointerId);}catch(_){}ptr.set(e.pointerId,[e.clientX,e.clientY]);drag=ptr.size>1?99:0;if(AC)AC.resume();else if(S.sound)try{AC=new(window.AudioContext||webkitAudioContext)();}catch(_){}});
view.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
  if(ptr.size===1){drag+=Math.abs(dx)+Math.abs(dy);if(drag>9){orbit.yaw-=dx*.35;orbit.pitch=Math.min(86,Math.max(14,orbit.pitch+dy*.28));}}
  ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;}});
const lift=e=>{const had=ptr.delete(e.pointerId);pinch=0;if(had&&e.type==='pointerup'&&drag<=9&&!ptr.size){if(!stageHidden())return;const s=pick(e.clientX,e.clientY);if(busy)turbo=true;else if(s>=0){cursor=-1;click(s);}}};
view.addEventListener('pointerup',lift);view.addEventListener('pointercancel',lift);
const zoom=k=>orbit.dist=Math.min(24,Math.max(5,orbit.dist*k));
view.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.08:.93);},{passive:false});
view.addEventListener('keydown',e=>{const d={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(d){e.preventDefault();if(cursor<0)cursor=sel>=0?sel:flipped?12:52;else{const q=flipped?-d:d,n=cursor+q;if(n>=0&&n<64&&!(Math.abs(q)===1&&(n>>3)!==(cursor>>3)))cursor=n;}marks();const p=cur().b[cursor];$('live').textContent='abcdefgh'[cursor&7]+(8-(cursor>>3))+(p?', '+armyName(colorOf(p))+' '+NAME[p.toUpperCase()]:'');}
  else if((e.key==='Enter'||e.key===' ')&&cursor>=0){e.preventDefault();const c=cursor;click(c);if(!busy){cursor=c;marks();}}
  else if(e.key==='Escape'){sel=-1;targets=[];cursor=-1;moods();marks();}});

// ---- panels
function say(){const st=cur();let t;
  if(menu)t=!NET?'Choose your teams':NET.st&&NET.st.you?'Waiting for your friend to join':NET.full||NET.goneFor?'Game not available':NET.st?'Pick your team':'Connecting';else if(!stageHidden())t='Animation viewer';
  else if(G.over)t=G.over.win?`${G.over.why}. ${armyName(G.over.win)} win.`:G.over.why;
  else{const c=E.inCheck(st)&&!busy,who=S.mode==='two'?`Player ${st.turn==='w'?1:2}, `:'';t=S.mode==='cpu'&&!human()&&!busy?`${armyName(st.turn)} are thinking`:`${who}${armyName(st.turn)} to move`;if(S.mode==='online')t=netSay();if(busy)t='Tap the board to skip ahead';if(c&&S.mode!=='online')t+=', in check';if(sel>=0)t=`${nameOf(st.turn,st.b[sel].toUpperCase())}: ${targets.length?targets.length+(targets.length===1?' move':' moves'):'no moves'}`;}
  $('say').textContent=t;$('undo').disabled=!G.moves.length||S.mode==='online';$('resign').disabled=!!G.over||S.mode==='watch'||!stageHidden();if($('resign').disabled)$('ask').hidden=true;armies();endScreen();}

// ---------------------------------------------------------------------------
// ARMY STRENGTH: what each side has left, and small portraits of its dead pieces.
// Bishops count 3.5, a house rule, on purpose.
// ---------------------------------------------------------------------------
const WORTH={P:1,N:3,B:3.5,R:5,Q:9,K:0};
const faces={};let faceKit=null;
function face2d(color,role){                       // a portrait taken from the real model, drawn once and kept
  const key=teamKey(color)+role;if(faces[key])return faces[key];const N=96;
  if(!faceKit){const s=new T3.Scene(),l=new T3.DirectionalLight('#ffffff',.8),t=new T3.WebGLRenderTarget(N,N);l.position.set(2,3,4);s.add(new T3.HemisphereLight('#ffffff','#99a0bb',.75),l);t.texture.encoding=T3.sRGBEncoding;faceKit={s,t,c:new T3.OrthographicCamera(-.37,.37,.37,-.37,.1,10)};}
  const {s,t,c}=faceKit,u=new Unit(color,role);u.t=0;u.yaw=.45;u.ring.visible=false;u.apply(1);u.ring.visible=false;s.add(u.root);
  const y=u.h*(role==='B'?1.16:role==='K'?1.1:role==='P'?1.0:1.07);c.position.set(0,y+.35,4);c.lookAt(0,y,0);
  const col=new T3.Color(),al=renderer.getClearAlpha();renderer.getClearColor(col);
  renderer.setRenderTarget(t);renderer.setClearColor('#000000',0);renderer.clear();renderer.render(s,c);
  const px=new Uint8Array(N*N*4);renderer.readRenderTargetPixels(t,0,0,N,N,px);renderer.setRenderTarget(null);renderer.setClearColor(col,al);s.remove(u.root);
  const cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d'),im=x.createImageData(N,N);
  for(let r=0;r<N;r++)im.data.set(px.subarray((N-1-r)*N*4,(N-r)*N*4),r*N*4);x.putImageData(im,0,0);return faces[key]=cv.toDataURL();}
let armyKey='';
function armies(){
  const on=S.strength&&!menu&&stageHidden();$('armies').hidden=!on;if(!on)return;
  const b=cur().b,dead={w:{},b:{}},left={w:0,b:0};
  for(const p of b)if(p)left[colorOf(p)]+=WORTH[p.toUpperCase()];
  for(const m of G.moves)if(m.captured){const c=colorOf(m.captured),r=m.captured.toUpperCase();dead[c][r]=(dead[c][r]||0)+1;}
  const key=JSON.stringify([left,dead,teamKey('w'),teamKey('b')]);if(key===armyKey)return;armyKey=key;
  for(const c of['w','b']){const o=c==='w'?'b':'w',lead=left[c]-left[o],D=['Q','R','B','N','P'].filter(r=>dead[c][r]);
    $('a-'+c).innerHTML=`<b>${armyName(c)}</b><strong>${left[c]}${lead>0?` <small>+${lead}</small>`:''}</strong><div>${D.map(r=>`<span><img src="${face2d(c,r)}" alt="${dead[c][r]} dead ${NAME[r].toLowerCase()}${dead[c][r]>1?'s':''}">${dead[c][r]>1?`<i>×${dead[c][r]}</i>`:''}</span>`).join('')}</div>`;
    $('a-'+c).setAttribute('aria-label',`${armyName(c)}, army strength ${left[c]}`);}}

// ---------------------------------------------------------------------------
// END OF GAME: once a game is over the toolbar is switched off and a card in the
// middle of the screen offers the only three things left to do.
// ---------------------------------------------------------------------------
let endTimer=0;
const canEnd=()=>G.over&&!menu&&!busy&&stageHidden();
function endScreen(){
  $('bar').inert=!!G.over||!$('p-net').hidden;clearTimeout(endTimer);
  if(!canEnd()){$('end').hidden=true;return;}
  if($('end').hidden)endTimer=setTimeout(()=>{if(!canEnd())return;
    G.shown=true;closeDrawers();$('e-why').textContent=G.over.why.split(',')[0];
    const n=Math.ceil(G.moves.length/2),moves=n+(n===1?' move':' moves');
    $('e-who').textContent=G.over.win?armyName(G.over.win)+' win'+(n?' in '+moves:''):`${G.over.why.includes(',')?G.over.why.split(', ')[1]+', ':'No winner, '}${moves}`;
    $('e-new').className='b main';endAgain();$('e-play').hidden=false;$('e-bye').hidden=true;$('e-copy').textContent=COPY;$('e-text').hidden=true;$('end').hidden=false;($('e-again').hidden?$('e-new'):$('e-again')).focus({preventScroll:true});},G.shown?250:2000);
}
function closeDrawers(){document.body.dataset.panel='';['start','list','options','moves'].forEach(p=>{$('p-'+p).hidden=true;$('b-'+p).setAttribute('aria-expanded',false);});size();}
// The whole game as PGN, the standard chess notation that other chess programs can replay.
function pgn(){
  const res=!G.over?'*':G.over.win?G.over.win==='w'?'1-0':'0-1':'1/2-1/2',d=new Date(),two=n=>String(n).padStart(2,'0');
  const who=c=>S.mode==='two'||S.mode==='online'?c==='w'?'Player 1':'Player 2':S.mode==='cpu'&&S.side===c?'Player':'Computer, level '+(S.level+1);
  const bot=S.mode==='two'?'':S.mode==='online'?', online':`, computer level ${LEVELS[S.level].replace(', ',' (')})`;
  const tags=[['Event','Heavyweight Checkmate'+bot],['Site','?'],['Date',`${d.getFullYear()}.${two(d.getMonth()+1)}.${two(d.getDate())}`],['Round','-'],['White',who('w')],['Black',who('b')],['Result',res],['WhiteTeam',TEAMS[S.teamW].name],['BlackTeam',TEAMS[S.teamB].name]];
  if(G.over)tags.push(['PlyCount',String(G.sans.length)]);
  // One numbered move per line, White then Black. Chess programs treat line breaks and extra spaces as a single space.
  const rows=[];for(let i=0;i<G.sans.length;i+=2)rows.push(`${String(i/2+1).padStart(3)}. ${G.sans[i].padEnd(8)}${G.sans[i+1]||''}`.trimEnd());
  rows.push((G.over&&G.over.why==='Resignation'?`{${G.over.win==='w'?'Black':'White'} resigns} `:'')+res);
  return tags.map(([k,v])=>`[${k} "${v}"]`).join('\n')+'\n\n'+rows.join('\n')+'\n';
}
const COPY='Copy Full Game Notation';
async function copyGame(){
  const t=pgn(),box=$('e-text');let ok=false;
  try{await navigator.clipboard.writeText(t);ok=true;}catch(e){}
  if(!ok){box.value=t;box.hidden=false;box.select();try{ok=document.execCommand('copy');}catch(e){}if(ok)box.hidden=true;}   // sites that frame the game often block the first way
  $('e-copy').textContent=ok?'Copied':'Select the text below and copy it';if(ok){$('e-copy').focus({preventScroll:true});setTimeout(()=>$('e-copy').textContent=COPY,2000);}
}
// Browsers only let a page close its own tab in some cases. Where they refuse, say so plainly.
function quit(){
  if(NET){keepSeat(NET.code);leave();}
  try{localStorage.setItem(KEY,JSON.stringify({S,moves:[],over:null}));}catch(e){}
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  window.close();
  setTimeout(()=>{$('e-play').hidden=true;$('e-bye').hidden=false;$('e-back').focus({preventScroll:true});},300);
}
function log(){const o=$('log');o.textContent='';for(let i=0;i<G.sans.length;i+=2){const l=document.createElement('li');l.textContent=G.sans[i]+(G.sans[i+1]?'   '+G.sans[i+1]:'');o.append(l);}if(!G.sans.length)o.innerHTML='<p>No moves yet.</p>';o.scrollTop=1e6;}
// An online game lives at the relay, so only the settings are saved here and any earlier local game is kept.
function save(){try{if(S.mode==='online'){if(!NET)return;const d=JSON.parse(localStorage.getItem(KEY))||{moves:[],over:null};d.S={...S,...NET.was};localStorage.setItem(KEY,JSON.stringify(d));return;}localStorage.setItem(KEY,JSON.stringify({S,moves:G.moves,over:G.over}));}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(!d)return false;Object.assign(S,d.S);if(S.mode==='online')S.mode='cpu';if(!d.S.skill5){S.level={1:2,2:4,3:5}[d.S.level]||3;S.skill5=true;}
  if(!d.S.pace2){S.speed=d.S.speed===2.5?2.5:1.5;S.pace2=true;}if(d.over&&d.over.why==='Surrender')d.over.why='Resignation';
  const old={mannequins:['birch','mahogany','studio'],angels:['angels','demons','furnace'],cops:['cops','robbers','alley'],machines:['humans','machines','lagoon']}[S.theme];
  if(old&&!d.S.teamW)[S.teamW,S.teamB,S.arena]=old;delete S.theme;for(const k of['teamW','teamB'])if(!TEAMS[S[k]])S[k]='birch';if(!ARENAS[S.arena])S.arena='studio';
  for(const m of d.moves){const st=cur(),ok=E.legalMoves(st,m.from).find(x=>x.to===m.to&&x.promo===m.promo);if(!ok)break;G.sans.push(E.san(st,ok));G.states.push(E.apply(st,ok));G.moves.push(ok);}
  if(d.moves.length===G.moves.length)G.over=d.over;return G.moves.length>0;}catch(e){return false;}}
async function settle(){thinkId++;turbo=true;while(busy)await new Promise(r=>setTimeout(r,15));turbo=false;endShot();}
function setView(){flipped=((S.mode==='cpu'||S.mode==='online')&&S.side==='b')||(S.mode==='two'&&S.turnBoard&&cur().turn==='b');orbit.yaw=flipped?180:0;orbit.pitch=52;orbit.dist=15;}
async function newGame(){await settle();await closeStage();thinkId++;G={states:[E.newState()],moves:[],sans:[],over:null};sel=-1;targets=[];for(const s in units){units[s].remove();delete units[s];}setView();save();log();await entrance();next();}
async function entrance(){busy=true;sync();say();const all=[];for(const s in units){const r=s>>3,c=s&7;all.push(dropIn(units[s],2.4,(r===0||r===7?0:.35)+c*.05));}await Promise.all(all);busy=false;turbo=false;say();}
async function undo(){if(!G.moves.length||S.mode==='online')return;await settle();await closeStage();thinkId++;const back=()=>{G.states.pop();G.moves.pop();G.sans.pop();};G.over=null;back();if(S.mode==='cpu'&&!human()&&G.moves.length)back();sel=-1;targets=[];sync();for(const s in units){const u=units[s];u.yaw=u.color==='w'?Math.PI:0;}save();log();say();next();}
// Resigning asks first, since it cannot be undone.
function askResign(){if($('resign').disabled)return;const c=S.mode==='two'?cur().turn:S.side;$('ask-who').textContent=S.mode==='two'?`${armyName(c)}: resign this game?`:'Resign this game?';$('ask').hidden=false;$('ask-no').focus({preventScroll:true});}
async function resign(){$('ask').hidden=true;if(G.over||!stageHidden())return;if(S.mode==='online')return void send({t:'resign'});await endByResign(S.mode==='cpu'?S.side:cur().turn);}
async function endByResign(c){await settle();thinkId++;if(G.over)return;G.over={win:c==='w'?'b':'w',why:'Resignation'};sel=-1;targets=[];sync();const k=units[cur().b.indexOf(c==='w'?'K':'k')];if(k)k.play('kneel');for(const i in units)if(units[i].color!==c)units[i].loop('cheer');save();say();}

// ---------------------------------------------------------------------------
// ANIMATION VIEWER: every row of the list can be played on an empty board
// ---------------------------------------------------------------------------
const LIST=buildManifest(),TIER={1:'Core',2:'Next',3:'Deluxe'};let playing=0,viewSide='w';
const put=(c,r,x,z,yaw)=>{const u=spawn(c,r,V3(x,0,z),stageGroup);if(yaw!=null)u.yaw=yaw*RAD;return u;};
async function openStage(){if(!stageHidden())return;await settle();sel=-1;targets=[];gameGroup.visible=false;stageGroup.visible=true;group=stageGroup;marks();say();$('back').hidden=menu;}
async function closeStage(){if(stageHidden())return;playing++;turbo=true;await new Promise(r=>setTimeout(r,60));turbo=false;for(const o of[...stageGroup.children])o.userData.unit.remove();endShot();stageGroup.visible=false;gameGroup.visible=true;group=gameGroup;$('back').hidden=true;document.querySelectorAll('.row.on').forEach(x=>x.classList.remove('on'));sync();say();next();}
async function playRow(id){
  await openStage();const my=++playing;tasks.length=0;endShot();for(const o of[...stageGroup.children])o.userData.unit.remove();for(const b of bits.splice(0))fxGroup.remove(b.m);fxGroup.clear();turbo=false;
  document.querySelectorAll('.row').forEach(x=>x.classList.toggle('on',x.dataset.id===id));
  const c=viewSide,o=c==='w'?'b':'w',f=c==='w'?-1:1,y=c==='w'?180:0,p=id.split('.'),solo=(r='P')=>{const u=put(c,r,.5,.5,y);cast=[u];shot={yaw:c==='w'?145:35,pitch:16,dist:4.3,x:.5,y:.55,z:.5};return u;};
  const board=()=>{shot=null;};const g=p[0];
  if(g==='idle')solo(p[1]);
  else if(g==='ready')solo(p[1]).loop('ready');
  else if(g==='fidget'){const u=solo(p[1]);await wait(.4);await u.play(id);}
  else if(g==='move'){const r=p[1],d={P:[0,1],N:[1,2],B:[3,3],R:[0,4],Q:[3,3],K:[1,0]}[r],u=put(c,r,-.5,-f*1.5,y),to=V3(-.5+d[0],0,-f*1.5+f*d[1]);cast=[u];fightCam(u.pos,to,true);await wait(.5);await moveScene(u,to);}
  else if(id==='turn'){const u=solo('Q');for(let i=1;i<=8;i++){await wait(.25);const a=i*45*RAD+y*RAD;await face(u,V3(.5+Math.sin(a),0,.5+Math.cos(a)));if(my!==playing)return;}}
  else if(g==='atk'){const r=p[1],k=p[2],u=put(c,r,.5,-f*(k==='close'?.5:1.5),y),v=put(o,'P',k==='leap'?1.5:.5,f*(k==='close'?.5:k==='leap'?.5:2.5),y+180);cast=[u,v];fightCam(u.pos,v.pos,k!=='close');await wait(.6);if(k==='close')u.pos.z+=f*.28;await face(u,v.pos);await strike(u,v,k,true,DEATH[r].P);}
  else if(g==='def'){const u=solo(p[1]);await wait(.5);sfx('clang');if(p[1]!=='N')sparks(chest(u));await u.play(OPENING[p[1]]);}
  else if(g==='death'){const u=solo('P');await wait(.6);sparks(chest(u));await defeat(u,p[1],V3(1,0,0));}
  else if(g==='win'){const u=solo(p[1]);await wait(.4);await u.play(id);}
  else if(id==='cap.P.P.passant'){const a=put(c,'P',.5,-f*.5,y),v=put(o,'P',1.5,-f*.5,y+180);cast=[a,v];await wait(.4);await captureScene(a,v,'passant',V3(1.5,0,f*.5),true);}
  else if(g==='cap'||g==='mate'){const mate=g==='mate',r=p[1],vr=mate?'K':p[2],k=p[mate?2:3],diag=r==='P'||r==='B',n=k==='close'?1:4;
    const a=put(c,r,k==='leap'?-.5:diag?-n/2:.5,-f*(k==='leap'?1:n/2),y),v=put(o,vr,k==='leap'?.5:diag?n/2:.5,f*(k==='leap'?1:n/2),y+180);cast=[a,v];fightCam(a.pos,v.pos,k!=='close');await wait(.6);
    if(mate)await mateScene(a,v,k,true);else await captureScene(a,v,k,v.pos.clone(),true);}
  else if(g==='castle'){const z=-f*3.5,K=put(c,'K',.5,z,y),k=p[1]==='K',R=put(c,'R',k?3.5:-3.5,z,y);cast=[K,R];shot={yaw:c==='w'?0:180,pitch:32,dist:8,x:0,y:.4,z:z+f*.6};await wait(.5);await castleScene(K,R,V3(k?2.5:-1.5,0,z),V3(k?1.5:-.5,0,z));}
  else if(g==='promo'){const u=solo('P');await wait(.4);const n=await promoteScene(u,q=>{const x=put(c,p[1],q.x,q.z,y);cast=[x];return x;});await n.play('win.'+p[1]);}
  else if(id==='refuse'){const u=solo('P');await wait(.4);await u.play('refuse');}
  else if(id==='king.check')solo('K').loop('nervous');
  else if(id==='threat'){const u=solo('Q');await wait(.4);await u.play('threat');}
  else if(id==='king.resign'){const u=solo('K');await wait(.4);await u.play('kneel');}
  else if(id==='draw.stalemate'){const u=solo('K');await wait(.3);await u.play('trapped');}
  else if(id==='draw.agree'){const a=put(c,'K',.5,-f*.7,y),b=put(o,'K',.5,f*.7,y+180);cast=[a,b];fightCam(a.pos,b.pos);await wait(.4);await Promise.all([a.play('lower'),b.play('lower')]);}
  else if(g==='army'){board();const all=[];'RNBQKBNR'.split('').forEach((r,i)=>{all.push(put(c,r,i-3.5,-f*3.5,y),put(c,'P',i-3.5,-f*2.5,y));});
    if(p[1]==='enter')await Promise.all(all.map((u,i)=>dropIn(u,2.4,(i%2)*.35+(i>>1)*.06)));else all.forEach(u=>wait(.2+Math.random()*.4).then(()=>p[1]==='win'?u.loop('cheer'):u.play('kneel')));}
  else if(g==='fx'){const A=army(c),a=V3(-2,.8,0),b=V3(2,.8,0);shot={yaw:0,pitch:24,dist:7.5,x:0,y:.6,z:0};await wait(.6);
    for(let i=0;i<3;i++){if(my!==playing)return;({bolt:()=>projectile('bolt',a,b,A.glow,.03).then(()=>sparks(b,A.glow)),block:()=>projectile('block',a,b,A.trim,.13).then(()=>burst(b,A.trim,10,2.6,.1)),blade:()=>projectile('blade',a,b,A.metal,.02).then(()=>sparks(b)),
      trail:()=>tween(.3,x=>{for(let j=0;j<3;j++)burst(V3(-2+4*x,.25+j*.3,0),A.glow,1,.25,.15,0);}),spark:()=>sparks(V3(0,.7,0)),shock:()=>shock(V3()),dust:()=>dust(V3(),16),glow:()=>glow(V3(),A.glow)})[p[1]]();await wait(1.1);}}
  else if(id==='cam.turn'){orbit.pitch=45;shot={yaw:0,pitch:45,dist:12,x:0,y:.2,z:0};put('w','K',.5,3,180);put('b','K',.5,-3,0);cast=[];await wait(1);shot={...shot,yaw:180};await wait(1.6);if(my===playing)shot={...shot,yaw:360};}
  else if(g==='cam'){const far=p[1]==='wide'?2.5:.5,a=put(c,'Q',.5,-f*far,y),b=put(o,'R',.5,f*far,y+180);shot=null;cast=[a,b];await wait(.8);if(p[1]==='shake'){fightCam(a.pos,b.pos);await wait(.6);shake=.35;}else fightCam(a.pos,b.pos,p[1]==='wide');}
}
let tier=0,find='';
function drawList(){const q=find.toLowerCase(),rows=LIST.filter(r=>(!tier||r.tier===tier)&&(!q||(r.name+r.what+r.group+r.id).toLowerCase().includes(q)));$('count').textContent=`${rows.length} of ${LIST.length} animations`;
  let g='',h='';for(const r of rows){if(r.group!==g){g=r.group;h+=`<h3>${g} <span>${rows.filter(x=>x.group===g).length}</span></h3>`;}h+=`<button class="row" data-id="${r.id}"><b>${r.name}</b><i class="t${r.tier}">${TIER[r.tier]}</i><small>${r.what}</small></button>`;}
  $('rows').innerHTML=h||'<p>Nothing matches. Clear the search or pick All.</p>';}
$('rows').addEventListener('click',e=>{const b=e.target.closest('.row');if(b)playRow(b.dataset.id);});
$('find').addEventListener('input',e=>{find=e.target.value;drawList();});
$('tiers').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tier=+b.dataset.t;[...$('tiers').children].forEach(x=>x.setAttribute('aria-pressed',x===b));drawList();});
$('swap').onclick=()=>{viewSide=viewSide==='w'?'b':'w';$('swap').textContent='Acting side: '+armyName(viewSide);const on=document.querySelector('.row.on');if(on)playRow(on.dataset.id);};

// ---------------------------------------------------------------------------
// START MENU: who plays, which team on each side, which arena. The board behind
// it shows both armies live. Nothing changes in the running game until Start.
// ---------------------------------------------------------------------------
let menu=false,before=null;const MENU={mode:0,side:0,level:0,arena:0,turnBoard:0};
function swatch(A){return`<i style="background:linear-gradient(90deg,${A.skin} 34%,${A.cloth} 34% 67%,${A.trim} 67%)"></i>`;}
function drawMenu(){
  for(const c of['w','b']){const k=c==='w'?'teamW':'teamB',N=army(c).names;
    $('t-'+c).innerHTML=Object.keys(TEAMS).map(t=>`<button class="team" data-c="${c}" data-t="${t}" aria-pressed="${S[k]===t}">${swatch(c==='b'&&t===S.teamW?recolor(t):TEAMS[t])}${TEAMS[t].name}</button>`).join('');
    $('h-'+c).textContent=(S.mode==='two'?c==='w'?'Player 1':'Player 2':S.mode==='watch'?'Computer':S.side===c?'You':S.mode==='online'?'Your friend':'Computer')+(c==='w'?', light side, moves first':', dark side');
    $('n-'+c).textContent=N?ROLES.map(r=>N[r]).join(', '):'Pawn, Knight, Bishop, Rook, Queen, King';}
  for(const k in MENU){const e=$('m-'+k);if(e.type==='checkbox')e.checked=S[k];else e.value=String(S[k]);}
  const net=S.mode==='online';$('w-side').hidden=S.mode!=='cpu'&&!net;$('w-level').hidden=S.mode==='two'||net;for(const c of['w','b'])for(const i of['h-','t-','n-'])$(i+c).hidden=net&&c!==S.side;
  $('two').hidden=$('pairs').hidden=net;$('w-net').hidden=!net;$('m-rejoin').hidden=!!NET||!lastSeat();$('m-start').textContent=net?'Make a link':'Start game';$('m-note').textContent='';
  $('w-turn').hidden=S.mode!=='two';
  const n=Object.keys(TEAMS).length;$('pairs').textContent=`${n} teams, ${n*n} possible matchups`;}
function preview(only){
  if(S.mode==='online'){const both=NET&&NET.st&&!NET.st.you&&!NET.full;if(!both){only=[S.side];for(const o of[...stageGroup.children])if(o.userData.unit.color!==S.side)o.userData.unit.remove();}}   // the friend has no team yet
  for(const o of[...stageGroup.children]){const u=o.userData.unit;if(!only||only.includes(u.color))u.remove();}
  for(const c of only||['w','b'])for(let i=0;i<16;i++){const back=i<8,u=spawn(c,back?'RNBQKBNR'[i]:'P',V3(i%8-3.5,0,(c==='w'?1:-1)*(back?3.5:2.5)),stageGroup);dropIn(u,1.6,(i%8)*.035+(back?0:.12)).then(()=>{if(menu&&u.alive)u.loop('cheer');return wait(1.6);}).then(()=>{if(u.alive)u.loop('idle');});}
  cast=[];shot={yaw:shot?shot.yaw:52,pitch:32,dist:17,x:0,y:.2,z:0};}
async function openMenu(){if(menu)return;if(!stageHidden())await closeStage();menu=true;before={...S};await openStage();if(!menu)return;buildWorld();drawMenu();preview();say();}
async function cancelMenu(){if(!menu)return;menu=false;const b=before;turbo=true;tasks.length=0;turbo=false;Object.assign(S,b);buildWorld();await closeStage();showOpts();}
async function startGame(){menu=false;tasks.length=0;document.body.dataset.panel='';$('p-start').hidden=true;$('b-start').setAttribute('aria-expanded',false);size();showOpts();await newGame();}
$('p-start').addEventListener('click',e=>{const b=e.target.closest('.team');if(!b)return;const m=mirror();S[b.dataset.c==='w'?'teamW':'teamB']=b.dataset.t;const id=b.dataset.c+b.dataset.t;drawMenu();document.querySelector(`.team[data-c="${id[0]}"][data-t="${id.slice(1)}"]`).focus({preventScroll:true});preview(m!==mirror()?null:[id[0]]);});
for(const k in MENU)$('m-'+k).addEventListener('change',e=>{S[k]=e.target.type==='checkbox'?e.target.checked:k==='level'?+e.target.value:e.target.value;if(k==='arena')buildWorld();drawMenu();if(k==='mode'||k==='side'&&S.mode==='online')preview();});
$('m-swap').onclick=()=>{[S.teamW,S.teamB]=[S.teamB,S.teamW];drawMenu();preview();};
$('m-random').onclick=()=>{const T=Object.keys(TEAMS),A=Object.keys(ARENAS),any=l=>l[Math.random()*l.length|0];S.teamW=any(T);do S.teamB=any(T);while(S.teamB===S.teamW);S.arena=any(A);buildWorld();drawMenu();preview();};
$('m-start').onclick=()=>{if(S.mode==='online')return hostGame();leave(true);startGame();};$('m-arena').innerHTML=$('arena').innerHTML=Object.keys(ARENAS).map(k=>`<option value="${k}">${ARENAS[k].name}</option>`).join('');

async function panel(n){const same=document.body.dataset.panel===n;if(menu&&(same||n!=='start'))await cancelMenu();document.body.dataset.panel=same?'':n;['start','list','options','moves'].forEach(p=>{$('p-'+p).hidden=same||p!==n;$('b-'+p).setAttribute('aria-expanded',!same&&p===n);});if(n==='start'&&!same)await openMenu();else if(same||n!=='list')await closeStage();size();}
['start','list','options','moves'].forEach(p=>{$('b-'+p).onclick=()=>panel(p);});document.querySelectorAll('.close').forEach(b=>b.onclick=()=>panel(document.body.dataset.panel));
$('undo').onclick=undo;$('e-new').onclick=$('e-back').onclick=()=>panel('start');$('e-copy').onclick=copyGame;$('e-quit').onclick=quit;$('resign').onclick=askResign;$('ask-yes').onclick=resign;$('ask-no').onclick=()=>{$('ask').hidden=true;$('resign').focus({preventScroll:true});};$('ask').onkeydown=e=>{if(e.key==='Escape')$('ask-no').onclick();};$('back').onclick=()=>{document.body.dataset.panel==='list'?panel('list'):closeStage();};
$('flip').onclick=()=>{flipped=!flipped;orbit.yaw+=180;};
$('promo').onclick=e=>{const b=e.target.closest('button');if(b)choosePromo(b.dataset.r);};
const opts={arena:1,level:1,battles:1,speed:1,strength:1,turnBoard:1,rings:1,labels:1,sound:1};
function showOpts(){for(const k in opts){const e=$(k);if(e.type==='checkbox')e.checked=S[k];else e.value=String(S[k]);}$('level').disabled=S.mode==='two'||S.mode==='online';$('swap').textContent='Acting side: '+armyName(viewSide);}
for(const k in opts)$(k).addEventListener('change',async e=>{const v=e.target.type==='checkbox'?e.target.checked:e.target.value;S[k]=k==='level'||k==='speed'?+v:v;
  if(k==='arena')buildWorld();if(k==='rings')for(const s in units)units[s].ring.visible=v;
  if(k==='labels')for(const s in units)label(units[s]);
  showOpts();save();say();moods();marks();next();});

// ---- main loop
function size(){const r=$('stage').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix();}
new ResizeObserver(size).observe($('stage'));
let last=0,fid=8;
function step(real){const dt=real*(turbo?14:S.speed);runTasks(dt);for(const g of[gameGroup,stageGroup])if(g.visible)for(const o of[...g.children])o.userData.unit.update(dt);
  fid-=real;if(fid<0){fid=4+Math.random()*6;if(!busy&&!G.over&&stageHidden()&&!calm){const k=Object.values(units).filter(u=>u.base==='idle'&&!u.done);const u=k[Math.random()*k.length|0];if(u)u.play('fidget.'+u.role);}}
  if(menu&&shot&&!calm)shot.yaw+=real*5;
  drift(real);if(props)props.visible=!shot||menu;
  updateBits(dt);updateCamera(turbo?.05:real);clearView();renderer.render(scene,camera);}
function frame(t){const d=Math.min(.05,(t-last)/1000||0);last=t;step(d);if(!window.__hold)requestAnimationFrame(frame);}
wireOnline();
const resumed=load();buildWorld();showOpts();drawList();setView();Object.assign(now,{yaw:orbit.yaw-35,pitch:30,dist:22});size();log();
if(resumed)sync();requestAnimationFrame(frame);
if(codeInLink()){sync();joinGame(codeInLink());showNet();}
else if(resumed){say();next();}else{sync();panel('start');}
if(document.fonts)document.fonts.ready.then(buildWorld);
